import { openCamera, applyCameraSettings } from './camera.js';
import { shootBurst } from './burst.js';
import { listSessions, readFrame, saveFrameMetadata } from './storage.js';
import { stretch } from './process/stretch.js';

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((error) => console.error('Không thể đăng ký service worker:', error));
}

const preview = document.querySelector('#preview');
const status = document.querySelector('#status');
const controls = document.querySelector('#controls');
const openButton = document.querySelector('#open-camera');
const captureButton = document.querySelector('#capture');
const measureButton = document.querySelector('#measure');
const timing = document.querySelector('#timing');
const photo = document.querySelector('#photo');
const download = document.querySelector('#download');
const startBurst = document.querySelector('#start-burst');
const cancelBurst = document.querySelector('#cancel-burst');
const burstStatus = document.querySelector('#burst-status');
const sessions = document.querySelector('#sessions');
const review = document.querySelector('.review');
const reviewStatus = document.querySelector('#review-status');
const reviewGrid = document.querySelector('#review-grid');
let reviewUrls = [];
let reviewing = false;
const processButton = document.querySelector('#process');
const cancelProcess = document.querySelector('#cancel-process');
const resultSection = document.querySelector('#result');
const resultStatus = document.querySelector('#result-status');
const resultCanvas = document.querySelector('#result-image');
const histogram = document.querySelector('#histogram');
const blackPoint = document.querySelector('#black-point');
const midtone = document.querySelector('#midtone');
let processingWorker;
let reviewedSession;
let processed;
const burstInputs = ['frame-count', 'interval', 'delay'].map((id) => document.getElementById(id));
let burstController;
let camera;
let photoUrl;
let pending = Promise.resolve();
const requested = {};

const fields = [
  { key: 'exposureTime', mode: 'exposureMode', label: 'Phơi sáng', format: (v) => `${(v / 10000).toFixed(4)} s` },
  { key: 'iso', mode: 'exposureMode', label: 'ISO', format: (v) => `${v}` },
  { key: 'colorTemperature', mode: 'whiteBalanceMode', label: 'Cân bằng trắng', format: (v) => `${v} K` },
  { key: 'focusDistance', mode: 'focusMode', label: 'Lấy nét', format: (v) => `${v} m` }
];

function showControls() {
  controls.replaceChildren();
  const settings = camera.track.getSettings();
  for (const field of fields) {
    const range = camera.capabilities[field.key];
    const section = document.createElement('section');
    section.className = 'control';
    const label = document.createElement('label');
    label.textContent = field.label;
    section.append(label);
    if (!range || !camera.capabilities[field.mode]?.includes('manual')) {
      const unavailable = document.createElement('p');
      unavailable.textContent = 'Thiết bị không báo hỗ trợ điều khiển tay.';
      section.append(unavailable);
      controls.append(section);
      continue;
    }
    const value = document.createElement('output');
    const actual = document.createElement('p');
    const row = document.createElement('div');
    row.className = 'control-row';
    const minus = document.createElement('button');
    minus.type = 'button'; minus.textContent = '−'; minus.setAttribute('aria-label', `Giảm ${field.label}`);
    const input = document.createElement('input');
    input.type = 'range'; input.id = field.key; input.min = range.min; input.max = range.max; input.step = range.step > 0 ? range.step : (range.max - range.min) / 100 || 1;
    input.value = settings[field.key] ?? range.min;
    label.htmlFor = input.id;
    const plus = document.createElement('button');
    plus.type = 'button'; plus.textContent = '+'; plus.setAttribute('aria-label', `Tăng ${field.label}`);
    const render = (applied) => {
      value.textContent = field.format(Number(input.value));
      actual.textContent = applied === undefined ? 'Giá trị thực: máy không cung cấp' : `Giá trị thực: ${field.format(applied)}`;
    };
    render(settings[field.key]);
    const update = () => {
      requested[field.key] = Number(input.value);
      requested[field.mode] = 'manual';
      const next = { ...requested };
      value.textContent = field.format(Number(input.value));
      pending = pending.catch(() => {}).then(async () => {
        const applied = await applyCameraSettings(camera.track, next);
        for (const item of fields) {
          const element = controls.querySelector(`[data-actual="${item.key}"]`);
          if (element) element.textContent = applied[item.key] === undefined ? 'Giá trị thực: máy không cung cấp' : `Giá trị thực: ${item.format(applied[item.key])}`;
        }
        status.textContent = 'Đã gửi thông số tới camera; hãy kiểm tra giá trị thực.';
      }).catch((error) => { status.textContent = `Không áp dụng được thông số: ${error.message}`; });
    };
    actual.dataset.actual = field.key;
    input.addEventListener('change', update);
    input.addEventListener('input', () => { value.textContent = field.format(Number(input.value)); });
    minus.addEventListener('click', () => { input.stepDown(); update(); });
    plus.addEventListener('click', () => { input.stepUp(); update(); });
    row.append(minus, input, plus);
    section.append(value, actual, row);
    controls.append(section);
  }
}

