import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("previews the backup and historical approved revision without writing or sending", async ({
  page
}, testInfo) => {
  await page.goto("/?lang=en&storage=demo");
  const library = page.locator("#studio-library");
  const openLibrary = async () => {
    if (!(await page.locator("#studio-library-open").isVisible())) {
      await page.locator("#studio-files-toggle").click();
    }
    await page.locator("#studio-library-open").click();
    await expect(library).toBeVisible();
    await expect(library).not.toHaveAttribute("aria-busy", "true");
  };
  await openLibrary();
  await page.locator("#library-project-name").fill("Test project");
  await page.locator("#library-create-project").click();
  await expect(page.locator("#library-message")).toContainText(
    "Project created"
  );
  await page.locator("#library-name").fill("Test sprite");
  await page.locator("#library-category").fill("Test");
  await page.locator("#library-save-new").click();
  await expect(page.locator("#library-message")).toContainText(
    "Revision saved"
  );
  await page.locator("#library-status-approved").click();
  await expect(page.locator("#library-history")).toContainText("v1 · approved");
  await page.locator("#library-save").click();
  await expect(page.locator("#library-history")).toContainText("v2 · draft");
  const publication = library.getByRole("button", {
    name: "Preview revision publication"
  });
  await expect(publication).toHaveCount(1);

  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.evaluate(() => {
    const transaction = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (
      this: IDBDatabase,
      ...args: Parameters<IDBDatabase["transaction"]>
    ) {
      if (this.name === "orvalis.asset-library" && args[1] === "readwrite") {
        throw new Error("Preview must not write to the library");
      }
      return transaction.apply(this, args);
    };
  });
  const preview = page.locator("#library-storage-preview");
  const grant = preview.getByRole("button", { name: "Allow simulated access" });
  const revoke = preview.getByRole("button", {
    name: "Revoke simulated access"
  });
  const scope = preview.locator("#library-simulated-scope");
  const scenario = preview.getByRole("combobox", {
    name: "Simulated destination",
    exact: true
  });
  await publication.click();
  await expect(preview).toContainText(
    "Allow simulated access, then create a new preview"
  );
  await expect(
    preview.getByRole("button", { name: "Simulate publication" })
  ).toHaveCount(0);
  await grant.click();
  await publication.click();
  await expect(preview).toContainText("Publication: Test sprite v1");
  await expect(preview.locator('[data-preview-action="add"]')).toHaveCount(3);
  const simulate = preview.getByRole("button", {
    name: "Simulate publication"
  });
  const receipt = preview.locator("#library-simulated-receipt");
  const status = preview.locator("#library-simulation-status");
  await expect(receipt).toHaveCount(0);
  await simulate.click();
  await expect(status).toContainText("1 of 3 files staged. No receipt yet.");
  await expect(receipt).toHaveCount(0);
  await revoke.click();
  await expect(preview).toContainText("Your local library is unchanged");
  await expect(
    preview.getByRole("button", { name: "Resume simulation" })
  ).toHaveCount(0);
  await expect(page.locator("#library-history")).toContainText("v1 · approved");
  await expect(page.locator("#library-history")).toContainText("v2 · draft");
  await publication.click();
  await expect(simulate).toHaveCount(0);
  await grant.click();
  await scope.selectOption("1");
  await publication.click();
  await expect(simulate).toHaveCount(0);
  await grant.click();
  await publication.click();
  await simulate.click();
  await expect(status).toContainText("1 of 3 files staged. No receipt yet.");
  await preview.getByRole("button", { name: "Resume simulation" }).click();
  await expect(status).toContainText(
    "3 files staged, 0 reused. No files sent."
  );
  await expect(receipt).toHaveCount(1);
  await expect(receipt.locator("li")).toHaveCount(3);

  await scenario.selectOption("same");
  await expect(preview.locator("li")).toHaveCount(0);
  await publication.click();
  await expect(
    preview.locator('[data-preview-action="unchanged"]')
  ).toHaveCount(3);
  await simulate.click();
  await expect(status).toContainText(
    "0 files staged, 3 reused. No files sent."
  );
  await expect(receipt).toHaveCount(1);

  await scenario.selectOption("different");
  await publication.click();
  await expect(preview).toContainText("Blocked: destination differs.");
  await expect(simulate).toHaveCount(0);
  await expect(receipt).toHaveCount(0);
  await expect(preview.locator('[data-preview-action="conflict"]')).toHaveCount(
    1
  );
  await expect(
    preview.locator('[data-preview-action="unchanged"]')
  ).toHaveCount(2);

  await revoke.click();
  await expect(grant).toBeEnabled();
  await scenario.selectOption("empty");
  await page.locator("#library-preview-backup").click();
  await expect(preview).toContainText("Backup: Test project (includes drafts)");
  await expect(simulate).toHaveCount(0);
  const row = preview.locator('[data-preview-action="add"]');
  await expect(row).toContainText("project.orvalis.json");
  const download = page.waitForEvent("download");
  await page.locator("#library-export").click();
  const path = testInfo.outputPath("backup.json");
  await (await download).saveAs(path);
  const bytes = await readFile(path);
  expect(JSON.parse(bytes.toString()).revisions).toHaveLength(2);
  await expect(row.locator("details code")).toHaveText(
    createHash("sha256").update(bytes).digest("hex")
  );
  expect(requests.filter((url) => /^https?:/.test(url))).toEqual([]);

  await page.locator("#library-close").click();
  await expect(library).not.toBeVisible();
  await expect(preview.locator("li")).toHaveCount(0);
});

test("preview is not shown in the normal library", async ({ page }) => {
  await page.goto("/?lang=en");
  if (!(await page.locator("#studio-library-open").isVisible())) {
    await page.locator("#studio-files-toggle").click();
  }
  await page.locator("#studio-library-open").click();
  await expect(page.locator("#studio-library")).toBeVisible();
  await expect(page.locator("#library-storage-preview")).toHaveCount(0);
});
