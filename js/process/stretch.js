function median(values) { values.sort((a, b) => a - b); const i = Math.floor(values.length / 2); return values.length % 2 ? values[i] : (values[i - 1] + values[i]) / 2; }
export function autoStretch(pixels, mask) {
  const values = [];
  const count = pixels.length / 3, step = Math.max(1, Math.floor(count / 50000));
  for (let i = 0; i < count; i += step) if (!mask || mask[i]) values.push((pixels[i * 3] + pixels[i * 3 + 1] + pixels[i * 3 + 2]) / 3);
  if (!values.length) throw new Error('Không có điểm ảnh hợp lệ.');
  const background = median(values);
  const deviation = median(values.map((v) => Math.abs(v - background))) * 1.4826;
  const black = Math.max(0, background - (deviation > 1e-8 ? 2.8 * deviation : background * 0.5));
  const x = Math.max(1e-6, Math.min(0.999999, (background - black) / (1 - black)));
  const midtone = Math.max(0.000001, Math.min(0.999999, x * 0.8 / (0.2 + x - 0.4 * x)));
  return { black, midtone };
}
export function stretch(pixels, mask, black, midtone) {
  const output = new Uint8ClampedArray(pixels.length / 3 * 4);
  for (let i = 0; i < pixels.length / 3; i++) {
    if (!mask || mask[i]) for (let c = 0; c < 3; c++) {
      const x = Math.max(0, Math.min(1, (pixels[i * 3 + c] - black) / Math.max(1e-9, 1 - black)));
      const value = ((midtone - 1) * x) / ((2 * midtone - 1) * x - midtone);
      output[i * 4 + c] = Math.round(Math.max(0, Math.min(1, value)) * 255);
    }
    output[i * 4 + 3] = 255;
  }
  return output;
}
