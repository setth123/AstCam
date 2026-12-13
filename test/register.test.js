const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
async function load() { return import('data:text/javascript;base64,' + Buffer.from(await fs.readFile('js/process/register.js')).toString('base64')); }

test('recovers translation, rotation, scale and rejects outliers', async () => {
  const { registerStars } = await load();
  const source = [[12,24],[82,32],[43,105],[163,21],[137,96],[212,86],[66,164],[198,171],[251,35],[240,133],[121,205],[16,219]].map(([x,y]) => ({ x,y }));
  const angle = 0.19, scale = 1.04, a = scale * Math.cos(angle), b = scale * Math.sin(angle);
  const reference = source.map(({x,y}, i) => ({ x: a*x-b*y+17+(i%3-1)*0.03, y: b*x+a*y-9+(i%2-0.5)*0.04 }));
  reference.push({x:345,y:8}, {x:350,y:200});
  const result = registerStars(source, reference);
  assert.equal(result.ok, true);
  assert.ok(result.rms < 0.3);
  for (const p of source) {
    const m = result.transform;
    assert.ok(Math.hypot((m.a*p.x-m.b*p.y+m.tx)-(a*p.x-b*p.y+17), (m.b*p.x+m.a*p.y+m.ty)-(b*p.x+a*p.y-9)) < 0.3);
  }
});

test('fails for too few or unmatched stars', async () => {
  const { registerStars } = await load();
  assert.equal(registerStars([{x:0,y:0}], [{x:0,y:0}]).ok, false);
  assert.equal(registerStars([{x:0,y:0},{x:10,y:0},{x:0,y:10},{x:10,y:10}], [{x:0,y:0},{x:20,y:0},{x:1,y:7},{x:31,y:32}]).ok, false);
});

test('Lanczos warp maps translated image and marks outside pixels', async () => {
  const { warpLanczos } = await load();
  const width = 18, height = 18;
  const pixels = Float32Array.from({length: width * height}, (_, i) => i % width + 3 * Math.floor(i / width));
  const result = warpLanczos(pixels, width, height, width, height, {a:1,b:0,tx:2,ty:-1});
  assert.equal(result.mask[5 * width + 8], 1);
  assert.ok(Math.abs(result.pixels[5 * width + 8] - pixels[6 * width + 6]) < 1e-5);
  assert.equal(result.mask[0], 0);
});
