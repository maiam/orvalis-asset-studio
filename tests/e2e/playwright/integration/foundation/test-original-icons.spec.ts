import test, { expect } from "@playwright/test";
import { openEditor } from "../../testutils";

test("original icon font loads and preserves the 18 public glyph advances", async ({
  page
}) => {
  await openEditor(page);
  const result = await page.evaluate(async () => {
    const faces = await document.fonts.load('16px "orvalis-ui"');
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d")!;
    context.font = '16px "orvalis-ui"';
    return {
      loaded: faces.length,
      advances: Array.from(
        { length: 18 },
        (_, index) =>
          context.measureText(String.fromCodePoint(0xe600 + index)).width
      )
    };
  });
  expect(result.loaded).toBeGreaterThan(0);
  expect(result.advances).toEqual(
    Array.from({ length: 18 }, (_, index) => (index === 1 ? 18 : 16))
  );
});
