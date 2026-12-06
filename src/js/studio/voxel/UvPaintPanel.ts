import { applyTranslations, localizeText, t } from "@/studio/I18n";
import { encodePng } from "@/studio/precision/NativePng";
import { FACES, type Face } from "./Mapping";
import { VoxelRenderer } from "./Renderer";
import type { TexturePixels } from "./Texture";
import {
  FACE_VIEW,
  TILE,
  grassBlock,
  paintStroke,
  type Ink,
  type Point
} from "./UvPaint";

const FACE_LABELS: Record<Face, string> = {
  front: "Front face",
  back: "Back face",
  right: "Right face",
  left: "Left face",
  top: "Top face",
  bottom: "Bottom face"
};

export function mountUvPaintDemo(): void {
  const menu = document.querySelector("#studio-files");
  if (!menu || new URLSearchParams(location.search).get("uv") !== "demo") {
    return;
  }
  const dialog = document.createElement("dialog");
  dialog.id = "studio-uv-dialog";
  dialog.className = "studio-credits-dialog studio-reference-demo";
  dialog.setAttribute("aria-labelledby", "uv-title");
  const title = document.createElement("h2");
  title.id = "uv-title";
  localizeText(title, "Paint cube faces (demo)");
  const help = document.createElement("p");
  localizeText(
    help,
    "Paint any face below. Changes stay in this demo until you export a face."
  );
  const toolbar = document.createElement("div");
  toolbar.className = "studio-uv-toolbar";
  const body = document.createElement("div");
  body.className = "studio-uv-layout";
  const grid = document.createElement("div");
  grid.className = "studio-uv-net";
  const preview = document.createElement("canvas");
  preview.id = "uv-cube";
  preview.width = 320;
  preview.height = 260;
  preview.dataset.i18nAriaLabel = "Voxel preview";
  preview.setAttribute("aria-label", t("Voxel preview"));
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  status.id = "uv-status";
  const fallback = document.createElement("p");
  fallback.hidden = true;
  localizeText(
    fallback,
    "WebGL unavailable. You can still paint and export faces."
  );
  const viewer = document.createElement("div");
  viewer.append(preview, fallback);
  body.append(grid, viewer);
  dialog.append(title, help, toolbar, body, status);
  document.body.append(dialog);

  const faces = grassBlock();
  const history: { face: Face; before: TexturePixels }[] = [];
  const tiles = new Map<
    Face,
    { canvas: HTMLCanvasElement; region: HTMLElement }
  >();
  let renderer: VoxelRenderer | undefined;
  let selected: Face = "top";
  let inspect = false;
  let drawing:
    | {
        face: Face;
        pointerId: number;
        last?: Point;
        before: TexturePixels;
        ink: Ink;
      }
    | undefined;

  function button(root: Element, id: string, label: string, click: () => void) {
    const b = document.createElement("button");
    b.id = id;
    b.type = "button";
    b.className = "studio-button";
    localizeText(b, label);
    b.addEventListener("click", click);
    root.append(b);
    return b;
  }
  const color = document.createElement("input");
  color.type = "color";
  color.value = "#f3cf52";
  color.id = "uv-ink";
  const colorLabel = document.createElement("label");
  const colorText = document.createElement("span");
  localizeText(colorText, "Paint color");
  colorLabel.append(colorText, color);
  toolbar.append(colorLabel);
  const inspectButton = button(
    toolbar,
    "uv-inspect",
    "Inspect selected face",
    () => {
      inspect = !inspect;
      inspectButton.setAttribute("aria-pressed", String(inspect));
      draw();
    }
  );
  inspectButton.setAttribute("aria-pressed", "false");
  const undo = button(toolbar, "uv-undo", "Undo UV stroke", () => {
    const entry = history.pop();
    if (entry) {
      setPixels(entry.face, entry.before);
      select(entry.face);
      describe();
    }
    undo.disabled = !history.length;
  });
  undo.disabled = true;
  button(toolbar, "uv-export", "Export selected face as PNG", () => {
    const pixels = faces.get(selected);
    if (!pixels) {
      return;
    }
    const url = URL.createObjectURL(
      encodePng(pixels.width, pixels.height, pixels.rgba)
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `orvalis-uv-${selected}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  button(toolbar, "uv-close", "Close", () => dialog.close());

  function describe(point?: Point): void {
    status.textContent =
      t(FACE_LABELS[selected]) +
      (point ? ` • X ${point[0]}, Y ${point[1]}` : "");
  }
  function select(face: Face): void {
    selected = face;
    for (const [key, tile] of tiles) {
      tile.region.dataset.selected = String(key === face);
      tile.region
        .querySelector("button")
        ?.setAttribute("aria-pressed", String(key === face));
    }
    describe();
    draw();
  }
  function ink(): Ink {
    const hex = color.value;
    return [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16),
      255
    ];
  }
  function pointAt(
    e: PointerEvent,
    canvas: HTMLCanvasElement
  ): Point | undefined {
    const box = canvas.getBoundingClientRect();
    const x = Math.floor((TILE * (e.clientX - box.left)) / box.width);
    const y = Math.floor((TILE * (e.clientY - box.top)) / box.height);
    return x >= 0 && x < TILE && y >= 0 && y < TILE ? [x, y] : undefined;
  }
  function showPixels(face: Face, pixels: TexturePixels): void {
    tiles
      .get(face)
      ?.canvas.getContext("2d")
      ?.putImageData(
        new ImageData(new Uint8ClampedArray(pixels.rgba), TILE, TILE),
        0,
        0
      );
  }
  function setPixels(face: Face, pixels: TexturePixels): void {
    faces.set(face, pixels);
    showPixels(face, pixels);
    renderer?.setFace(face, pixels);
    draw();
  }
  function stroke(face: Face, from: Point, to: Point, value: Ink): void {
    const before = faces.get(face);
    if (before) {
      const after = paintStroke(before, from, to, value);
      if (after !== before) {
        setPixels(face, after);
      }
    }
    describe(to);
  }
  function remember(face: Face, before: TexturePixels): void {
    if (faces.get(face) !== before) {
      history.push({ face, before });
      if (history.length > 32) {
        history.shift();
      }
      undo.disabled = false;
    }
  }
  function finish(): void {
    if (drawing) {
      remember(drawing.face, drawing.before);
      drawing = undefined;
    }
  }
  function draw(): void {
    const [yaw, pitch] = inspect ? FACE_VIEW[selected] : [0.58, 0.56];
    renderer?.draw(yaw, pitch, 0.58, false, "#151a1e", false);
    preview.dataset.uploads = String(renderer?.uploads ?? 0);
  }
  function start(): void {
    renderer?.dispose();
    renderer = undefined;
    try {
      renderer = new VoxelRenderer(preview);
      if (renderer.gl.isContextLost()) {
        throw new Error("WebGL context lost");
      }
      for (const [face, pixels] of faces) {
        renderer.setFace(face, pixels);
      }
      draw();
      fallback.hidden = true;
      preview.hidden = false;
    } catch {
      renderer?.dispose();
      renderer = undefined;
      fallback.hidden = false;
      preview.hidden = true;
    }
  }
  for (const face of FACES) {
    const region = document.createElement("figure");
    region.dataset.face = face;
    const stage = document.createElement("div");
    stage.className = "studio-uv-tile";
    const canvas = document.createElement("canvas");
    const marker = document.createElement("span");
    marker.className = "studio-uv-cursor";
    marker.setAttribute("aria-hidden", "true");
    const caption = document.createElement("figcaption");
    caption.id = `uv-label-${face}`;
    button(caption, `uv-select-${face}`, FACE_LABELS[face], () => select(face));
    canvas.width = canvas.height = TILE;
    canvas.id = `uv-face-${face}`;
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-labelledby", caption.id);
    canvas.setAttribute("aria-describedby", "uv-keyboard");
    stage.append(canvas, marker);
    region.append(stage, caption);
    grid.append(region);
    tiles.set(face, { canvas, region });
    const initial = faces.get(face);
    if (initial) {
      showPixels(face, initial);
    }
    let cursor: Point = [0, 0];
    function moveCursor(point: Point): void {
      cursor = point;
      marker.style.left = `${(point[0] * 100) / TILE}%`;
      marker.style.top = `${(point[1] * 100) / TILE}%`;
      describe(point);
    }
    canvas.addEventListener("focus", () => {
      select(face);
      moveCursor(cursor);
    });
    canvas.addEventListener("pointerdown", (e) => {
      const point = pointAt(e, canvas);
      const before = faces.get(face);
      if (drawing || !point || !before || e.button !== 0) {
        return;
      }
      select(face);
      canvas.setPointerCapture(e.pointerId);
      drawing = {
        face,
        before,
        pointerId: e.pointerId,
        last: point,
        ink: ink()
      };
      moveCursor(point);
      stroke(face, point, point, drawing.ink);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (drawing?.face !== face || drawing.pointerId !== e.pointerId) {
        return;
      }
      const point = pointAt(e, canvas);
      if (point) {
        moveCursor(point);
        stroke(face, drawing.last ?? point, point, drawing.ink);
      }
      drawing.last = point;
    });
    canvas.addEventListener("lostpointercapture", (e) => {
      if (drawing?.pointerId === e.pointerId) {
        finish();
      }
    });
    canvas.addEventListener("keydown", (e) => {
      if (drawing) {
        return;
      }
      const arrows: Record<string, Point> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1]
      };
      const step = arrows[e.key];
      if (step) {
        e.preventDefault();
        const clamp = (n: number) => Math.min(TILE - 1, Math.max(0, n));
        moveCursor([clamp(cursor[0] + step[0]), clamp(cursor[1] + step[1])]);
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        const before = faces.get(face);
        if (before) {
          stroke(face, cursor, cursor, ink());
          remember(face, before);
        }
      }
    });
  }
  const keyboard = document.createElement("p");
  keyboard.id = "uv-keyboard";
  localizeText(keyboard, "Keyboard: move with arrows, paint with Space.");
  dialog.append(keyboard);
  const open = button(menu, "studio-uv-open", "Paint cube faces (demo)", () => {
    applyTranslations(dialog);
    dialog.showModal();
    select(selected);
    start();
  });
  preview.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    fallback.hidden = false;
    preview.hidden = true;
  });
  preview.addEventListener("webglcontextrestored", () => {
    if (dialog.open) {
      start();
    }
  });
  dialog.addEventListener("keydown", (e) => e.stopPropagation());
  dialog.addEventListener("close", () => {
    finish();
    renderer?.dispose();
    renderer = undefined;
    open.focus();
  });
}
