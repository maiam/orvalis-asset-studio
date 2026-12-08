import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import pngjs from "pngjs";
import { validateLot } from "./check-original-sprite-lot.mjs";

const { PNG } = pngjs;
const image = (alpha = 255, size = 32) => {
  const png = new PNG({ width: size, height: size });
  png.data.fill(0);
  png.data.set([120, 38, 10, alpha], 4);
  return PNG.sync.write(png);
};
const entry = (bytes, id = "teste") => ({
  id, nome: "Teste", grupo: "Testes",
  origem: "Desenho original para Orvalis; sem pixels do Atlas",
  arquivo: `PNGs/${id}.png`, dimensoes: [32, 32],
  sha256: createHash("sha256").update(bytes).digest("hex"),
});
const good = image();
test("gera um candidato ainda não aprovado", () => {
  assert.equal(validateLot([entry(good)], () => good)[0].estado, "revisao-visual-pendente");
});
test("rejeita origem externa e caminho fora da pasta", () => {
  const candidate = entry(good);
  assert.throws(() => validateLot([{ ...candidate, origem: "Atlas" }], () => good), /origem/);
  assert.throws(() => validateLot([{ ...candidate, arquivo: "../teste.png" }], () => good), /caminho/);
});
test("rejeita dimensões erradas e hash divergente", () => {
  const wrongSize = image(255, 16);
  assert.throws(() => validateLot([entry(wrongSize)], () => wrongSize), /dimensões/);
  assert.throws(() => validateLot([entry(good)], () => image(100)), /hash/);
});
test("rejeita alpha parcial ou ausência de conteúdo", () => {
  for (const alpha of [100, 0]) {
    const bytes = image(alpha);
    assert.throws(() => validateLot([entry(bytes)], () => bytes), /transparência|transparente/);
  }
});
test("rejeita IDs repetidos e imagens duplicadas com IDs diferentes", () => {
  assert.throws(() => validateLot([entry(good), entry(good)], () => good), /ID repetido/);
  assert.throws(() => validateLot([entry(good), entry(good, "segundo")], () => good), /arte duplicada/);
});
