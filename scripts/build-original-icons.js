#!/usr/bin/env node
// Reproducible vector-to-raster/font build. Input paths are project-authored only.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { Resvg } = require("@resvg/resvg-js");
const svgpath = require("svgpath");
const svg2ttf = require("svg2ttf");
const ttf2woff = require("ttf2woff");
const root = path.resolve(__dirname, "..");
const base = path.join(root, "assets-src/ui-original/v01");
const spec = JSON.parse(
  fs.readFileSync(path.join(base, "manifest.json"), "utf8")
);
const designs = require(path.join(base, "designs.js"));
const check = process.argv.includes("--check");
const output = new Map();
const svg = (d, color, w, h) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${d === "keyboard" ? 32 : 24} ${d === "keyboard" ? 18 : 24}"><path fill="${color}" d="${designs[d]}"/></svg>`;
for (const icon of spec.raster) {
  if (!designs[icon.design])
    throw new Error("Missing original design: " + icon.design);
  output.set(
    `assets-src/ui-original/v01/svg/${path.basename(icon.path, ".png")}.svg`,
    svg(icon.design, icon.color, icon.width, icon.height)
  );
  for (const scale of [1, 2]) {
    const w = icon.width * scale,
      h = icon.height * scale,
      pad = Math.min(w, h) * 0.12;
    const viewW = icon.design === "keyboard" ? 32 : 24,
      viewH = icon.design === "keyboard" ? 18 : 24;
    const factor = Math.min((w - 2 * pad) / viewW, (h - 2 * pad) / viewH);
    const text = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><g transform="translate(${(w - viewW * factor) / 2},${(h - viewH * factor) / 2}) scale(${factor})"><path fill="${icon.color}" d="${designs[icon.design]}"/></g></svg>`;
    output.set(
      scale === 1 ? icon.path : icon.path.replace(".png", "@2x.png"),
      new Resvg(text).render().asPng()
    );
  }
}
let font =
  '<svg xmlns="http://www.w3.org/2000/svg"><defs><font id="orvalis-ui" horiz-adv-x="512"><font-face font-family="Orvalis UI Original" units-per-em="512" ascent="480" descent="-32"/><missing-glyph horiz-adv-x="512" d=""/><glyph unicode=" " horiz-adv-x="256" d=""/>';
for (const g of spec.glyphs) {
  if (!designs[g.design]) throw new Error("Missing glyph: " + g.name);
  const d = svgpath(designs[g.design])
    .scale(512 / 24, -512 / 24)
    .translate((g.advance - 512) / 2, 480)
    .unarc()
    .unshort()
    .round(3)
    .toString();
  font += `<glyph glyph-name="${g.name}" unicode="&#x${g.codepoint.toString(16)};" horiz-adv-x="${g.advance}" d="${d}"/>`;
  output.set(
    `assets-src/ui-original/v01/svg/font-${g.name}.svg`,
    svg(g.design, "#FFFFFF", 24, 24)
  );
}
font += "</font></defs></svg>";
output.set("assets-src/ui-original/v01/orvalis-ui.svg", font);
const ttf = Buffer.from(
  svg2ttf(font, {
    ts: Date.parse("2026-11-29T00:00:00Z") / 1000,
    version: "Version 1.0",
    copyright: "Copyright 2026 Orvalis Asset Studio contributors. Apache-2.0.",
    description: "Original geometric UI icons; no imported outlines.",
    url: "https://github.com/maiam/orvalis-asset-studio"
  }).buffer
);
output.set("src/css/fonts/orvalis-ui.ttf", ttf);
const woff = ttf2woff(new Uint8Array(ttf));
output.set("src/css/fonts/orvalis-ui.woff", Buffer.from(woff));
const hashes = [];
for (const [name, data] of output) {
  const bytes = Buffer.isBuffer(data) ? data : Buffer.from(data);
  hashes.push({
    path: name,
    sha256: crypto.createHash("sha256").update(bytes).digest("hex")
  });
  const dest = path.join(root, name);
  if (check) {
    if (!fs.existsSync(dest) || !fs.readFileSync(dest).equals(bytes))
      throw new Error("Generated icon differs: " + name);
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, bytes);
  }
}
if (!check)
  fs.writeFileSync(
    path.join(base, "generated-hashes.json"),
    JSON.stringify(hashes, null, 2) + "\n"
  );
console.log(
  `PASS: ${spec.raster.length} original raster roles (74 PNGs), ${spec.glyphs.length} original glyphs; ${output.size} generated files${check ? " verified byte-for-byte" : ""}.`
);
