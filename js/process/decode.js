export async function decode(blob) {
  const bitmap = await createImageBitmap(blob);
  try {
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(bitmap, 0, 0);
    const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height);
    const pixels = new Float32Array(bitmap.width * bitmap.height);
    const rgb = new Float32Array(bitmap.width * bitmap.height * 3);
    const linear = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    for (let i = 0; i < pixels.length; i++) {
      rgb[i * 3] = linear(data[i * 4]); rgb[i * 3 + 1] = linear(data[i * 4 + 1]); rgb[i * 3 + 2] = linear(data[i * 4 + 2]);
      pixels[i] = 0.2126 * rgb[i * 3] + 0.7152 * rgb[i * 3 + 1] + 0.0722 * rgb[i * 3 + 2];
    }
    return { pixels, rgb, width: bitmap.width, height: bitmap.height };
  } finally { bitmap.close(); }
}
