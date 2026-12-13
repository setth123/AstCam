import { decode } from './decode.js';
import { detectStars } from './stars.js';
import { scoreStars } from './score.js';
import { registerStars, warpLanczos } from './register.js';
import { stackFrames } from './stack.js';
import { subtractBackground } from './background.js';
import { autoStretch } from './stretch.js';

self.onmessage = async ({ data }) => {
  try {
    const analyzed = [];
    for (let i = 0; i < data.frames.length; i++) {
      self.postMessage({ progress: `Đang phân tích khung ${i + 1} / ${data.frames.length}` });
      const frame = data.frames[i];
      const image = await decode(frame.blob);
      const { stars } = detectStars(image.pixels, image.width, image.height);
      const score = scoreStars(stars);
      analyzed.push({ frame, width: image.width, height: image.height, stars, score: score.score });
    }
    const candidates = analyzed.filter((frame) => frame.stars.length >= 4 && frame.score > 0);
    if (!candidates.length) throw new Error('Không có khung đủ sao để căn chỉnh.');
    const reference = candidates.reduce((a, b) => a.score >= b.score ? a : b);
    const aligned = [];
    const skipped = [];
    for (const item of analyzed) {
      if (item.width !== reference.width || item.height !== reference.height) { skipped.push(item.frame.number); continue; }
      if (item === reference) { aligned.push({ ...item, transform: { a: 1, b: 0, tx: 0, ty: 0 }, rms: 0 }); continue; }
      const result = registerStars(item.stars, reference.stars);
      if (!result.ok || item.score <= 0) { skipped.push(item.frame.number); continue; }
      aligned.push({ ...item, transform: result.transform, rms: result.rms });
    }
    if (aligned.length < 2) throw new Error('Cần ít nhất hai khung căn chỉnh được để stack.');
    const stacked = await stackFrames({
      width: reference.width, height: reference.height, channels: 3, weights: aligned.map((item) => item.score),
      readTile: async (index, rect) => {
        const image = await decode(aligned[index].frame.blob);
        return warpLanczos(image.rgb, image.width, image.height, rect.width, rect.height, aligned[index].transform, 3, rect.x, rect.y);
      },
      onProgress: (done, total) => self.postMessage({ progress: `Đang stack ô ${done} / ${total}` })
    });
    self.postMessage({ progress: 'Đang trừ nền…' });
    const corrected = subtractBackground(stacked.pixels, reference.width, reference.height, stacked.mask);
    const settings = autoStretch(corrected, stacked.mask);
    const registrations = aligned.map((item) => ({ number: item.frame.number, rms: item.rms }));
    self.postMessage({ result: { pixels: corrected, mask: stacked.mask, width: reference.width, height: reference.height, settings, registrations, skipped, reference: reference.frame.number } }, [corrected.buffer, stacked.mask.buffer]);
  } catch (error) { self.postMessage({ error: error.message }); }
};