openButton.addEventListener('click', async () => {
  openButton.disabled = true;
  try {
    camera = await openCamera();
    preview.srcObject = camera.stream;
    showControls();
    captureButton.disabled = measureButton.disabled = !camera.imageCapture;
    startBurst.disabled = !camera.imageCapture;
    burstStatus.textContent = camera.imageCapture ? 'Sẵn sàng chụp liên tục.' : 'Thiết bị không hỗ trợ chụp ảnh.';
    status.textContent = camera.imageCapture ? 'Camera đã sẵn sàng.' : 'Camera đã mở nhưng trình duyệt không hỗ trợ chụp ảnh.';
  } catch (error) {
    status.textContent = `Không mở được camera: ${error.message}`;
    openButton.disabled = false;
  }
});

async function capture(count) {
  captureButton.disabled = measureButton.disabled = true;
  startBurst.disabled = true;
  try {
    await pending;
    const starts = [];
    let blob;
    for (let i = 0; i < count; i++) {
      status.textContent = `Đang chụp ảnh ${i + 1} / ${count}…`;
      starts.push(performance.now());
      blob = await camera.imageCapture.takePhoto();
    }
    const end = performance.now();
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = URL.createObjectURL(blob);
    photo.src = photoUrl; photo.hidden = false;
    download.href = photoUrl; download.hidden = false;
    timing.textContent = count === 2 ? `Khoảng cách giữa hai lần bắt đầu chụp: ${((starts[1] - starts[0]) / 1000).toFixed(2)} s; lần thứ hai hoàn tất sau ${((end - starts[1]) / 1000).toFixed(2)} s.` : `Ảnh hoàn tất sau ${((end - starts[0]) / 1000).toFixed(2)} s.`;
    status.textContent = 'Đã chụp ảnh thử. So sánh ảnh với ứng dụng camera gốc để kiểm chứng.';
  } catch (error) {
    status.textContent = `Không chụp được ảnh: ${error.message}`;
  } finally {
    captureButton.disabled = measureButton.disabled = false;
    startBurst.disabled = false;
  }
}
captureButton.addEventListener('click', () => capture(1));
measureButton.addEventListener('click', () => capture(2));

async function refreshSessions() {
  try {
    const saved = await listSessions();
    sessions.replaceChildren();
    if (!saved.length) sessions.textContent = 'Chưa có phiên nào.';
    for (const session of saved) {
      const details = document.createElement('details');
      details.className = 'session';
      const summary = document.createElement('summary');
      summary.textContent = `Phiên ${session.id} · ${session.frames.length} khung`;
      details.append(summary);
      if (session.frames.length) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Xem và chấm điểm khung';
        button.addEventListener('click', () => reviewSession(session));
        details.append(button);
      }
      for (const frame of session.frames) {
        const line = document.createElement('p');
        const exposure = frame.exposureTime === null ? 'không có' : `${(frame.exposureTime / 10000).toFixed(4)} s`;
        line.textContent = `Khung ${frame.number} · ${frame.time} · ISO ${frame.iso ?? 'không có'} · phơi sáng ${exposure} · WB ${frame.colorTemperature === null ? (frame.whiteBalanceMode ?? 'không có') : `${frame.colorTemperature} K`}`;
        details.append(line);
      }
      sessions.append(details);
    }
  } catch (error) {
    sessions.textContent = `Không đọc được phiên đã lưu: ${error.message}`;
  }
}

