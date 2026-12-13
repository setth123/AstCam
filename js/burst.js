import { createSession, saveFrame } from './storage.js';

function wait(seconds, signal) {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve();
    const timer = setTimeout(done, seconds * 1000);
    function done() {
      clearTimeout(timer);
      signal.removeEventListener('abort', done);
      resolve();
    }
    signal.addEventListener('abort', done, { once: true });
  });
}

export async function shootBurst(camera, options, signal, onProgress) {
  const session = await createSession();
  let completed = 0;
  if (options.delay) {
    onProgress(`Hẹn giờ ${options.delay} giây…`);
    await wait(options.delay, signal);
  }
  for (let number = 1; number <= options.count && !signal.aborted; number++) {
    onProgress(`Đang chụp khung ${number} / ${options.count} · đã lưu ${completed}`);
    const settings = camera.track.getSettings();
    const time = new Date().toISOString();
    const blob = await camera.imageCapture.takePhoto();
    await saveFrame(session, number, blob, { number, time, iso: settings.iso ?? null, exposureTime: settings.exposureTime ?? null, colorTemperature: settings.colorTemperature ?? null, whiteBalanceMode: settings.whiteBalanceMode ?? null });
    completed++;
    onProgress(`Đã lưu khung ${completed} / ${options.count}`);
    if (number < options.count && !signal.aborted) await wait(options.interval, signal);
  }
  return completed;
}
