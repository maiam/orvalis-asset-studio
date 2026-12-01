import { app } from "@/app";
import { assertInitialized } from "@/utils/core";
import { t, applyTranslations } from "@/studio/I18n";
import { LibraryRepository } from "@/studio/library/Repository";
import { decodeDocument } from "@/studio/library/EditorBridge";
import { NativeHistory } from "@/studio/precision/NativeHistory";
import {
  FACES,
  defaultMapping,
  readMapping,
  type Face,
  type FaceSource,
  type VoxelMapping
} from "./Mapping";
import { documentTexture, type TexturePixels } from "./Texture";
import { VoxelRenderer } from "./Renderer";
export class VoxelPanel {
  private get controller() {
    return assertInitialized(app.piskelController, "piskelController");
  }
  private dialog = document.createElement("dialog");
  private canvas = document.createElement("canvas");
  private message = document.createElement("p");
  private renderer: VoxelRenderer | undefined;
  private recovery: WEBGL_lose_context | null = null;
  private mapping = defaultMapping();
  private activeKey = "";
  private activePixels: TexturePixels | undefined;
  private sourceErrors = new Set<Face>();
  private requests = new Map<string, Promise<TexturePixels>>();
  private sources = new Map<Face, TexturePixels>();
  private selectors = new Map<Face, HTMLSelectElement>();
  private repository = new LibraryRepository();
  private frameRequest = 0;
  private generation = 0;
  private document = this.controller.getPiskel();
  private yaw = this.range("Orbit", -180, 180, 35);
  private pitch = this.range("Elevation", -85, 85, 25);
  private zoom = this.range("Voxel zoom", 10, 90, 32);
  private composition = document.createElement("input");
  private background = document.createElement("input");
  private lighting = document.createElement("input");
  private button = document.createElement("button");
  constructor() {
    this.dialog.id = "studio-voxel";
    this.dialog.className = "studio-voxel";
    this.dialog.setAttribute("aria-labelledby", "voxel-title");
    const title = document.createElement("h2");
    title.id = "voxel-title";
    title.dataset.i18n = "Voxel preview";
    title.textContent = t("Voxel preview");
    this.dialog.append(title);
    this.canvas.id = "voxel-canvas";
    this.canvas.width = 600;
    this.canvas.height = 360;
    this.canvas.setAttribute("aria-label", t("Voxel preview"));
    this.canvas.dataset.i18nAriaLabel = "Voxel preview";
    this.canvas.tabIndex = 0;
    this.dialog.append(this.canvas);
    this.message.id = "voxel-message";
    this.message.setAttribute("role", "status");
    this.dialog.append(this.message);
    for (const face of FACES) {
      const select = document.createElement("select");
      select.id = "voxel-" + face;
      this.field(face[0].toUpperCase() + face.slice(1) + " face", select);
      this.selectors.set(face, select);
      select.addEventListener("change", () => {
        try {
          this.mapping.faces[face] = JSON.parse(select.value) as FaceSource;
          void this.resolveFace(face);
        } catch {
          this.message.textContent = t(
            "Could not load voxel texture. The 2D editor remains available."
          );
        }
      });
    }
    for (const input of [this.yaw, this.pitch, this.zoom]) {
      this.field(input.name, input);
    }
    this.composition.type = "checkbox";
    this.composition.id = "voxel-composition";
    this.field("Three blocks", this.composition);
    this.background.type = "color";
    this.background.value = "#151a1e";
    this.background.id = "voxel-background";
    this.field("Preview background", this.background);
    this.lighting.type = "checkbox";
    this.lighting.id = "voxel-light";
    this.field("Inspection lighting", this.lighting);
    this.action("Save face mapping", "voxel-save", () => this.save());
    this.action("Restart preview", "voxel-restart", () => this.start());
    this.action("Close", "voxel-close", () => this.dialog.close());
    this.dialog.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        this.dialog.close();
      }
      e.stopPropagation();
    });
    this.dialog.addEventListener("close", () => {
      this.stop();
      this.button.focus();
    });
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      if (this.dialog.open) {
        cancelAnimationFrame(this.frameRequest);
        this.dialog.dataset.state = "lost";
        this.message.textContent = t(
          "WebGL context lost. Restart the preview; the 2D editor remains available."
        );
      }
    });
    this.canvas.addEventListener("webglcontextrestored", () => {
      if (this.dialog.open) {
        this.start();
      }
    });
    let drag: { x: number; y: number; yaw: number; pitch: number } | undefined;
    this.canvas.addEventListener("pointerdown", (e) => {
      drag = {
        x: e.clientX,
        y: e.clientY,
        yaw: Number(this.yaw.value),
        pitch: Number(this.pitch.value)
      };
      this.canvas.setPointerCapture(e.pointerId);
    });
    this.canvas.addEventListener("pointermove", (e) => {
      if (!drag) {
        return;
      }
      this.yaw.value = String(drag.yaw + (e.clientX - drag.x));
      this.pitch.value = String(drag.pitch + (e.clientY - drag.y));
    });
    this.canvas.addEventListener("pointerup", () => {
      drag = undefined;
    });
    this.canvas.addEventListener("pointercancel", () => {
      drag = undefined;
    });
    this.canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.zoom.value = String(
          Number(this.zoom.value) + (e.deltaY < 0 ? 3 : -3)
        );
      },
      { passive: false }
    );
    document.body.append(this.dialog);
    this.button.id = "studio-voxel-open";
    this.button.className = "studio-button";
    this.button.dataset.i18n = "Voxel preview";
    this.button.textContent = t("Voxel preview");
    document.querySelector("#studio-files")?.append(this.button);
    this.button.addEventListener("click", (e) => {
      e.stopPropagation();
      applyTranslations(this.dialog);
      this.dialog.show();
      void this.open();
    });
  }
  private range(
    name: string,
    min: number,
    max: number,
    value: number
  ): HTMLInputElement {
    const input = document.createElement("input");
    input.type = "range";
    input.name = name;
    input.id = "voxel-" + name.toLowerCase().replace(/ /g, "-");
    input.min = String(min);
    input.max = String(max);
    input.value = String(value);
    return input;
  }
  private field(name: string, input: HTMLElement): void {
    const label = document.createElement("label"),
      span = document.createElement("span");
    span.dataset.i18n = name;
    span.textContent = t(name);
    label.append(span, input);
    this.dialog.append(label);
  }
  private action(name: string, id: string, action: () => void): void {
    const button = document.createElement("button");
    button.id = id;
    button.type = "button";
    button.className = "studio-button";
    button.dataset.i18n = name;
    button.textContent = t(name);
    button.addEventListener("click", action);
    this.dialog.append(button);
  }
  private async open(): Promise<void> {
    this.document = this.controller.getPiskel();
    this.mapping = readMapping(this.document.voxelPreview) || defaultMapping();
    const token = ++this.generation;
    this.dialog.setAttribute("aria-busy", "true");
    try {
      const choices: { name: string; source: FaceSource }[] = [
        { name: t("Active document"), source: { kind: "document" } },
        { name: t("Empty face"), source: { kind: "empty" } }
      ];
      catalog: for (const project of (await this.repository.projects()).slice(
        0,
        32
      )) {
        for (const asset of (await this.repository.assets(project.id)).slice(
          0,
          128
        )) {
          const loaded = await this.repository.load(asset.id);
          for (const revision of loaded.revisions.slice(-32)) {
            if (choices.length >= 258 || token !== this.generation) {
              break catalog;
            }
            choices.push({
              name: project.name + " / " + asset.name + " / " + revision.number,
              source: {
                kind: "revision",
                assetId: asset.id,
                revisionId: revision.id
              }
            });
          }
        }
      }
      if (!this.dialog.open || token !== this.generation) {
        return;
      }
      for (const face of FACES) {
        const select = assertInitialized(
          this.selectors.get(face),
          "face selector"
        );
        select.replaceChildren();
        for (const choice of choices) {
          select.add(new Option(choice.name, JSON.stringify(choice.source)));
        }
        const value = JSON.stringify(this.mapping.faces[face]);
        if (![...select.options].some((o) => o.value === value)) {
          select.add(new Option(t("Saved revision"), value));
        }
        select.value = value;
      }
      this.start();
      await Promise.all(FACES.map((face) => this.resolveFace(face)));
    } catch {
      if (this.dialog.open && token === this.generation) {
        this.start();
        this.message.textContent = t(
          "Could not load voxel texture. The 2D editor remains available."
        );
      }
    } finally {
      if (token === this.generation) {
        this.dialog.setAttribute("aria-busy", "false");
      }
    }
  }
  private async resolveFace(face: Face): Promise<void> {
    const token = this.generation,
      source = JSON.stringify(this.mapping.faces[face]);
    this.sources.delete(face);
    this.sourceErrors.delete(face);
    this.renderer?.setFace(face, {
      width: 1,
      height: 1,
      rgba: new Uint8Array(4)
    });
    const selected = this.mapping.faces[face];
    if (selected.kind !== "revision") {
      this.readyMessage();
      return;
    }
    try {
      const key = selected.assetId + "/" + selected.revisionId;
      let request = this.requests.get(key);
      if (!request) {
        const pending: Promise<TexturePixels> = this.repository
          .load(selected.assetId)
          .then(async ({ revisions }) => {
            const revision = revisions.find(
              (r) => r.id === selected.revisionId
            );
            if (!revision) {
              throw new Error("missing");
            }
            const piskel = await decodeDocument(
              revision.document,
              revision.pixels
            );
            return documentTexture(piskel, 0);
          })
          .finally(() => {
            if (this.requests.get(key) === pending) {
              this.requests.delete(key);
            }
          });
        this.requests.set(key, pending);
        request = pending;
      }
      const pixels = await request;
      if (
        this.dialog.open &&
        token === this.generation &&
        source === JSON.stringify(this.mapping.faces[face])
      ) {
        this.sources.set(face, pixels);
        this.readyMessage();
      }
    } catch {
      if (
        this.dialog.open &&
        token === this.generation &&
        source === JSON.stringify(this.mapping.faces[face])
      ) {
        this.sourceErrors.add(face);
        this.readyMessage();
      }
    }
  }
  private readyMessage(): void {
    if (this.dialog.dataset.state !== "ready") {
      return;
    }
    this.message.textContent = t(
      this.sourceErrors.size
        ? "Saved revision unavailable. Its face is empty; the 2D editor remains available."
        : "Drag to orbit. Saved revisions stay pinned; active faces follow the current frame."
    );
  }
  private start(): void {
    this.stopRenderer();
    if (!this.dialog.open) {
      return;
    }
    try {
      const context = this.canvas.getContext("webgl", {
        alpha: false,
        antialias: false,
        preserveDrawingBuffer: true
      });
      if (context?.isContextLost()) {
        this.dialog.dataset.state = "lost";
        this.recovery?.restoreContext();
        return;
      }
      this.renderer = new VoxelRenderer(this.canvas);
      this.recovery = this.renderer.gl.getExtension("WEBGL_lose_context");
      this.dialog.dataset.state = "ready";
      this.readyMessage();
      this.tick();
    } catch {
      this.dialog.dataset.state = "unavailable";
      this.message.textContent = t(
        "WebGL unavailable. The 2D editor remains available."
      );
    }
  }
  private tick = (): void => {
    if (
      !this.renderer ||
      !this.dialog.open ||
      this.renderer.gl.isContextLost()
    ) {
      return;
    }
    const current = this.controller.getPiskel();
    if (current !== this.document) {
      this.document = current;
      this.mapping = readMapping(current.voxelPreview) || defaultMapping();
      for (const face of FACES) {
        const select = assertInitialized(
            this.selectors.get(face),
            "face selector"
          ),
          source = this.mapping.faces[face],
          value = JSON.stringify(source);
        if (![...select.options].some((option) => option.value === value)) {
          select.add(
            new Option(
              t(
                source.kind === "document"
                  ? "Active document"
                  : source.kind === "empty"
                    ? "Empty face"
                    : "Saved revision"
              ),
              value
            )
          );
        }
        select.value = value;
        void this.resolveFace(face);
      }
    }
    try {
      const frameIndex = this.controller.getCurrentFrameIndex();
      const key = JSON.stringify([
        current.getWidth(),
        current.getHeight(),
        frameIndex,
        current
          .getLayers()
          .map((l) => [l.getOpacity(), l.getFrameAt(frameIndex)?.getHash()])
      ]);
      if (key !== this.activeKey) {
        this.activeKey = key;
        this.activePixels = undefined;
      }
      let active: TexturePixels | undefined = this.activePixels;
      for (const face of FACES) {
        const source = this.mapping.faces[face];
        if (source.kind === "document") {
          active ||= documentTexture(
            current,
            this.controller.getCurrentFrameIndex()
          );
        }
        const pixels =
          source.kind === "document"
            ? active
            : source.kind === "revision"
              ? this.sources.get(face)
              : undefined;
        this.renderer.setFace(
          face,
          pixels || { width: 1, height: 1, rgba: new Uint8Array(4) }
        );
      }
      this.activePixels = active;
      this.renderer.draw(
        (Number(this.yaw.value) * Math.PI) / 180,
        (Number(this.pitch.value) * Math.PI) / 180,
        Number(this.zoom.value) / 100,
        this.composition.checked,
        this.background.value,
        this.lighting.checked
      );
      this.canvas.dataset.textures = String(this.renderer.resourceCount);
      this.canvas.dataset.uploads = String(this.renderer.uploads);
    } catch {
      this.message.textContent = t(
        "Could not load voxel texture. The 2D editor remains available."
      );
    }
    this.frameRequest = requestAnimationFrame(this.tick);
  };
  private save(): void {
    if (this.controller.getPiskel() !== this.document) {
      this.message.textContent = t(
        "Document changed. Reopen the preview before saving."
      );
      return;
    }
    const mapping: VoxelMapping = assertInitialized(
      readMapping(this.mapping),
      "voxel mapping"
    );
    NativeHistory.deserialize(
      NativeHistory.serialize(this.document),
      (piskel) => {
        piskel.voxelPreview = mapping;
        this.controller.setPiskel(piskel, { preserveState: true });
        this.document = piskel;
      }
    );
    this.message.textContent = t(
      "Face mapping saved. Pixels were not changed."
    );
    if (this.sourceErrors.size) {
      this.message.textContent +=
        " " +
        t(
          "Saved revision unavailable. Its face is empty; the 2D editor remains available."
        );
    }
  }
  private stopRenderer(): void {
    cancelAnimationFrame(this.frameRequest);
    this.renderer?.dispose();
    this.renderer = undefined;
    this.canvas.dataset.textures = "0";
  }
  private stop(): void {
    this.generation++;
    this.stopRenderer();
    this.sources.clear();
    this.sourceErrors.clear();
    this.requests.clear();
    void this.repository.close();
  }
}
