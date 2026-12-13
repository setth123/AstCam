const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');

async function load(path) {
  return import('data:text/javascript;base64,' + Buffer.from(await fs.readFile(path)).toString('base64'));
}

function field(sigmaX, sigmaY) {
  const width = 160, height = 120;
  const pixels = new Float32Array(width * height).fill(0.02);
  const centers = [];
  for (let row = 0; row < 5; row++) for (let col = 0; col < 7; col++) {
    const x = 14.23 + col * 20, y = 14.37 + row * 21;
    centers.push({ x, y });
    for (let py = Math.floor(y) - 8; py <= Math.ceil(y) + 8; py++) for (let px = Math.floor(x) - 8; px <= Math.ceil(x) + 8; px++) {
      pixels[py * width + px] += 0.7 * Math.exp(-0.5 * (((px - x) / sigmaX) ** 2 + ((py - y) / sigmaY) ** 2));
    }
  }
  return { pixels, width, height, centers };
}

test('detects synthetic stars and finds subpixel centers', async () => {
  const { detectStars } = await load('js/process/stars.js');
  const sample = field(1.1, 1.1);
  const { stars } = detectStars(sample.pixels, sample.width, sample.height);
  const errors = sample.centers.map((center) => Math.min(...stars.map((star) => Math.hypot(star.x - center.x, star.y - center.y))));
  assert.ok(errors.filter((error) => error < 0.1).length / errors.length >= 0.95);
  assert.ok(Math.max(...errors) < 0.1);
});

test('elongated stars score lower than sharp round stars', async () => {
  const { detectStars } = await load('js/process/stars.js');
  const { scoreStars } = await load('js/process/score.js');
  const sharp = field(1.1, 1.1), blurred = field(2.0, 1.1);
  const result = (sample) => scoreStars(detectStars(sample.pixels, sample.width, sample.height).stars);
  assert.ok(result(blurred).score < result(sharp).score);
  assert.equal(result({ pixels: new Float32Array(160 * 120).fill(0.02), width: 160, height: 120 }).score, 0);
});
