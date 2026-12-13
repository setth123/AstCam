// The transform maps source coordinates into reference coordinates.
function fit(pairs) {
  let sx = 0, sy = 0, rx = 0, ry = 0;
  for (const [source, reference] of pairs) { sx += source.x; sy += source.y; rx += reference.x; ry += reference.y; }
  const n = pairs.length;
  sx /= n; sy /= n; rx /= n; ry /= n;
  let denominator = 0, real = 0, imaginary = 0;
  for (const [source, reference] of pairs) {
    const x = source.x - sx, y = source.y - sy, u = reference.x - rx, v = reference.y - ry;
    denominator += x * x + y * y;
    real += x * u + y * v;
    imaginary += x * v - y * u;
  }
  if (denominator < 1e-8) return null;
  const a = real / denominator, b = imaginary / denominator;
  if (a * a + b * b < 1e-8) return null;
  return { a, b, tx: rx - a * sx + b * sy, ty: ry - b * sx - a * sy };
}

function transform(point, model) {
  return { x: model.a * point.x - model.b * point.y + model.tx, y: model.b * point.x + model.a * point.y + model.ty };
}

function triangles(stars) {
  const result = [];
  for (let i = 0; i < stars.length; i++) for (let j = i + 1; j < stars.length; j++) for (let k = j + 1; k < stars.length; k++) {
    const points = [stars[i], stars[j], stars[k]];
    const opposite = points.map((_, index) => {
      const p = points[(index + 1) % 3], q = points[(index + 2) % 3];
      return { point: points[index], length: Math.hypot(p.x - q.x, p.y - q.y) };
    }).sort((a, b) => a.length - b.length);
    const [small, middle, large] = opposite.map((entry) => entry.length);
    if (large < 5 || small / large < 0.05 || (middle - small) / large < 0.01 || (large - middle) / large < 0.01) continue;
    result.push({ points: opposite.map((entry) => entry.point), ratios: [small / large, middle / large] });
  }
  return result;
}

function match(source, reference, model, tolerance) {
  const candidates = [];
  for (const point of source) {
    const mapped = transform(point, model);
    for (const target of reference) {
      const distance = Math.hypot(mapped.x - target.x, mapped.y - target.y);
      if (distance <= tolerance) candidates.push({ point, target, distance });
    }
  }
  candidates.sort((a, b) => a.distance - b.distance);
  const usedSource = new Set(), usedReference = new Set(), pairs = [];
  for (const candidate of candidates) {
    if (usedSource.has(candidate.point) || usedReference.has(candidate.target)) continue;
    usedSource.add(candidate.point); usedReference.add(candidate.target);
    pairs.push([candidate.point, candidate.target]);
  }
  return pairs;
}

export function registerStars(sourceStars, referenceStars) {
  if (sourceStars.length < 4 || referenceStars.length < 4) return { ok: false, reason: 'Không đủ sao để căn chỉnh.' };
  // Bound triangle generation on large images; the full lists still verify each candidate.
  const sourceTriangles = triangles(sourceStars.slice(0, 25));
  const referenceTriangles = triangles(referenceStars.slice(0, 25));
  let best = null;
  for (const source of sourceTriangles) for (const reference of referenceTriangles) {
    if (Math.abs(source.ratios[0] - reference.ratios[0]) > 0.01 || Math.abs(source.ratios[1] - reference.ratios[1]) > 0.01) continue;
    const model = fit(source.points.map((point, i) => [point, reference.points[i]]));
    if (!model) continue;
    const pairs = match(sourceStars, referenceStars, model, 2);
    if (pairs.length < 4 || (best && pairs.length < best.pairs.length)) continue;
    const refined = fit(pairs);
    if (!refined) continue;
    const inliers = match(sourceStars, referenceStars, refined, 1);
    if (inliers.length < 4) continue;
    const final = fit(inliers);
    if (!final) continue;
    const rms = Math.sqrt(inliers.reduce((sum, [point, target]) => { const p = transform(point, final); return sum + (p.x - target.x) ** 2 + (p.y - target.y) ** 2; }, 0) / inliers.length);
    if (!best || inliers.length > best.pairs.length || (inliers.length === best.pairs.length && rms < best.rms)) best = { model: final, pairs: inliers, rms };
  }
  if (!best || best.pairs.length < Math.max(4, Math.ceil(Math.min(sourceStars.length, referenceStars.length) * 0.3))) return { ok: false, reason: 'Không tìm đủ sao tương ứng đáng tin cậy.' };
  return { ok: true, transform: best.model, matches: best.pairs.length, rms: best.rms };
}

function lanczos(value) {
  const x = Math.abs(value);
  if (x < 1e-8) return 1;
  if (x >= 3) return 0;
  return Math.sin(Math.PI * x) * Math.sin(Math.PI * x / 3) / (Math.PI * Math.PI * x * x / 3);
}

// Samples source in the reference frame. The mask marks pixels with a complete kernel.
export function warpLanczos(pixels, width, height, outputWidth, outputHeight, model, channels = 1, originX = 0, originY = 0) {
  const output = new Float32Array(outputWidth * outputHeight * channels);
  const mask = new Uint8Array(outputWidth * outputHeight);
  const determinant = model.a * model.a + model.b * model.b;
  if (!Number.isFinite(determinant) || determinant < 1e-8) throw new Error('Phép biến đổi không hợp lệ.');
  for (let y = 0; y < outputHeight; y++) for (let x = 0; x < outputWidth; x++) {
    const u = x + originX - model.tx, v = y + originY - model.ty;
    const sx = (model.a * u + model.b * v) / determinant;
    const sy = (-model.b * u + model.a * v) / determinant;
    const ix = Math.floor(sx), iy = Math.floor(sy);
    if (ix - 2 < 0 || iy - 2 < 0 || ix + 3 >= width || iy + 3 >= height) continue;
    const outIndex = y * outputWidth + x;
    let total = 0;
    for (let py = iy - 2; py <= iy + 3; py++) for (let px = ix - 2; px <= ix + 3; px++) {
      const weight = lanczos(sx - px) * lanczos(sy - py);
      total += weight;
      for (let c = 0; c < channels; c++) output[outIndex * channels + c] += pixels[(py * width + px) * channels + c] * weight;
    }
    if (Math.abs(total) < 1e-8) continue;
    for (let c = 0; c < channels; c++) output[outIndex * channels + c] /= total;
    mask[outIndex] = 1;
  }
  return { pixels: output, mask };
}
