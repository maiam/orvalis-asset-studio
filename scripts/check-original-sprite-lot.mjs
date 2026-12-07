import { createHash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import pngjs from "pngjs";

const { PNG } = pngjs;
const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const invalid = (id, reason) => { throw new Error(`${id}: ${reason}`); };

export function validateLot(entries, readSprite) {
  if (!Array.isArray(entries) || entries.length < 1 || entries.length > 100) {
    throw new Error("O manifesto deve conter de 1 a 100 sprites.");
  }
  const ids = new Set();
  const fingerprints = new Set();
  return entries.map((entry) => {
    const { id, nome, grupo, origem, arquivo, dimensoes, sha256 } = entry ?? {};
    if (typeof id !== "string" || id.length > 80 || !slug.test(id)) {
      invalid("manifesto", "ID inválido");
    }
    if (ids.has(id)) invalid(id, "ID repetido");
    ids.add(id);
    if ([nome, grupo].some((s) => typeof s !== "string" || !s.trim()) ||
        origem !== "Desenho original para Orvalis; sem pixels do Atlas") {
      invalid(id, "preencha nome, grupo e a declaração de origem original");
    }
    const size = dimensoes?.[0];
    if (!Array.isArray(dimensoes) || dimensoes.length !== 2 ||
        ![16, 32, 64].includes(size) || dimensoes[1] !== size) {
      invalid(id, "declare dimensões nativas quadradas de 16, 32 ou 64 px");
    }
    if (arquivo !== `PNGs/${id}.png`) invalid(id, "caminho de sprite inválido");
    const bytes = readSprite(arquivo);
    if (!Buffer.isBuffer(bytes) || bytes.length < 33 || bytes.length > 65536 ||
        !bytes.subarray(0, 8).equals(signature) ||
        bytes.readUInt32BE(8) !== 13 || bytes.toString("ascii", 12, 16) !== "IHDR" ||
        bytes.readUInt32BE(16) !== size || bytes.readUInt32BE(20) !== size ||
        bytes[24] !== 8 || bytes[25] !== 6) {
      invalid(id, "esperado PNG RGBA 8 bits nas dimensões declaradas");
    }
    if (sha256 !== digest(bytes)) invalid(id, "hash não confere");
    const { data } = PNG.sync.read(bytes, { checkCRC: true });
    let transparent = false, visible = false;
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3];
      if (alpha === 0) {
        transparent = true;
        // RGB de pixels invisíveis não diferencia duas artes.
        data.fill(0, i, i + 3);
      } else if (alpha === 255) {
        visible = true;
      } else {
        invalid(id, "o perfil de ícone exige transparência sem semitons");
      }
    }
    if (!transparent || !visible) invalid(id, "exige fundo transparente e pixels visíveis");
    const key = `${size}:${digest(data)}`;
    if (fingerprints.has(key)) invalid(id, "arte duplicada no lote");
    fingerprints.add(key);
    return { id, nome, grupo, arquivo, dimensoes, sha256, estado: "revisao-visual-pendente" };
  });
}

export function validateLotDirectory(manifestPath) {
  const manifest = resolve(manifestPath);
  const dir = join(dirname(manifest), "PNGs");
  if (!lstatSync(dir).isDirectory()) throw new Error("PNGs deve ser uma pasta real.");
  const entries = JSON.parse(readFileSync(manifest, "utf8"));
  return validateLot(entries, (relative) => {
    const file = join(dir, basename(relative));
    const stat = lstatSync(file);
    if (!stat.isFile() || stat.size > 65536) throw new Error(`PNG inválido: ${relative}`);
    return readFileSync(file);
  });
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    if (process.argv.length !== 3) {
      throw new Error("Uso: node scripts/check-original-sprite-lot.mjs <manifesto.json>");
    }
    const items = validateLotDirectory(process.argv[2]);
    console.log(JSON.stringify({ schema: 1, publicavel: false, items }, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
