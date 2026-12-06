import { mountRigDemo } from "./animation/RigPanel";
import { mountCycleDemo } from "./animation/CyclePanel";
import { mountPngHandoffDemo } from "./ai/PngHandoffPanel";
import { mountPrecisionProposalDemo } from "./ai/PrecisionProposalPanel";
import { mountArtReferenceDemo } from "./ai/ArtReferencePanel";
import { VoxelPanel } from "./voxel/VoxelPanel";
import { mountUvPaintDemo } from "./voxel/UvPaintPanel";
import { ProceduralPanel } from "./procedural/ProceduralPanel";
import { PrecisionPanel } from "./precision/PrecisionPanel";
import { LibraryPanel } from "./library/LibraryPanel";
import { Dom } from "@/utils/Dom";
import { app } from "@/app";
import { Events } from "@/Events";
import { applyTranslations, getLocale, setLocale, type Locale } from "./I18n";

export function initStudioShell(): void {
  new LibraryPanel();
  new PrecisionPanel();
  new ProceduralPanel();
  new VoxelPanel();
  mountUvPaintDemo();
  mountCycleDemo();
  mountRigDemo();
  mountArtReferenceDemo();
  mountPngHandoffDemo();
  mountPrecisionProposalDemo();
  const language = Dom.getElement<HTMLSelectElement>("#studio-language");
  language.value = getLocale();
  language.addEventListener("change", () =>
    setLocale(language.value as Locale)
  );
  for (const panel of ["files", "properties"]) {
    const button = Dom.getElement<HTMLButtonElement>(`#studio-${panel}-toggle`);
    const className = `studio-${panel}-collapsed`;
    const update = () =>
      button.setAttribute(
        "aria-expanded",
        String(!document.body.classList.contains(className))
      );
    if (panel === "files" && innerWidth < 1100) {
      document.body.classList.add(className);
    }
    update();
    button.addEventListener("click", () => {
      document.body.classList.toggle(className);
      update();
    });
  }
  new ResizeObserver(() => app.drawingController?.requestRelayout_()).observe(
    Dom.getElement<HTMLElement>(".main-column")
  );

  document
    .querySelectorAll<HTMLElement>("[data-studio-dialog]")
    .forEach((button) => {
      button.addEventListener("click", () =>
        $.publish(Events.DIALOG_SHOW, {
          dialogId: String(button.dataset.studioDialog)
        })
      );
    });
  document
    .querySelectorAll<HTMLElement>("[data-studio-import]")
    .forEach((button) => {
      button.addEventListener("click", (event) => {
        // Keep the import controller alive while the native file chooser is open.
        event.stopPropagation();
        app.settingsController?.loadSetting_("import");
        const selector =
          button.dataset.studioImport === "image"
            ? ".file-input-button"
            : ".open-piskel-button";
        document.querySelector<HTMLButtonElement>(selector)?.click();
      });
    });

  // Existing div-based actions gain keyboard activation without a second controller.
  const settingsNames: Record<string, string> = {
    user: "Settings",
    resize: "Resize",
    save: "Save",
    export: "Export",
    import: "Import From Picture"
  };
  document
    .querySelectorAll<HTMLElement>(
      "[data-setting], #tools-container .tool-icon, .cheatsheet-link"
    )
    .forEach((el) => {
      el.tabIndex = 0;
      el.setAttribute("role", "button");
      if (el.hasAttribute("data-tool-id")) {
        const title = document.createElement("div");
        title.innerHTML =
          el.getAttribute("title") ||
          el.getAttribute("data-original-title") ||
          "";
        const label = title
          .querySelector(".tooltip-container > div")
          ?.textContent?.replace(/\([^)]*\)/g, "")
          .trim();
        if (label) {
          el.dataset.i18nAriaLabel = label;
        }
      }
      if (el.dataset.setting) {
        el.dataset.i18nAriaLabel = settingsNames[el.dataset.setting];
      }
      if (el.classList.contains("cheatsheet-link")) {
        el.dataset.i18nAriaLabel = "Keyboard shortcuts";
      }
      el.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          event.stopPropagation();
          el.dispatchEvent(
            new MouseEvent(
              el.hasAttribute("data-tool-id") ? "mousedown" : "click",
              { bubbles: true }
            )
          );
        }
      });
    });
  Dom.getElement<HTMLElement>("#main-wrapper").addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }
      const target =
        event.target instanceof HTMLElement
          ? event.target.closest<HTMLElement>("[data-tool-id]")
          : null;
      if (!target) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      target.dispatchEvent(
        new MouseEvent(
          target.closest("#tools-container") ? "mousedown" : "click",
          { bubbles: true }
        )
      );
    }
  );
  applyTranslations(document.body);

  const credits = document.createElement("dialog");
  credits.className = "studio-credits-dialog";
  credits.setAttribute("aria-labelledby", "studio-credits-title");
  credits.innerHTML =
    '<h2 id="studio-credits-title">Orvalis Asset Studio</h2><p data-i18n="Based on Piskel. Apache-2.0. Original Orvalis UI icons."></p><p><a href="https://github.com/piskelapp/piskel" target="_blank" rel="noopener">Piskel — Julian Descottes &amp; contributors</a></p><p><a href="THIRD_PARTY_NOTICES.md" target="_blank">Licenses / Licenças</a></p><form method="dialog"><button class="studio-button" data-i18n="Cancel">Cancel</button></form>';
  document.body.append(credits);
  document
    .querySelector("#studio-credits")
    ?.addEventListener("click", () => credits.showModal());
}
