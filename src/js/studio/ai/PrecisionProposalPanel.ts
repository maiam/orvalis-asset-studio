import { app } from "@/app";
import { createCommandApi } from "@/studio/commands/CommandApi";
import { applyTranslations, localizeText, t } from "@/studio/I18n";
import { defaultProfile } from "@/studio/precision/Profile";
import { activeProject } from "@/studio/precision/ProjectContext";
import {
  demoPrecisionProvider,
  PrecisionProposalError,
  preparePrecisionProposal
} from "./PrecisionProposal";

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
    "Local simulation. One command per line. No changes are applied."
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
  const actions = document.createElement("div");
  actions.className = "studio-reference-actions";
  dialog.append(title, note, label, input, status, list, actions);
  document.body.append(dialog);

  let pending: AbortController | undefined;
  const clear = () => {
    pending?.abort();
    pending = undefined;
    status.textContent = "";
    list.replaceChildren();
  };
  const close = () => {
    clear();
    dialog.close();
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
  button("precision-demo-generate", "Review commands", () => {
    clear();
    const controller = app.piskelController;
    if (!controller) {
      status.textContent = t("The document is unavailable.");
      return;
    }
    const signal = new AbortController();
    pending = signal;
    const readPolicy = () => ({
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
    });
    void preparePrecisionProposal(
      createCommandApi(controller),
      demoPrecisionProvider,
      readPolicy,
      input.value,
      signal.signal
    ).then(
      (draft) => {
        if (signal.signal.aborted || !dialog.open) {
          return;
        }
        pending = undefined;
        for (const op of draft.commands) {
          const row = document.createElement("li");
          const color =
            "#" +
            op.args.rgba
              .map((value) => value.toString(16).padStart(2, "0"))
              .join("");
          row.textContent =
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
          list.append(row);
        }
        status.textContent = t("Proposal ready. Your drawing is unchanged.");
      },
      (error: unknown) => {
        if (signal.signal.aborted || !dialog.open) {
          return;
        }
        pending = undefined;
        const code =
          error instanceof PrecisionProposalError ? error.code : "unavailable";
        status.textContent = t(
          {
            invalid:
              "Use the example format and coordinates inside the canvas.",
            stale:
              "The drawing or its settings changed. Generate a new proposal.",
            policy: "The proposal conflicts with the project profile.",
            unavailable: "The document is unavailable."
          }[code]
        );
      }
    );
  });
  button("precision-demo-discard", "Discard proposal", clear);
  button("precision-demo-close", "Close", close);
  input.addEventListener("input", clear);
  open.addEventListener("click", () => {
    clear();
    input.value = "";
    applyTranslations(dialog);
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