startBurst.addEventListener('click', async () => {
  if (burstInputs.some((input) => !input.checkValidity() || input.value === '')) {
    burstStatus.textContent = 'Hãy nhập số khung, khoảng nghỉ và hẹn giờ hợp lệ.';
    return;
  }
  const [count, interval, delay] = burstInputs.map((input) => Number(input.value));
  burstController = new AbortController();
  startBurst.disabled = captureButton.disabled = measureButton.disabled = true;
  cancelBurst.disabled = false;
  burstInputs.forEach((input) => { input.disabled = true; });
  controls.querySelectorAll('input, button').forEach((input) => { input.disabled = true; });
  let wakeLock;
  try {
    await pending;
    if ('wakeLock' in navigator) {
      try { wakeLock = await navigator.wakeLock.request('screen'); }
      catch { burstStatus.textContent = 'Không giữ được màn hình sáng; hãy giữ ứng dụng ở phía trước.'; }
    }
    const completed = await shootBurst(camera, { count, interval, delay }, burstController.signal, (message) => { burstStatus.textContent = message; });
    burstStatus.textContent = burstController.signal.aborted ? `Đã hủy · lưu ${completed} / ${count} khung.` : `Hoàn tất · lưu ${completed} / ${count} khung.`;
  } catch (error) {
    burstStatus.textContent = `Chụp hoặc lưu thất bại: ${error.message}. Các khung đã lưu được giữ lại.`;
  } finally {
    if (wakeLock) await wakeLock.release();
    startBurst.disabled = captureButton.disabled = measureButton.disabled = false;
    cancelBurst.disabled = true;
    burstInputs.forEach((input) => { input.disabled = false; });
    controls.querySelectorAll('input, button').forEach((input) => { input.disabled = false; });
    await refreshSessions();
  }
});
cancelBurst.addEventListener('click', () => {
  burstController?.abort();
  burstStatus.textContent = 'Đang hủy; khung đang chụp sẽ được lưu trước khi dừng.';
});
refreshSessions();

async function reviewSession(session) {
  if (reviewing || processingWorker) return;
  reviewing = true;
  processButton.disabled = true;
  reviewedSession = null;
  review.hidden = false;
  reviewUrls.forEach((url) => URL.revokeObjectURL(url));
  reviewUrls = [];
  reviewGrid.replaceChildren();
  let worker;
  try {
    worker = new Worker('./js/process/worker.js', { type: 'module' });
    const results = [];
    for (const frame of session.frames) {
      reviewStatus.textContent = `Đang phân tích khung ${frame.number} · ${results.length + 1} / ${session.frames.length}`;
      const blob = await readFrame(session.id, frame.number);
      const result = await new Promise((resolve, reject) => {
        worker.onmessage = ({ data }) => data.error ? reject(new Error(data.error)) : resolve(data.result);
        worker.onerror = (event) => reject(new Error(event.message || 'Không thể chạy phân tích'));
        worker.postMessage({ blob });
      });
      const url = URL.createObjectURL(blob);
      reviewUrls.push(url);
      results.push({ frame, result, url });
    }
    let reference;
    const updateReference = () => {
      reference = results.filter((item) => item.frame.kept !== false && item.result.count > 0).reduce((best, item) => !best || item.result.score > best.result.score ? item : best, null);
      results.forEach((item) => item.render?.());
      reviewStatus.textContent = reference ? `Khung chuẩn hiện tại: ${reference.frame.number}.` : 'Không tìm thấy sao trong các khung được giữ.';
    };
    for (const item of results) {
      const card = document.createElement('article');
      card.className = 'frame';
      const img = document.createElement('img');
      img.src = item.url; img.alt = `Khung ${item.frame.number}`; img.loading = 'lazy';
      const info = document.createElement('p');
      const toggle = document.createElement('button');
      toggle.type = 'button';
      const render = () => {
        const kept = item.frame.kept !== false;
        card.classList.toggle('excluded', !kept);
        info.textContent = `Khung ${item.frame.number} · ${kept ? 'Giữ' : 'Đã bỏ'}${item === reference ? ' · Khung chuẩn' : ''} · ${item.result.count} sao · FWHM ${item.result.fwhm?.toFixed(2) ?? '—'} px · độ tròn ${item.result.roundness?.toFixed(2) ?? '—'} · điểm ${item.result.score.toFixed(2)}`;
        toggle.textContent = kept ? 'Bỏ khung' : 'Giữ khung';
      };
      toggle.addEventListener('click', async () => {
        toggle.disabled = true;
        const updated = { ...item.frame, kept: item.frame.kept === false };
        try { await saveFrameMetadata(session.id, updated); Object.assign(item.frame, updated); updateReference(); }
        catch (error) { reviewStatus.textContent = `Không lưu được lựa chọn: ${error.message}`; }
        finally { toggle.disabled = false; }
      });
      item.render = render;
      card.append(img, info, toggle);
      reviewGrid.append(card);
    }
    updateReference();
    reviewedSession = session;
    processButton.disabled = false;
  } catch (error) {
    reviewStatus.textContent = `Không phân tích được phiên: ${error.message}`;
  } finally {
    worker?.terminate();
    reviewing = false;
  }
}

