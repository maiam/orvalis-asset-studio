#!/usr/bin/env node
// Independent decoder: verify source pixels against the atlas through its CSS,
// including the 2x scaling contract used by the browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const PNG = require('png-ts').default;
const root = path.resolve(__dirname, '..');
const sourceDir = path.join(root, 'src/img/icons');
const css = fs.readFileSync(path.join(root, 'src/css/icons.css'), 'utf8');
const normalCss = css.split('@media')[0];
const atlases = [1, 2].map(scale => {
  const png = new PNG(fs.readFileSync(path.join(root, `src/img/icons${scale === 2 ? '@2x' : ''}.png`)));
  return { png, pixels: png.decodePixels() };
});
let checked = 0;
for (const rel of fs.readdirSync(sourceDir, { recursive: true }).sort()) {
  if (!rel.endsWith('.png')) continue;
  const scale = rel.endsWith('@2x.png') ? 2 : 1;
  const name = path.basename(rel, '.png').replace(/@2x$/, '');
  const rule = normalCss.match(new RegExp('\\.icon-' + name + '\\s*\\{([^}]+)\\}'));
  assert.ok(rule, `Missing CSS for ${rel}`);
  const position = rule[1].match(/background-position: (-?\d+)px (-?\d+)px/);
  const width = Number(rule[1].match(/width: (\d+)px/)[1]);
  const height = Number(rule[1].match(/height: (\d+)px/)[1]);
  const x = -Number(position[1]) * scale;
  const y = -Number(position[2]) * scale;
  const png = new PNG(fs.readFileSync(path.join(sourceDir, rel)));
  const expected = png.decodePixels();
  const atlas = atlases[scale - 1];
  assert.equal(png.width, width * scale, rel);
  assert.equal(png.height, height * scale, rel);
  assert.ok(x >= 0 && y >= 0 && x + png.width <= atlas.png.width && y + png.height <= atlas.png.height, rel);
  for (let row = 0; row < png.height; row++) {
    const start = ((y + row) * atlas.png.width + x) * 4;
    assert.deepEqual(Buffer.from(atlas.pixels.slice(start, start + png.width * 4)),
      Buffer.from(expected.slice(row * png.width * 4, (row + 1) * png.width * 4)), rel + ' row ' + row);
  }
  checked++;
}
assert.ok(checked > 0, 'No icons checked');
assert.equal([...normalCss.matchAll(/\.icon-[\w-]+\s*\{/g)].length * 2, checked);
assert.equal(atlases[1].png.width, atlases[0].png.width * 2);
assert.equal(atlases[1].png.height, atlases[0].png.height * 2);
assert.ok(css.includes(`background-size: ${atlases[0].png.width}px ${atlases[0].png.height}px;`));
console.log(`PASS: ${checked} icons, all RGBA pixels and CSS coordinates, normal and retina.`);
