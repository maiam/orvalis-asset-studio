import { expect, test } from "@playwright/test";
import { redo, undo, waitForEditorReady } from "../../testutils";

test("character poses, play, undo and reopen while source pixels stay intact", async ({
  page
}) => {
  await page.goto("/?lang=en");
  await waitForEditorReady(page);
  await expect(page.locator("#studio-rig-open")).toHaveCount(0);
  await page.goto("/?lang=en&rig=demo");
  await waitForEditorReady(page);
  const signature = () =>
    page.evaluate(() => {
      const doc = window.pskl.app.piskelController.getPiskel();
      return {
        frameCount: doc.getFrameCount(),
        layers: doc.getLayers().length,
        original: Array.from(doc.getLayerAt(0).getFrameAt(0).pixels),
        angle: doc.articulationRig?.parts[1].turn ?? null
      };
    });
  const before = await signature();
  const open = page.locator("#studio-rig-open");
  const close = page.locator("#rig-close");
  await open.click();
  await expect(page.locator("#rig-part option")).toHaveCount(4);
  await expect(page.locator("#rig-part")).toHaveValue("arm");
  await expect(page.locator("#rig-pivot-x")).toHaveValue("20");
  await expect(page.locator("#rig-pivot-y")).toHaveValue("13");
  const canvas = page.locator("#rig-preview");
  const bytes = (target = canvas) =>
    target.evaluate((element: HTMLCanvasElement) =>
      Array.from(
        element
          .getContext("2d")!
          .getImageData(0, 0, element.width, element.height).data
      )
    );
  const reference = page.locator("#rig-rest-reference");
  const rest = await bytes(reference);
  expect(await bytes()).toEqual(rest);
  expect(await signature()).toEqual(before);
  await page.locator("#rig-raise-arm").click();
  await expect(page.locator("#rig-turn")).toHaveValue("3");
  const raised = await bytes();
  const pixel = (pixels: number[], x: number, y: number) =>
    pixels.slice((y * 32 + x) * 4, (y * 32 + x) * 4 + 4);
  expect(pixel(rest, 20, 22)).toEqual([255, 206, 78, 255]);
  expect(pixel(raised, 29, 13)).toEqual([255, 206, 78, 255]);
  expect(pixel(raised, 13, 16)).toEqual(pixel(rest, 13, 16));
  expect(await bytes(reference)).toEqual(rest);
  expect(await signature()).toEqual(before);
  await page.locator("#rig-example").click();
  const box = (await canvas.boundingBox())!;
  await canvas.click({
    position: { x: box.width * 0.52, y: box.height * 0.45 }
  });
  await expect(page.locator("#rig-pivot-x")).toHaveValue("16");
  await page.locator("#rig-turn").selectOption("1");
  const posed = await bytes();
  expect(posed).not.toEqual(rest);
  await page.locator("#rig-part").selectOption("body");
  await page.locator("#rig-parent").selectOption("hand");
  await expect(page.locator("#rig-status")).toContainText("descendants");
  await expect(page.locator("#rig-parent")).toHaveValue("");
  await page.locator("#rig-part").selectOption("arm");
  await page.locator("#rig-save").click();
  await expect(page.locator("#rig-status")).toContainText("Pose saved");
  await close.click();
  expect(await signature()).toEqual({ ...before, angle: 1 });
  await undo(page);
  await expect.poll(signature).toEqual(before);
  await page.waitForTimeout(100);
  await redo(page);
  await expect.poll(signature).toEqual({ ...before, angle: 1 });
  await open.click();
  await page.locator("#rig-play").click();
  await expect(page.locator("#rig-view")).toHaveValue("posed");
  await page.locator("#rig-bake").click();
  await expect(page.locator("#rig-status")).toContainText("Two frames added");
  await close.click();
  const baked = { ...before, angle: 1, frameCount: 3, layers: 2 };
  expect(await signature()).toEqual(baked);
  await undo(page);
  await expect.poll(signature).toEqual({ ...before, angle: 1 });
  await page.waitForTimeout(100);
  await redo(page);
  await expect.poll(signature).toEqual(baked);

  const library = page.locator("#studio-library");
  await page.locator("#studio-library-open").click();
  await expect(library).not.toHaveAttribute("aria-busy", "true");
  await page.locator("#library-project-name").fill("Rig fixture");
  await page.locator("#library-create-project").click();
  await expect(page.locator("#library-message")).toContainText(
    "Project created"
  );
  await page.locator("#library-name").fill("Arm rig");
  await page.locator("#library-save-new").click();
  await expect(page.locator("#library-message")).toContainText(
    "Revision saved"
  );
  await page.reload();
  await waitForEditorReady(page);
  await page.locator("#studio-library-open").click();
  await page.locator(".library-asset").filter({ hasText: "Arm rig" }).click();
  await page.locator("#library-open-asset").click();
  await expect(library).not.toBeVisible();
  await expect.poll(signature).toEqual(baked);
  await open.click();
  await page.locator("#rig-view").selectOption("posed");
  expect(await bytes()).toEqual(posed);
});