processButton.addEventListener('click', async () => {
  const frames = reviewedSession.frames.filter((frame) => frame.kept !== false);
  if (frames.length < 2) { reviewStatus.textContent = 'Hãy giữ ít nhất hai khung.'; return; }
  processButton.disabled = true;
  resultSection.hidden = true;
  try {
    const inputs = [];
    for (const frame of frames) inputs.push({ number: frame.number, blob: await readFrame(reviewedSession.id, frame.number) });
    processingWorker = new Worker('./js/process/pipeline.js', { type: 'module' });
    cancelProcess.disabled = false;
    processingWorker.onmessage = ({ data }) => {
      if (data.progress) { reviewStatus.textContent = data.progress; return; }
      if (data.error) { reviewStatus.textContent = `Không xử lý được: ${data.error}`; finishProcessing(); return; }
      processed = data.result;
      resultSection.hidden = false;
      blackPoint.value = processed.settings.black;
      midtone.value = processed.settings.midtone;
      const rms = processed.registrations.map((item) => `${item.number}: ${item.rms.toFixed(2)} px`).join(', ');
      resultStatus.textContent = `Khung chuẩn ${processed.reference} · RMS: ${rms}${processed.skipped.length ? ` · Bỏ qua khung: ${processed.skipped.join(', ')}` : ''}`;
      reviewStatus.textContent = 'Đã xử lý xong.';
      renderResult();
      finishProcessing();
    };
    processingWorker.onerror = (event) => { reviewStatus.textContent = `Không xử lý được: ${event.message}`; finishProcessing(); };
    processingWorker.postMessage({ frames: inputs });
  } catch (error) { reviewStatus.textContent = `Không đọc được khung: ${error.message}`; finishProcessing(); }
});

function finishProcessing() {
  processingWorker?.terminate();
  processingWorker = null;
  processButton.disabled = false;
  cancelProcess.disabled = true;
}
cancelProcess.addEventListener('click', () => { finishProcessing(); reviewStatus.textContent = 'Đã hủy xử lý.'; });

function renderResult() {
  if (!processed) return;
  const black = Number(blackPoint.value), mid = Number(midtone.value);
  document.querySelector('#black-value').textContent = black.toFixed(4);
  document.querySelector('#midtone-value').textContent = mid.toFixed(4);
  resultCanvas.width = processed.width; resultCanvas.height = processed.height;
  const rgba = stretch(processed.pixels, processed.mask, black, mid);
  resultCanvas.getContext('2d').putImageData(new ImageData(rgba, processed.width, processed.height), 0, 0);
  const bins = new Uint32Array(256);
  for (let i = 0; i < processed.mask.length; i++) if (processed.mask[i]) {
    const value = (processed.pixels[i * 3] + processed.pixels[i * 3 + 1] + processed.pixels[i * 3 + 2]) / 3;
    bins[Math.round(Math.max(0, Math.min(1, value)) * 255)]++;
  }
  const ctx = histogram.getContext('2d');
  ctx.clearRect(0, 0, histogram.width, histogram.height);
  ctx.fillStyle = getComputedStyle(histogram).getPropertyValue('--accent').trim();
  const max = Math.log1p(Math.max(...bins));
  if (max) for (let x = 0; x < bins.length; x++) { const h = Math.log1p(bins[x]) / max * histogram.height; ctx.fillRect(x, histogram.height - h, 1, h); }
  ctx.fillStyle = getComputedStyle(histogram).getPropertyValue('--text').trim();
  ctx.fillRect(Math.round(black * 255), 0, 1, histogram.height);
  ctx.fillRect(Math.round((black + mid * (1 - black)) * 255), 0, 1, histogram.height);
}
blackPoint.addEventListener('change', renderResult);
midtone.addEventListener('change', renderResult);
document.querySelector('#save-png').addEventListener('click', () => {
  resultCanvas.toBlob((blob) => {
    if (!blob) { resultStatus.textContent = 'Không tạo được PNG.'; return; }
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = 'astcam-stack.png'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'image/png');
});
