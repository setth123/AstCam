function median(values) {
  values.sort((a, b) => a - b);
  const mid = Math.floor(values.length / 2);
  return values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
}

// readTile(frameIndex, rectangle) supplies aligned, linear pixel data and an optional mask.
export async function stackFrames({ width, height, channels, weights, readTile, tileSize = 128, signal, onProgress = () => {} }) {
  const output = new Float32Array(width * height * channels);
  const mask = new Uint8Array(width * height);
  const totalTiles = Math.ceil(width / tileSize) * Math.ceil(height / tileSize);
  let completed = 0;
  const checkCancelled = () => { if (signal?.aborted) throw new DOMException('Đã hủy xử lý.', 'AbortError'); };
  for (let top = 0; top < height; top += tileSize) for (let left = 0; left < width; left += tileSize) {
    checkCancelled();
    const tileWidth = Math.min(tileSize, width - left), tileHeight = Math.min(tileSize, height - top);
    const rectangle = { x: left, y: top, width: tileWidth, height: tileHeight };
    const tiles = [];
    for (let frame = 0; frame < weights.length; frame++) {
      checkCancelled();
      tiles.push(await readTile(frame, rectangle));
    }
    for (let y = 0; y < tileHeight; y++) for (let x = 0; x < tileWidth; x++) {
      const tilePixel = y * tileWidth + x, outputPixel = (top + y) * width + left + x;
      let validPixel = false;
      for (let channel = 0; channel < channels; channel++) {
        const samples = [];
        for (let frame = 0; frame < tiles.length; frame++) {
          const tile = tiles[frame], value = tile.pixels[tilePixel * channels + channel];
          if ((!tile.mask || tile.mask[tilePixel]) && Number.isFinite(value) && weights[frame] > 0) samples.push({ value, weight: weights[frame] });
        }
        if (!samples.length) continue;
        let center, limit;
        if (samples.length >= 4) {
          center = median(samples.map((sample) => sample.value));
          const sigma = 1.4826 * median(samples.map((sample) => Math.abs(sample.value - center)));
          limit = 3 * sigma;
        }
        let sum = 0, weightSum = 0;
        for (const sample of samples) {
          if (samples.length >= 4 && Math.abs(sample.value - center) > limit) continue;
          sum += sample.value * sample.weight;
          weightSum += sample.weight;
        }
        if (weightSum) { output[outputPixel * channels + channel] = sum / weightSum; validPixel = true; }
      }
      if (validPixel) mask[outputPixel] = 1;
    }
    onProgress(++completed, totalTiles);
    // Yield so a UI or worker can observe cancellation between tiles.
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  checkCancelled();
  return { pixels: output, mask };
}
