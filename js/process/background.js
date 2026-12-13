function median(values) {
  values.sort((a, b) => a - b);
  const i = Math.floor(values.length / 2);
  return values.length % 2 ? values[i] : (values[i - 1] + values[i]) / 2;
}

function solve(matrix, vector) {
  const rows = matrix.map((row, i) => [...row, vector[i]]);
  for (let i = 0; i < 3; i++) {
    let pivot = i;
    for (let j = i + 1; j < 3; j++) if (Math.abs(rows[j][i]) > Math.abs(rows[pivot][i])) pivot = j;
    [rows[i], rows[pivot]] = [rows[pivot], rows[i]];
    if (Math.abs(rows[i][i]) < 1e-12) return [vector[0] / matrix[0][0], 0, 0];
    const divisor = rows[i][i];
    for (let k = i; k < 4; k++) rows[i][k] /= divisor;
    for (let j = 0; j < 3; j++) if (j !== i) {
      const factor = rows[j][i];
      for (let k = i; k < 4; k++) rows[j][k] -= factor * rows[i][k];
    }
  }
  return rows.map((row) => row[3]);
}

export function subtractBackground(pixels, width, height, mask) {
  const cells = [];
  const grid = 8;
  for (let gy = 0; gy < grid; gy++) for (let gx = 0; gx < grid; gx++) {
    const x0 = Math.floor(gx * width / grid), x1 = Math.floor((gx + 1) * width / grid);
    const y0 = Math.floor(gy * height / grid), y1 = Math.floor((gy + 1) * height / grid);
    const values = [[], [], []];
    const step = Math.max(1, Math.floor(Math.sqrt((x1 - x0) * (y1 - y0) / 256)));
    for (let y = y0; y < y1; y += step) for (let x = x0; x < x1; x += step) {
      const i = y * width + x;
      if (mask && !mask[i]) continue;
      for (let c = 0; c < 3; c++) values[c].push(pixels[i * 3 + c]);
    }
    if (values[0].length) cells.push({ x: ((x0 + x1 - 1) / 2) / width, y: ((y0 + y1 - 1) / 2) / height, values: values.map(median) });
  }
  if (cells.length < 3) throw new Error('Không đủ điểm nền hợp lệ.');
  const matrix = Array.from({ length: 3 }, () => [0, 0, 0]);
  const vectors = Array.from({ length: 3 }, () => [0, 0, 0]);
  for (const cell of cells) {
    const row = [1, cell.x, cell.y];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) matrix[i][j] += row[i] * row[j];
      for (let c = 0; c < 3; c++) vectors[c][i] += row[i] * cell.values[c];
    }
  }
  const planes = vectors.map((vector) => solve(matrix, vector));
  const level = median(planes.map((plane) => plane[0] + 0.5 * plane[1] + 0.5 * plane[2]));
  const output = new Float32Array(pixels.length);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x;
    if (mask && !mask[i]) continue;
    for (let c = 0; c < 3; c++) output[i * 3 + c] = Math.max(0, pixels[i * 3 + c] - (planes[c][0] + planes[c][1] * x / width + planes[c][2] * y / height) + level);
  }
  return output;
}
