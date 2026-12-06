import { ProviderFailure } from "./ProviderDeadline";
import { app } from "@/app";
import { createCommandApi } from "@/studio/commands/CommandApi";
import { applyTranslations, localizeText, t } from "@/studio/I18n";
import { defaultProfile } from "@/studio/precision/Profile";
import { activeProject } from "@/studio/precision/ProjectContext";
import {
  type PrecisionDraft,
  demoPrecisionProvider,
  PrecisionProposalError,
  preparePrecisionProposal
} from "./PrecisionProposal";

import {
  applyPrecisionReview,
  previewPrecisionReview,
  type PrecisionReview
} from "./PrecisionReview";

export function mountPrecisionProposalDemo(): void {
  const menu = document.querySelector("#studio-files");
  if (
    !menu ||
    new URLSearchParams(location.search).get("ai-preview") !== "demo"
  ) {
    return;
  }
  const open = document.createElement("button");
  open.type = "button";
  open.className = "studio-button";
  open.id = "studio-precision-demo-open";
  localizeText(open, "Precision proposals (demo)");
  menu.append(open);

  const dialog = document.createElement("dialog");
  dialog.id = "studio-precision-demo";
  dialog.className = "studio-credits-dialog studio-reference-demo";
  dialog.setAttribute("aria-labelledby", "precision-demo-title");
  const title = document.createElement("h2");
  title.id = "precision-demo-title";
  localizeText(title, "Precision proposals (demo)");
  const note = document.createElement("p");
  localizeText(
    note,
    "Local simulation. One command per line. Apply only after reviewing."
  );
  const label = document.createElement("label");
  label.htmlFor = "precision-demo-instruction";
  localizeText(label, "Describe the change");
  const input = document.createElement("textarea");
  input.id = "precision-demo-instruction";
  input.rows = 3;
  input.maxLength = 400;
  input.placeholder = "pixel 2 3 #ff0000\nrectangle 4 5 2 2 #00ff00";
  const status = document.createElement("p");
  status.id = "precision-demo-status";
  status.setAttribute("role", "status");
  const list = document.createElement("ol");
  list.id = "precision-demo-list";
  const audit = document.createElement("p");
  audit.id = "precision-demo-audit";
  const actions = document.createElement("div");
  actions.className = "studio-reference-actions";
  const comparison = document.createElement("div");
  comparison.className = "studio-precision-comparison";
  comparison.id = "precision-demo-comparison";
  comparison.hidden = true;
  const before = document.createElement("img");
  const after = document.createElement("img");
  const image = (element: HTMLImageElement, text: string) => {
    const figure = document.createElement("figure");
    const caption = document.createElement("figcaption");
    localizeText(caption, text);
    element.alt = t(text);
    figure.append(caption, element);
    comparison.append(figure);
  };
  image(before, "Before");
  image(after, "After");
  const report = document.createElement("p");
  report.id = "precision-demo-report";
  dialog.append(
    title,
    note,
    label,
    input,
    status,
    list,
    comparison,
    report,
    audit,
    actions
  );
  document.body.append(dialog);

  const showAudit = () => {
    const records = app.piskelController?.getPiskel()?.precisionAudit ?? [];
    const entry = records[records.length - 1];
    audit.textContent = entry
      ? t(
          "Last recorded application: {count} command(s), revision {from} → {to}.",
          {
            count: entry.operations.length,
            from: entry.fromRevision,
            to: entry.toRevision
          }
        )
      : "";
  };

  let pending: AbortController | undefined;
  let draft: PrecisionDraft | undefined;
  let preview: PrecisionReview | undefined;
  let busy = false;
  const selected = () =>
    Array.from(list.querySelectorAll<HTMLInputElement>("input")).flatMap(
      (box, index) => (box.checked ? [index] : [])
    );
  const invalidatePreview = () => {
    preview = undefined;
    comparison.hidden = true;
    before.removeAttribute("src");
    after.removeAttribute("src");
    report.textContent = "";
  };
  const clear = () => {
    pending?.abort();
    pending = undefined;
    draft = undefined;
    status.textContent = "";
    list.replaceChildren();
    invalidatePreview();
    refresh();
  };
  const close = () => {
    if (!busy) {
      clear();
      dialog.close();
    }
  };
  const context = () => {
    const controller = app.piskelController;
    if (!controller) {
      throw new PrecisionProposalError("unavailable");
    }
    return {
      api: createCommandApi(controller),
      readPolicy: () => ({
        layerIndex: controller.getCurrentLayerIndex(),
        frameIndex: controller.getCurrentFrameIndex(),
        layerOpacity: controller
          .getPiskel()
          .getLayerAt(controller.getCurrentLayerIndex())
          .getOpacity(),
        profile: activeProject?.profile ?? defaultProfile(),
        projectKey: JSON.stringify([
          activeProject?.id,
          activeProject?.profileVersion
        ])
      })
    };
  };
  const tellError = (error: unknown) => {
    if (error instanceof ProviderFailure) {
      status.textContent = t(
        error.code === "timeout"
          ? "The proposal timed out. Try again."
          : "The provider could not respond. Your drawing is unchanged."
      );
      return;
    }
    const code =
      error instanceof PrecisionProposalError ? error.code : "unavailable";
    status.textContent = t(
      {
        invalid: "Use the example format and coordinates inside the canvas.",
        stale: "The drawing or its settings changed. Generate a new proposal.",
        policy: "The proposal conflicts with the project profile.",
        unavailable: "The document is unavailable.",
        limit: "This document is too large for a comparison preview."
      }[code]
    );
  };
  const button = (id: string, text: string, action: () => void) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "studio-button";
    el.id = id;
    localizeText(el, text);
    el.addEventListener("click", action);
    actions.append(el);
    return el;
  };
  const generate = button("precision-demo-generate", "Review commands", () => {
    clear();
    const signal = new AbortController();
    pending = signal;
    refresh();
    void (async () => {
      const { api, readPolicy } = context();
      return preparePrecisionProposal(
        api,
        demoPrecisionProvider,
        readPolicy,
        input.value,
        signal.signal
      );
    })().then(
      (result) => {
        if (signal.signal.aborted || !dialog.open) {
          return;
        }
        pending = undefined;
        draft = result;
        for (const op of draft.commands) {
          const row = document.createElement("li");
          const choice = document.createElement("label");
          const box = document.createElement("input");
          box.type = "checkbox";
          box.checked = true;
          const color =
            "#" +
            op.args.rgba
              .map((value) => value.toString(16).padStart(2, "0"))
              .join("");
          const description =
            op.command === "setPixel"
              ? t("Pixel ({x}, {y}): {color}", {
                  x: op.args.x,
                  y: op.args.y,
                  color
                })
              : t("Rectangle ({x}, {y}), {width} × {height}: {color}", {
                  ...op.args.rect,
                  color
                });
          choice.append(box, document.createTextNode(description));
          box.addEventListener("change", () => {
            invalidatePreview();
            status.textContent = t("Preview the selection before applying.");
            refresh();
          });
          row.append(choice);
          list.append(row);
        }
        status.textContent = t("Proposal ready. Your drawing is unchanged.");
        refresh();
      },
      (error: unknown) => {
        if (!signal.signal.aborted && dialog.open) {
          pending = undefined;
          tellError(error);
          refresh();
        }
      }
    );
  });
  const visualize = button(
    "precision-demo-preview",
    "Preview selection",
    () => {
      const current = draft;
      if (!current || busy) {
        return;
      }
      const indices = selected();
      invalidatePreview();
      busy = true;
      refresh();
      void (async () => {
        try {
          preview = await previewPrecisionReview(
            context(),
            current,
            indices,
            new AbortController().signal
          );
          before.src = preview.before;
          after.src = preview.after;
          comparison.hidden = false;
          report.textContent = t(
            "{width} × {height} · Dimensions: {dimensions} · Palette: {palette} · Alpha: {alpha} · Other findings: {unchecked}",
            {
              width: preview.width,
              height: preview.height,
              dimensions: preview.dimensions,
              palette: preview.palette,
              alpha: preview.alpha,
              unchecked: preview.unchecked
            }
          );
          status.textContent = t(
            "Selection preview ready. Your drawing is unchanged."
          );
        } catch (error) {
          tellError(error);
        } finally {
          busy = false;
          refresh();
        }
      })();
    }
  );
  const apply = button(
    "precision-demo-apply",
    "Apply selected commands",
    () => {
      const reviewed = preview;
      if (!reviewed || busy) {
        return;
      }
      busy = true;
      refresh();
      void (async () => {
        try {
          const changed = await applyPrecisionReview(
            reviewed,
            new AbortController().signal
          );
          clear();
          showAudit();
          status.textContent = t(
            changed
              ? "Selection applied. You can undo it in one step."
              : "No pixels changed."
          );
        } catch (error) {
          clear();
          tellError(error);
        } finally {
          busy = false;
          refresh();
        }
      })();
    }
  );
  const discard = button("precision-demo-discard", "Discard proposal", clear);
  const dismiss = button("precision-demo-close", "Close", close);
  function refresh() {
    input.disabled = busy;
    generate.disabled = busy || Boolean(pending);
    visualize.disabled = busy || !draft || selected().length === 0;
    apply.disabled = busy || !preview;
    discard.disabled = busy;
    dismiss.disabled = busy;
    for (const box of list.querySelectorAll<HTMLInputElement>("input")) {
      box.disabled = busy;
    }
  }
  refresh();
  input.addEventListener("input", clear);
  open.addEventListener("click", () => {
    clear();
    input.value = "";
    applyTranslations(dialog);
    showAudit();
    before.alt = t("Before");
    after.alt = t("After");
    dialog.showModal();
    input.focus();
  });
  dialog.addEventListener("keydown", (event) => event.stopPropagation());
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener("close", () => open.focus());
}
