#!/usr/bin/env node
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const retired = require("../assets-src/ui-original/v01/retired-assets.json");
const oldHashes = new Set(retired.assets.map((a) => a.sha256));
const files = fs
  .readdirSync(path.join(root, "dest/prod"), { recursive: true })
  .map((f) => path.join(root, "dest/prod", f))
  .filter((f) => fs.statSync(f).isFile());
for (const file of files) {
  assert.ok(
    !oldHashes.has(
      crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex")
    ),
    "Retired UI asset shipped: " + file
  );
  assert.ok(
    !/\/(?:icomoon|piskel)\.(?:woff|ttf|eot|svg)$/.test(file),
    "Retired font shipped: " + file
  );
}
assert.ok(
  files.some((f) => f.endsWith("/fonts/orvalis-ui.woff")),
  "Original font missing"
);
console.log(
  "PASS: product contains original UI font and no retired raster/font file hashes. Historical reference files are outside the build."
);
