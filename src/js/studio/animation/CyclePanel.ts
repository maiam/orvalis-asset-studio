import { Events } from "@/Events";
import { app } from "@/app";
import { applyTranslations, localizeText, t } from "@/studio/I18n";
import { exportAnimationZip } from "./AnimationExport";
import { captureCyclePreview } from "./CyclePreview";
import {
  type AnimationCycle,
  CYCLE_DIRECTIONS,
  sampleAnimationCycle
} from "./Cycles";

function stepsFromInput(value: string): unknown[] {
  if (value.length > 24_000) {
    throw new Error("Too many animation steps");
  }
  return value.split(",").map((part) => {
    const match = /^(\d+):(\d+)(?:@(\d+):(\d+))?$/.exec(part.trim());
    if (!match) {
      throw new Error("Invalid animation step");
    }
    return {
      frame: Number(match[1]) - 1,
      durationMs: Number(match[2]),
      ...(match[3] === undefined
        ? {}
        : { pivot: { x: Number(match[3]), y: Number(match[4]) } })
    };
  });
}

export function mountCycleDemo(): void {
  const menu = document.querySelector("#studio-files");
  if (
    !menu ||
    new URLSearchParams(location.search).get("animation") !== "demo"
  ) {
    return;
  }
  const open = document.createElement("button");
  open.type = "button";
  open.id = "studio-cycle-open";
  open.className = "studio-button";
  localizeText(open, "Animation cycles (demo)");
  menu.append(open);

  const dialog = document.createElement("dialog");
  dialog.id = "studio-cycle-dialog";
  dialog.className = "studio-credits-dialog studio-reference-demo";
  dialog.setAttribute("aria-labelledby", "cycle-title");
  const title = document.createElement("h2");
  title.id = "cycle-title";
  localizeText(title, "Animation cycles (demo)");
  const note = document.createElement("p");
  localizeText(
    note,
    "Use frame:milliseconds, separated by commas. Example: 1:100, 2:160@4:8."
  );
  dialog.append(title, note);

  const saved = document.createElement("select");
  const name = document.createElement("input");
  name.maxLength = 80;
  const direction = document.createElement("select");
  for (const label of CYCLE_DIRECTIONS) {
    direction.add(
      new Option(
        label === "none" ? t("No direction") : label.toUpperCase(),
        label
      )
    );
  }
  const repeat = document.createElement("select");
  repeat.add(new Option(t("Loop cycle"), "loop"));
  repeat.add(new Option(t("Play once"), "once"));
  const pivotX = document.createElement("input");
  const pivotY = document.createElement("input");
  for (const input of [pivotX, pivotY]) {
    input.type = "number";
    input.min = "0";
    input.step = "1";
  }
  const frames = document.createElement("textarea");
  frames.maxLength = 24_000;
  frames.rows = 2;
  const field = (input: HTMLElement, id: string, text: string) => {
    input.id = id;
    const label = document.createElement("label");
    label.htmlFor = id;
    localizeText(label, text);
    dialog.append(label, input);
  };
  field(saved, "cycle-select", "Saved cycles");
  field(name, "cycle-name", "Cycle name");
  field(direction, "cycle-direction", "Cycle direction");
  field(repeat, "cycle-repeat", "Playback mode");
  field(pivotX, "cycle-pivot-x", "Pivot X");
  field(pivotY, "cycle-pivot-y", "Pivot Y");
  field(frames, "cycle-frames", "Frames and durations");

  const preview = document.createElement("figure");
  const canvas = document.createElement("canvas");
  const caption = document.createElement("figcaption");
  preview.append(canvas, caption);
  preview.hidden = true;
  const status = document.createElement("p");
  status.id = "cycle-status";
  status.setAttribute("role", "status");
  const actions = document.createElement("div");
  actions.className = "studio-reference-actions";
  dialog.append(preview, status, actions);
  document.body.append(dialog);

  let timer: number | undefined;
  let exporting = false;
  const fromDocument = () =>
    app.piskelController?.getPiskel()?.animationCycles?.cycles ?? [];
  const tell = (key: string) => {
    status.textContent = t(key);
  };
  const stop = () => {
    if (timer !== undefined) {
      cancelAnimationFrame(timer);
      timer = undefined;
    }
    preview.hidden = true;
  };
  const action = (id: string, text: string, handler: () => void) => {
    const b = document.createElement("button");
    b.id = id;
    b.type = "button";
    b.className = "studio-button";
    localizeText(b, text);
    b.addEventListener("click", handler);
    actions.append(b);
    return b;
  };
  const load = (id = "") => {
    stop();
    saved.replaceChildren(new Option(t("New cycle"), ""));
    const cycles = fromDocument();
    for (const cycle of cycles) {
      saved.add(new Option(`${cycle.name} (${cycle.direction})`, cycle.id));
    }
    const cycle = cycles.find((c) => c.id === id);
    saved.value = cycle?.id ?? "";
    name.value = cycle?.name ?? "";
    direction.value = cycle?.direction ?? "none";
    repeat.value = cycle?.repeat ?? "loop";
    const doc = app.piskelController;
    pivotX.value = String(
      cycle?.pivot.x ?? Math.floor((doc?.getWidth() ?? 0) / 2)
    );
    pivotY.value = String(cycle?.pivot.y ?? doc?.getHeight() ?? 0);
    frames.value =
      cycle?.steps
        .map(
          (step) =>
            `${step.frame + 1}:${step.durationMs}${step.pivot ? `@${step.pivot.x}:${step.pivot.y}` : ""}`
        )
        .join(", ") ?? `${(doc?.getCurrentFrameIndex() ?? 0) + 1}:120`;
    play.disabled = !cycle;
    remove.disabled = !cycle;
    exportButton.disabled = exporting || !cycles.length;
  };
  action("cycle-save", "Save cycle", () => {
    const controller = app.piskelController;
    if (!controller) {
      return;
    }
    const id = saved.value || crypto.randomUUID();
    try {
      const next = {
        id,
        name: name.value.trim(),
        direction: direction.value,
        repeat: repeat.value,
        pivot: { x: pivotX.valueAsNumber, y: pivotY.valueAsNumber },
        steps: stepsFromInput(frames.value)
      };
      const cycles = fromDocument();
      controller.setAnimationCycles({
        version: 1,
        cycles: cycles.some((c) => c.id === id)
          ? cycles.map((c) => (c.id === id ? next : c))
          : [...cycles, next]
      });
      load(id);
      tell("Cycle saved in the document.");
    } catch {
      tell("Check the cycle name, frames, durations and pivot.");
    }
  });
  const play = action("cycle-play", "Play saved cycle", () => {
    stop();
    const piskel = app.piskelController?.getPiskel();
    const cycle: AnimationCycle | undefined = fromDocument().find(
      (c) => c.id === saved.value
    );
    if (!piskel || !cycle) {
      return;
    }
    try {
      const source = captureCyclePreview(piskel, piskel.animationCycles);
      canvas.width = source.layout.width;
      canvas.height = source.layout.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Canvas unavailable");
      }
      let last = -1;
      const start = performance.now();
      const tick = (now: number) => {
        if (!dialog.open) {
          stop();
          return;
        }
        const elapsed = Math.max(0, Math.floor(now - start));
        const pose = sampleAnimationCycle(cycle, elapsed);
        if (pose.step !== last) {
          last = pose.step;
          const next = source.sample(cycle.id, elapsed);
          ctx.putImageData(
            new ImageData(
              new Uint8ClampedArray(next.rgba),
              canvas.width,
              canvas.height
            ),
            0,
            0
          );
          caption.textContent = t("Frame {frame} · Pivot ({x}, {y})", {
            frame: next.frame + 1,
            ...next.pivot
          });
        }
        timer = pose.finished ? undefined : requestAnimationFrame(tick);
      };
      preview.hidden = false;
      tell("Playing the saved cycle.");
      tick(start);
    } catch {
      stop();
      tell("Cycle preview is unavailable for this document.");
    }
  });
  action("cycle-stop", "Stop playback", stop);
  const remove = action("cycle-remove", "Remove cycle", () => {
    const controller = app.piskelController;
    if (controller && saved.value) {
      controller.setAnimationCycles({
        version: 1,
        cycles: fromDocument().filter((c) => c.id !== saved.value)
      });
      load();
      tell("Cycle removed. You can undo this.");
    }
  });
  const exportButton = action("cycle-export", "Download animation ZIP", () => {
    const document = app.piskelController?.getPiskel();
    if (!document || exporting) {
      return;
    }
    exporting = true;
    exportButton.disabled = true;
    tell("Preparing saved cycles for download.");
    void exportAnimationZip(document)
      .then((zip) => {
        const url = URL.createObjectURL(zip);
        const link = window.document.createElement("a");
        link.href = url;
        link.download = "orvalis-animation.zip";
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        tell("Animation ZIP ready: spritesheet and JSON manifest.");
      })
      .catch(() =>
        tell("Could not export. Save a cycle and check the animation size.")
      )
      .finally(() => {
        exporting = false;
        exportButton.disabled = !fromDocument().length;
      });
  });
  action("cycle-close", "Close", () => dialog.close());
  open.addEventListener("click", () => {
    load();
    status.textContent = "";
    applyTranslations(dialog);
    dialog.showModal();
    name.focus();
  });
  saved.addEventListener("change", () => {
    status.textContent = "";
    load(saved.value);
  });
  dialog.addEventListener("keydown", (event) => event.stopPropagation());
  dialog.addEventListener("close", () => {
    stop();
    open.focus();
  });
  $.subscribe(Events.PISKEL_RESET, () => {
    if (dialog.open) {
      load(saved.value);
    }
  });
}
