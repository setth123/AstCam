const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
async function load() { return import('data:text/javascript;base64,' + Buffer.from(await fs.readFile('js/process/stack.js')).toString('base64')); }

function generator() {
  let seed = 123456;
  const random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return (seed + 1) / 4294967297; };
  return () => Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
}

function tileReader(frames, width) {
  return async (index, rect) => {
    const pixels = new Float32Array(rect.width * rect.height);
    for (let y = 0; y < rect.height; y++) for (let x = 0; x < rect.width; x++) pixels[y * rect.width + x] = frames[index][(rect.y + y) * width + rect.x + x];
    return { pixels };
  };
}

test('stacking reduces independent noise and removes an aircraft streak', async () => {
  const { stackFrames } = await load();
  const width = 64, height = 64, count = 25, normal = generator();
  const frames = Array.from({length: count}, () => Float32Array.from({length: width * height}, () => 0.2 + 0.02 * normal()));
  for (let x = 8; x < 56; x++) frames[0][30 * width + x] += 0.7;
  const progress = [];
  const stacked = await stackFrames({ width, height, channels: 1, weights: Array(count).fill(1), readTile: tileReader(frames, width), tileSize: 16, onProgress: (done, total) => progress.push([done, total]) });
  const rms = Math.sqrt(stacked.pixels.reduce((sum, v) => sum + (v - 0.2) ** 2, 0) / (width * height));
  assert.ok(rms < 0.0055 && rms > 0.003, `noise: ${rms}`);
  for (let x = 8; x < 56; x++) assert.ok(Math.abs(stacked.pixels[30 * width + x] - 0.2) < 0.02);
  assert.deepEqual(progress.at(-1), [16, 16]);
});

test('honors weights and masks and reports cancellation', async () => {
  const { stackFrames } = await load();
  const result = await stackFrames({width:2, height:1, channels:1, weights:[1, 3], tileSize:1, readTile: async (i, rect) => ({pixels: new Float32Array([i ? 5 : 1]), mask: new Uint8Array([rect.x === 1 && i === 1 ? 0 : 1])})});
  assert.deepEqual(Array.from(result.pixels), [4, 1]);
  const controller = new AbortController();
  await assert.rejects(stackFrames({width:2, height:1, channels:1, weights:[1], tileSize:1, signal:controller.signal, readTile: async () => ({pixels:new Float32Array([1])}), onProgress: () => controller.abort()}), {name:'AbortError'});
});
