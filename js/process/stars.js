function median(values) {
  values.sort((a, b) => a - b);
  const mid = Math.floor(values.length / 2);
  return values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
}

export function detectStars(pixels, width, height) {
  const samples = [];
  const stride = Math.max(1, Math.floor(pixels.length / 50000));
  for (let i = 0; i < pixels.length; i += stride) samples.push(pixels[i]);
  const background = median(samples);
  const noise = median(samples.map((v) => Math.abs(v - background))) * 1.4826;
  const threshold = background + Math.max(5 * noise, 0.001);
  const stars = [];
  const radius = 5;
  for (let y = radius; y < height - radius; y++) {
    for (let x = radius; x < width - radius; x++) {
      const peak = pixels[y * width + x];
      if (peak <= threshold) continue;
      let maximum = true;
      for (let dy = -1; dy <= 1 && maximum; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((dx || dy) && pixels[(y + dy) * width + x + dx] >= peak) { maximum = false; break; }
      }
      if (!maximum) continue;
      let sum = 0, sx = 0, sy = 0;
      for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
        const weight = Math.max(0, pixels[(y + dy) * width + x + dx] - background - noise);
        sum += weight; sx += weight * (x + dx); sy += weight * (y + dy);
      }
      if (!sum) continue;
      const cx = sx / sum, cy = sy / sum;
      let xx = 0, yy = 0, xy = 0;
      for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
        const weight = Math.max(0, pixels[(y + dy) * width + x + dx] - background - noise);
        xx += weight * (x + dx - cx) ** 2; yy += weight * (y + dy - cy) ** 2; xy += weight * (x + dx - cx) * (y + dy - cy);
      }
      xx /= sum; yy /= sum; xy /= sum;
      const spread = Math.sqrt((xx - yy) ** 2 + 4 * xy ** 2);
      const major = Math.sqrt(Math.max(0, (xx + yy + spread) / 2));
      const minor = Math.sqrt(Math.max(0, (xx + yy - spread) / 2));
      if (major < 0.45 || minor < 0.3) continue;
      stars.push({ x: cx, y: cy, fwhm: 2.355 * Math.sqrt((xx + yy) / 2), roundness: major ? minor / major : 0 });
    }
  }
  return { stars, background, noise };
}
