import test, { expect } from "@playwright/test";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import { waitForEditorReady } from "../../testutils";

for (const [id, label] of [
  ["pedra-topo", "Export stone top for Orvalis (pilot)"],
  ["areia", "Export sand for Orvalis (pilot)"]
]) {
  test(`approved ${id} export uses the saved pixels, offline`, async ({
    page,
    context
  }, info) => {
    await page.goto("/?gameExport=demo&lang=en");
    await waitForEditorReady(page);
    const color = id === "areia" ? 0xff6c992c : 0xff993788;
    await page.evaluate((base) => {
      const { Frame, Layer, Piskel } = window.pskl.model;
      const frame = new Frame(32, 32);
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          frame.setPixel(
            x,
            y,
            (base + (Math.floor(x / 4) % 2) * 12 + ((x + y) % 4) * 0x800) >>> 0
          );
        }
      }
      window.pskl.app.piskelController.setPiskel(
        Piskel.fromLayers([Layer.fromFrames("Original", [frame])], 7, {
          name: "Stone pilot",
          description: ""
        })
      );
    }, color);
    await page.locator("#studio-library-open").click();
    await page.locator("#library-project-name").fill("Stone export test");
    await page.locator("#library-create-project").click();
    await expect(page.locator("#library-message")).toContainText(
      "Project created"
    );
    await page.locator("#library-name").fill("Stone pilot");
    await page.locator("#library-save-new").click();
    await expect(page.locator("#library-message")).toContainText(
      "Revision saved"
    );
    const exportButton = page.getByRole("button", { name: label });
    await expect(exportButton).toHaveCount(0);
    await page.locator("#library-status-review").click();
    await expect(page.locator("#studio-library")).not.toHaveAttribute(
      "aria-busy",
      "true"
    );
    await page.locator("#library-status-approved").click();
    await expect(exportButton).toBeVisible();
    await page.evaluate(() =>
      window.pskl.app.piskelController
        .getCurrentFrame()
        .setPixel(0, 0, 0xff0000ff)
    );
    await context.setOffline(true);
    const downloadPromise = page.waitForEvent("download");
    await exportButton.click();
    const file = await downloadPromise;
    expect(file.suggestedFilename()).toBe(`${id}.orvalis-texture.json`);
    const saved = info.outputPath(file.suggestedFilename());
    await file.saveAs(saved);
    const pack = JSON.parse(await fs.readFile(saved, "utf8"));
    expect(pack).toMatchObject({
      format: "orvalis-game-texture",
      version: 1,
      target: `orvalis/${id}`
    });
    const png = Buffer.from(pack.png, "base64");
    expect(pack.sha256).toBe(createHash("sha256").update(png).digest("hex"));
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([32, 32]);
    // The native PNG is filter-0 RGBA with a single stored zlib block.
    expect([...png.subarray(49, 53)]).toEqual([
      color & 255,
      (color >>> 8) & 255,
      (color >>> 16) & 255,
      255
    ]);
    expect(
      await page.evaluate(
        () => window.pskl.app.piskelController.getCurrentFrame().pixels[0]
      )
    ).toBe(0xff0000ff);
    await expect(page.locator("#library-message")).toContainText(
      "Nothing was published"
    );
  });
}
