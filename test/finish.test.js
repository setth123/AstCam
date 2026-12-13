const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
async function load(name) { return import('data:text/javascript;base64,' + Buffer.from(await fs.readFile(`js/process/${name}.js`)).toString('base64')); }

test('removes a linear background gradient and balances channel backgrounds', async () => {
  const { subtractBackground } = await load('background');
  const width = 64, height = 64, pixels = new Float32Array(width * height * 3);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) for (let c = 0; c < 3; c++) pixels[(y*width+x)*3+c] = 0.1 + c*0.02 + 0.001*x + 0.0005*y;
  const corrected = subtractBackground(pixels, width, height);
  const reference = corrected[(32*width+32)*3];
  for (let i = 0; i < corrected.length; i++) assert.ok(Math.abs(corrected[i] - reference) < 0.001);
});

test('automatic stretch places a flat background at about 0.2', async () => {
  const { autoStretch, stretch } = await load('stretch');
  const pixels = new Float32Array(64*64*3).fill(0.1);
  const settings = autoStretch(pixels);
  const result = stretch(pixels, null, settings.black, settings.midtone);
  assert.ok(Math.abs(result[0] / 255 - 0.2) < 0.01);
});

test('warping a tile matches the corresponding part of the whole image', async () => {
  const { warpLanczos } = await load('register');
  const width = 32, height = 32, pixels = Float32Array.from({length: width*height*3}, (_, i) => (i % 59) / 59);
  const transform = {a:0.99,b:0.03,tx:1,ty:-2};
  const all = warpLanczos(pixels, width, height, width, height, transform, 3);
  const tile = warpLanczos(pixels, width, height, 8, 7, transform, 3, 10, 11);
  for (let y = 0; y < 7; y++) for (let x = 0; x < 8; x++) {
    assert.equal(tile.mask[y*8+x], all.mask[(y+11)*width+x+10]);
    for (let c = 0; c < 3; c++) assert.ok(Math.abs(tile.pixels[(y*8+x)*3+c] - all.pixels[((y+11)*width+x+10)*3+c]) < 1e-6);
  }
});

test('aligned RGB tiles feed stack and produce a stretched result', async () => {
  const { warpLanczos } = await load('register');
  const { stackFrames } = await load('stack');
  const { subtractBackground } = await load('background');
  const { autoStretch, stretch } = await load('stretch');
  const width = 24, height = 24;
  const frames = [0, 1].map(() => Float32Array.from({length: width * height * 3}, (_, i) => 0.1 + 0.0001 * (Math.floor(i / 3) % width)));
  const stacked = await stackFrames({ width, height, channels: 3, weights: [1, 1], tileSize: 8, readTile: async (i, rect) => warpLanczos(frames[i], width, height, rect.width, rect.height, {a:1,b:0,tx:0,ty:0}, 3, rect.x, rect.y) });
  const corrected = subtractBackground(stacked.pixels, width, height, stacked.mask);
  const settings = autoStretch(corrected, stacked.mask);
  const image = stretch(corrected, stacked.mask, settings.black, settings.midtone);
  assert.equal(image.length, width * height * 4);
  assert.ok(image[(12 * width + 12) * 4] > 40);
  assert.equal(stacked.mask[0], 0);
});
