import { Events } from "@/Events";
import { app } from "@/app";
import { applyTranslations, localizeText, t } from "@/studio/I18n";
import { rasterRig, readRig, type Rig } from "./Rig";
import { demoRig, rigFromLayers } from "./RigDocument";

export function mountRigDemo(): void {
  const menu = document.querySelector("#studio-files");
  if (!menu || new URLSearchParams(location.search).get("rig") !== "demo") {
    return;
  }
  const dialog = document.createElement("dialog");
  dialog.id = "studio-rig-dialog";
  dialog.className = "studio-credits-dialog studio-reference-demo";
  dialog.setAttribute("aria-labelledby", "rig-title");
  const title = document.createElement("h2");
  title.id = "rig-title";
  localizeText(title, "2D articulation (demo)");
  const note = document.createElement("p");
  localizeText(
    note,
    "Start with the example or capture the visible layers of the current frame."
  );
  const controls = document.createElement("div");
  controls.className = "studio-reference-actions";
  const editor = document.createElement("div");
  const status = document.createElement("p");
  status.id = "rig-status";
  status.setAttribute("role", "status");
  dialog.append(title, note, controls, editor, status);
  document.body.append(dialog);
  let draft: Rig | undefined;
  let timer: number | undefined;

  const button = (id: string, label: string, root: Element, fn: () => void) => {
    const element = document.createElement("button");
    element.id = id;
    element.type = "button";
    element.className = "studio-button";
    localizeText(element, label);
    element.addEventListener("click", fn);
    root.append(element);
    return element;
  };
  const open = button("studio-rig-open", "2D articulation (demo)", menu, () => {
    draft = readRig(app.piskelController?.getPiskel()?.articulationRig);
    populate(draft?.parts[1]?.id);
    tell("");
    applyTranslations(dialog);
    dialog.showModal();
  });
  const tell = (key: string) => {
    status.textContent = t(key);
  };
  const field = <T extends HTMLElement>(
    element: T,
    id: string,
    label: string
  ): T => {
    const wrapper = document.createElement("label");
    const caption = document.createElement("span");
    localizeText(caption, label);
    element.id = id;
    wrapper.append(caption, element);
    editor.append(wrapper);
    return element;
  };
  const selection = field(
    document.createElement("select"),
    "rig-part",
    "Rig part"
  );
  const parent = field(
    document.createElement("select"),
    "rig-parent",
    "Parent part"
  );
  const turn = field(document.createElement("select"), "rig-turn", "Rotation");
  for (let i = 0; i < 4; i++) {
    turn.add(new Option(`${i * 90}°`, String(i)));
  }
  const number = (id: string, label: string) => {
    const element = field(document.createElement("input"), id, label);
    element.type = "number";
    element.step = "1";
    return element;
  };
  const pivotX = number("rig-pivot-x", "Pivot X");
  const pivotY = number("rig-pivot-y", "Pivot Y");
  const offsetX = number("rig-offset-x", "Offset X");
  const offsetY = number("rig-offset-y", "Offset Y");
  const mode = field(
    document.createElement("select"),
    "rig-view",
    "Rig preview"
  );
  for (const [value, label] of [
    ["rest", "Rest pose"],
    ["posed", "Edited pose"]
  ]) {
    const option = new Option(t(label), value);
    option.dataset.i18n = label;
    mode.add(option);
  }
  mode.value = "rest";
  const preview = document.createElement("figure");
  const stage = document.createElement("div");
  stage.className = "studio-rig-stage";
  const canvas = document.createElement("canvas");
  canvas.id = "rig-preview";
  canvas.setAttribute("aria-label", t("Rig preview"));
  const marker = document.createElement("span");
  marker.className = "studio-rig-pivot";
  marker.setAttribute("aria-hidden", "true");
  const hint = document.createElement("figcaption");
  localizeText(
    hint,
    "In Rest pose, click the preview to set the selected part's pivot."
  );
  stage.append(canvas, marker);
  preview.append(stage, hint);
  const actions = document.createElement("div");
  actions.className = "studio-reference-actions";
  editor.append(preview, actions);

  function render(): void {
    if (!draft) {
      return;
    }
    const rest = mode.value === "rest";
    canvas.width = draft.width;
    canvas.height = draft.height;
    const part = draft.parts.find((entry) => entry.id === selection.value);
    marker.hidden = !rest || !part;
    if (part) {
      marker.style.left = `${(100 * (part.pivotX + 0.5)) / draft.width}%`;
      marker.style.top = `${(100 * (part.pivotY + 0.5)) / draft.height}%`;
    }
    const ctx = canvas.getContext("2d");
    const pixels = rasterRig(draft, rest ? "rest" : "posed");
    ctx?.putImageData(
      new ImageData(new Uint8ClampedArray(pixels), draft.width, draft.height),
      0,
      0
    );
  }
  function loadPart(): void {
    const part = draft?.parts.find((entry) => entry.id === selection.value);
    if (!part || !draft) {
      return;
    }
    parent.replaceChildren(new Option(t("No parent"), ""));
    for (const entry of draft.parts) {
      if (entry.id !== part.id) {
        parent.add(new Option(entry.name, entry.id));
      }
    }
    parent.value = part.parent ?? "";
    turn.value = String(part.turn);
    pivotX.value = String(part.pivotX);
    pivotY.value = String(part.pivotY);
    offsetX.value = String(part.offsetX);
    offsetY.value = String(part.offsetY);
    render();
  }
  function stop(): void {
    if (timer !== undefined) {
      window.clearInterval(timer);
      timer = undefined;
    }
  }
  function populate(id?: string): void {
    stop();
    editor.hidden = !draft;
    selection.replaceChildren();
    for (const part of draft?.parts ?? []) {
      selection.add(new Option(part.name, part.id));
    }
    selection.value = draft?.parts.some((p) => p.id === id)
      ? (id ?? "")
      : (draft?.parts[0].id ?? "");
    loadPart();
  }
  function edit(showPose: boolean): void {
    if (!draft) {
      return;
    }
    stop();
    const id = selection.value;
    try {
      draft = readRig({
        ...draft,
        parts: draft.parts.map((part) =>
          part.id !== id
            ? part
            : {
                ...part,
                parent: parent.value || null,
                turn: Number(turn.value),
                pivotX: pivotX.valueAsNumber,
                pivotY: pivotY.valueAsNumber,
                offsetX: offsetX.valueAsNumber,
                offsetY: offsetY.valueAsNumber
              }
        )
      });
      if (showPose) {
        mode.value = "posed";
      }
      render();
      tell("Pose preview updated. Save to keep it.");
    } catch {
      loadPart();
      tell(
        "Use whole pixels and choose a parent outside the part's descendants."
      );
    }
  }

  button("rig-example", "Load articulation example", controls, () => {
    const doc = app.piskelController?.getPiskel();
    if (!doc) {
      return;
    }
    try {
      draft = demoRig(doc.getWidth(), doc.getHeight(), [
        t("Torso"),
        t("Arm"),
        t("Hand")
      ]);
      mode.value = "rest";
      populate("arm");
      tell("Example loaded. Choose a rotation for the arm.");
    } catch {
      tell("The example needs a canvas from 12 × 12 to 128 × 128.");
    }
  });
  button("rig-capture", "Capture frame layers", controls, () => {
    const controller = app.piskelController;
    if (!controller) {
      return;
    }
    try {
      draft = rigFromLayers(
        controller.getPiskel(),
        controller.getCurrentFrameIndex()
      );
      mode.value = "rest";
      populate();
      tell("Layers captured as independent parts.");
    } catch {
      tell("Use 2–8 visible layers in a canvas up to 128 × 128.");
    }
  });
  button("rig-save", "Save pose", actions, () => {
    if (draft) {
      app.piskelController?.setArticulationRig(draft);
      tell("Pose saved in the document.");
    }
  });
  button("rig-play", "Play rest and pose", actions, () => {
    if (timer !== undefined) {
      stop();
      return;
    }
    mode.value = "rest";
    render();
    timer = window.setInterval(() => {
      mode.value = mode.value === "rest" ? "posed" : "rest";
      render();
    }, 350);
  });
  button("rig-bake", "Add rest and pose to timeline", actions, () => {
    const controller = app.piskelController;
    if (!controller || !draft) {
      return;
    }
    try {
      controller.bakeArticulationRig(draft, t("Rasterized rig"));
      tell("Two frames added without changing the originals.");
    } catch {
      tell(
        "Use the captured canvas size and a smaller timeline to add the two frames."
      );
    }
  });
  button("rig-close", "Close", controls, () => dialog.close());
  selection.addEventListener("change", () => {
    stop();
    loadPart();
  });
  mode.addEventListener("change", () => {
    stop();
    render();
  });
  for (const field of [parent, turn, pivotX, pivotY, offsetX, offsetY]) {
    field.addEventListener("change", () =>
      edit(field !== pivotX && field !== pivotY)
    );
  }
  canvas.addEventListener("click", (event) => {
    if (!draft || mode.value !== "rest") {
      return;
    }
    const box = canvas.getBoundingClientRect();
    if (box.width && box.height) {
      pivotX.value = String(
        Math.min(
          draft.width - 1,
          Math.max(
            0,
            Math.floor(((event.clientX - box.left) * draft.width) / box.width)
          )
        )
      );
      pivotY.value = String(
        Math.min(
          draft.height - 1,
          Math.max(
            0,
            Math.floor(((event.clientY - box.top) * draft.height) / box.height)
          )
        )
      );
      edit(false);
    }
  });
  dialog.addEventListener("keydown", (event) => event.stopPropagation());
  dialog.addEventListener("close", () => {
    stop();
    open.focus();
  });
  $.subscribe(Events.PISKEL_RESET, () => {
    if (dialog.open) {
      draft = readRig(app.piskelController?.getPiskel()?.articulationRig);
      populate(selection.value);
    }
  });
}
