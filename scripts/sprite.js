#!/usr/bin/env node

/**
 * Sprite generation script: generates sprite sheets + retina + CSS.
 *
 * Input: src/img/icons/**\/*.png
 * Output: src/img/icons.png, src/img/icons@2x.png, src/css/icons.css
 */

const { PNG } = require('pngjs');
const templater = require('spritesheet-templates');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const ICONS_DIR = path.resolve(ROOT, 'src/img/icons');
const OUTPUT_IMAGE = path.resolve(ROOT, 'src/img/icons.png');
const OUTPUT_RETINA = path.resolve(ROOT, 'src/img/icons@2x.png');
const OUTPUT_CSS = path.resolve(ROOT, 'src/css/icons.css');

function findPngs(dir, filter) {
  const results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findPngs(fullPath, filter));
    } else if (entry.isFile() && entry.name.endsWith('.png') && filter(entry.name)) {
      results.push(fullPath);
    }
  }
  return results.sort();
}

function getSpriteName(filePath) {
  // Convert path like src/img/icons/tools/tool-pen.png -> icon-tool-pen
  const relative = path.relative(ICONS_DIR, filePath);
  const parsed = path.parse(relative);
  // spritesheet-templates adds 'icon-' prefix automatically
  return parsed.name.replace(/@2x$/, '');
}

// Pack local PNGs only. The old spritesmith chain pulled in request/get-pixels
// (including network decoders) although this build only accepts local PNG files.
function packSprites(files, normalLayout) {
  const images = files.map(file => {
    const bytes = fs.readFileSync(file);
    // Three upstream PNGs have bytes after IEND. Keep the originals untouched
    // and decode only their PNG stream; pngjs still validates chunk CRCs.
    let offset = 8;
    while (offset + 12 <= bytes.length) {
      const size = bytes.readUInt32BE(offset);
      const end = offset + size + 12;
      if (end > bytes.length) break;
      if (bytes.toString('ascii', offset + 4, offset + 8) === 'IEND') {
        return { file, png: PNG.sync.read(bytes.subarray(0, end)) };
      }
      offset = end;
    }
    throw new Error('Missing PNG IEND: ' + file);
  });
  const coordinates = {};
  let width = 0;
  let height = 0;
  if (normalLayout) {
    width = normalLayout.properties.width * 2;
    height = normalLayout.properties.height * 2;
    const byName = new Map(Object.entries(normalLayout.coordinates).map(
      ([file, rect]) => [getSpriteName(file), rect]
    ));
    if (images.length !== byName.size) throw new Error('Retina icon set must match normal icons');
    for (const { file, png } of images) {
      const rect = byName.get(getSpriteName(file));
      if (!rect || png.width !== rect.width * 2 || png.height !== rect.height * 2) {
        throw new Error('Retina dimensions do not match: ' + file);
      }
      coordinates[file] = { x: rect.x * 2, y: rect.y * 2, width: png.width, height: png.height };
    }
  } else {
    const rowLimit = Math.max(256, ...images.map(({ png }) => png.width));
    let x = 0;
    let y = 0;
    let rowHeight = 0;
    for (const { file, png } of images) {
      if (x + png.width > rowLimit) {
        x = 0;
        y += rowHeight;
        rowHeight = 0;
      }
      coordinates[file] = { x, y, width: png.width, height: png.height };
      width = Math.max(width, x + png.width);
      rowHeight = Math.max(rowHeight, png.height);
      x += png.width;
    }
    height = y + rowHeight;
  }
  const atlas = new PNG({ width, height });
  atlas.data.fill(0);
  for (const { file, png } of images) {
    const { x, y } = coordinates[file];
    for (let row = 0; row < png.height; row++) {
      png.data.copy(atlas.data, ((y + row) * width + x) * 4,
        row * png.width * 4, (row + 1) * png.width * 4);
    }
  }
  return { coordinates, properties: { width, height }, image: PNG.sync.write(atlas) };
}

async function main() {
  console.log('Generating sprites...');

  // Find 1x icons (not @2x)
  const normalFiles = findPngs(ICONS_DIR, name => !name.includes('@2x'));
  // Find 2x retina icons
  const retinaFiles = findPngs(ICONS_DIR, name => name.includes('@2x'));

  if (normalFiles.length === 0) {
    console.warn('No icon files found in', ICONS_DIR);
    return;
  }

  // Generate 1x spritesheet
  const normalResult = packSprites(normalFiles);
  fs.writeFileSync(OUTPUT_IMAGE, normalResult.image);
  console.log(`  Created ${path.relative(ROOT, OUTPUT_IMAGE)} (${normalFiles.length} icons)`);

  // Generate 2x retina spritesheet
  let retinaResult = null;
  if (retinaFiles.length > 0) {
    retinaResult = packSprites(retinaFiles, normalResult);
    fs.writeFileSync(OUTPUT_RETINA, retinaResult.image);
    console.log(`  Created ${path.relative(ROOT, OUTPUT_RETINA)} (${retinaFiles.length} icons)`);
  }

  // Generate CSS using spritesheet-templates
  const sprites = Object.entries(normalResult.coordinates).map(([filePath, coords]) => ({
    name: getSpriteName(filePath),
    x: coords.x,
    y: coords.y,
    width: coords.width,
    height: coords.height,
  }));

  const normalCss = templater({
    sprites: sprites,
    spritesheet: {
      width: normalResult.properties.width,
      height: normalResult.properties.height,
      image: '../img/icons.png',
    },
  }, { format: 'css' });

  // Generate retina CSS media query
  let retinaCss = '';
  if (retinaResult) {
    const retinaEntries = sprites.map(sprite => {
      return `  .icon-${sprite.name} {\n    background-image: url(../img/icons@2x.png);\n    background-size: ${normalResult.properties.width}px ${normalResult.properties.height}px;\n  }`;
    });

    retinaCss = `\n@media (-webkit-min-device-pixel-ratio: 2),\n       (min-resolution: 192dpi) {\n${retinaEntries.join('\n')}\n}`;
  }

  const fullCss = normalCss + retinaCss + '\n';
  fs.writeFileSync(OUTPUT_CSS, fullCss);
  console.log(`  Created ${path.relative(ROOT, OUTPUT_CSS)}`);
  console.log('Sprites generated successfully.');
}

main().catch(err => {
  console.error('Sprite generation failed:', err);
  process.exit(1);
});
