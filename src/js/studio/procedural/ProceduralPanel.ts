import { app } from "@/app";
import { Events } from "@/Events";
import { t, applyTranslations } from "@/studio/I18n";
import { PRESETS, defaultProfile } from "@/studio/precision/Profile";
import {
  activeProject,
  PROJECT_CHANGED
} from "@/studio/precision/ProjectContext";
import { applyGeneration, documentToken } from "./ApplyGeneration";
import { GenerationService, type Generation } from "./GenerationService";
import {
  defaultRecipe,
  GenerationError,
  MATERIALS,
  MATERIAL_LABELS,
  normalizeRecipe,
  type Material,
  type Recipe
} from "./Recipe";
export class ProceduralPanel {
  private dialog = document.createElement("dialog");
  private material = document.createElement("select");
  private size = document.createElement("select");
  private seed = this.number(0, 0xffffffff, 1);
  private intensity = this.number(0, 100, 75);
  private distribution = this.number(0, 100, 30);
  private featureSize = this.number(1, 32, 4);
  private coverage = this.number(0, 100, 100);
  private geometry = document.createElement("select");
  private mode = document.createElement("select");
  private x = this.number(0, 4095, 0);
  private y = this.number(0, 4095, 0);
  private saved = document.createElement("select");
  private canvas = document.createElement("canvas");
  private swatches = document.createElement("div");
  private profile = document.createElement("p");
  private message = document.createElement("p");
  private apply: HTMLButtonElement;
  private cancel: HTMLButtonElement;
  private service = new GenerationService();
  private result: Generation | undefined;
  private token = "";
  private request = 0;
  private generating = false;
  private applying = false;
  constructor() {
    this.dialog.id = "studio-procedural";
    this.dialog.className = "studio-procedural";
    this.dialog.setAttribute("aria-labelledby", "procedural-title");
    const title = document.createElement("h2");
    title.id = "procedural-title";
    title.dataset.i18n = "Procedural textures";
    title.textContent = t("Procedural textures");
    const note = document.createElement("p");
    note.dataset.i18n =
      "Preview does not change your drawing. Palette and transparency follow the project profile in Precision editor.";
    note.textContent = t(note.dataset.i18n);
    this.dialog.append(title, note, this.profile);
    const layout = document.createElement("div");
    layout.className = "procedural-layout";
    const parameters = document.createElement("fieldset");
    const legend = document.createElement("legend");
    legend.dataset.i18n = "Texture settings";
    legend.textContent = t("Texture settings");
    parameters.append(legend);
    const preview = document.createElement("div");
    preview.className = "procedural-preview";
    this.canvas.id = "procedural-preview";
    this.canvas.width = 16;
    this.canvas.height = 16;
    this.canvas.setAttribute("aria-label", t("Generated texture preview"));
    this.swatches.id = "procedural-swatches";
    this.swatches.className = "procedural-swatches";
    preview.append(this.canvas, this.swatches);
    layout.append(parameters, preview);
    this.dialog.append(layout);
    for (const material of MATERIALS) {
      this.option(this.material, material, MATERIAL_LABELS[material]);
    }
    this.field(parameters, "Material", this.material, "procedural-material");
    for (const size of PRESETS) {
      this.option(this.size, String(size), `${size} × ${size}`);
    }
    this.field(parameters, "Resolution", this.size, "procedural-size");
    this.field(parameters, "Seed", this.seed, "procedural-seed");
    this.field(
      parameters,
      "Intensity (0–100)",
      this.intensity,
      "procedural-intensity"
    );
    this.field(
      parameters,
      "Fine grain (0–100)",
      this.distribution,
      "procedural-distribution"
    );
    this.field(
      parameters,
      "Feature size (1–32)",
      this.featureSize,
      "procedural-feature-size"
    );
    for (const [value, label] of [
      ["material", "Material pattern"],
      ["bands", "Bands"],
      ["square-rings", "Square rings"],
      ["diamond", "Diamond"]
    ]) {
      this.option(this.geometry, value, label);
    }
    this.field(parameters, "Geometry", this.geometry, "procedural-geometry");
    this.field(
      parameters,
      "Leaf coverage (0–100)",
      this.coverage,
      "procedural-coverage"
    );
    this.material.addEventListener("change", () => {
      this.coverage.value =
        this.material.value === "leaves" &&
        activeProject?.profile?.alpha !== "opaque"
          ? "75"
          : "100";
      this.coverage.disabled = this.material.value !== "leaves";
    });
    for (const input of [
      this.material,
      this.size,
      this.seed,
      this.intensity,
      this.distribution,
      this.featureSize,
      this.geometry,
      this.coverage
    ]) {
      input.addEventListener("input", () => this.invalidate());
      input.addEventListener("change", () => this.invalidate());
    }
    this.button(
      "Generate preview",
      "procedural-generate",
      () => void this.generate()
    );
    this.cancel = this.button("Cancel generation", "procedural-cancel", () => {
      this.invalidate();
      this.tell("Generation cancelled. Your drawing is unchanged.");
    });
    const target = document.createElement("fieldset"),
      targetLegend = document.createElement("legend");
    targetLegend.dataset.i18n = "Apply to current frame";
    targetLegend.textContent = t("Apply to current frame");
    target.append(targetLegend);
    this.option(this.mode, "new-layer", "New layer");
    this.option(this.mode, "replace", "Replace current layer area");
    this.field(target, "Destination", this.mode, "procedural-mode");
    this.field(target, "Left (x)", this.x, "procedural-x");
    this.field(target, "Top (y)", this.y, "procedural-y");
    this.dialog.append(target);
    this.apply = this.button(
      "Apply texture",
      "procedural-apply",
      () => void this.applyResult()
    );
    this.field(this.dialog, "Saved recipes", this.saved, "procedural-recipes");
    this.saved.addEventListener("change", () => this.invalidate());
    this.button("Regenerate saved recipe", "procedural-regenerate", () => {
      const piskel = app.piskelController?.getPiskel(),
        record = piskel?.proceduralRecipes.find(
          (r) => r.id === this.saved.value
        );
      this.invalidate();
      try {
        if (!record) {
          throw new GenerationError("invalid");
        }
        const recipe = normalizeRecipe(record.recipe);
        this.populate(recipe);
        void this.generate(recipe);
      } catch (error) {
        this.error(error);
      }
    });
    this.message.id = "procedural-message";
    this.message.setAttribute("role", "status");
    this.message.setAttribute("aria-live", "polite");
    this.dialog.append(this.message);
    this.button("Close", "procedural-close", () => {
      this.invalidate();
      this.dialog.close();
    });
    this.dialog.addEventListener("keydown", (event) => event.stopPropagation());
    document.body.append(this.dialog);
    const open = document.createElement("button");
    open.type = "button";
    open.id = "studio-procedural-open";
    open.className = "studio-button";
    open.dataset.i18n = "Procedural textures";
    open.textContent = t("Procedural textures");
    document.querySelector("#studio-files")?.append(open);
    open.addEventListener("click", (event) => {
      event.stopPropagation();
      this.invalidate();
      applyTranslations(this.dialog);
      const profile = activeProject?.profile || defaultProfile(),
        width = app.piskelController?.getWidth() || 16;
      this.size.value = String(
        profile.size || (PRESETS.includes(width as Recipe["size"]) ? width : 16)
      );
      this.coverage.disabled = this.material.value !== "leaves";
      if (profile.alpha === "opaque") {
        this.coverage.value = "100";
      }
      this.refreshProfile();
      this.refreshRecipes();
      this.tell("Generate a preview to start. Your drawing is unchanged.");
      this.dialog.showModal();
    });
    this.dialog.addEventListener("close", () => {
      this.invalidate();
      open.focus();
    });
    window.addEventListener(PROJECT_CHANGED, () => {
      this.invalidate();
      this.refreshProfile();
    });
    $.subscribe(Events.PISKEL_RESET, () => {
      this.invalidate();
      this.refreshRecipes();
      if (this.dialog.open && !this.applying) {
        this.tell(
          "The document changed. Generate a new preview before applying."
        );
      }
    });
    this.populate(defaultRecipe());
    this.updateActions();
  }
  private number(min: number, max: number, value: number): HTMLInputElement {
    const input = document.createElement("input");
    input.type = "number";
    input.min = String(min);
    input.max = String(max);
    input.step = "1";
    input.value = String(value);
    return input;
  }
  private option(
    select: HTMLSelectElement,
    value: string,
    label: string
  ): void {
    const option = new Option(t(label), value);
    option.dataset.i18n = label;
    select.add(option);
  }
  private field(
    parent: HTMLElement,
    label: string,
    input: HTMLElement,
    id: string
  ): void {
    const wrapper = document.createElement("label"),
      span = document.createElement("span");
    span.dataset.i18n = label;
    span.textContent = t(label);
    input.id = id;
    wrapper.append(span, input);
    parent.append(wrapper);
  }
  private button(
    label: string,
    id: string,
    action: () => void
  ): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.id = id;
    button.className = "studio-button";
    button.dataset.i18n = label;
    button.textContent = t(label);
    button.addEventListener("click", action);
    this.dialog.append(button);
    return button;
  }
  private populate(recipe: Recipe): void {
    this.material.value = recipe.material;
    this.size.value = String(recipe.size);
    this.seed.value = String(recipe.seed);
    this.intensity.value = String(recipe.intensity);
    this.distribution.value = String(recipe.distribution);
    this.featureSize.value = String(recipe.featureSize);
    this.geometry.value = recipe.geometry;
    this.coverage.value = String(recipe.coverage);
    this.coverage.disabled = recipe.material !== "leaves";
  }
  private readRecipe(): Recipe {
    const profile = activeProject?.profile || defaultProfile();
    if (profile.size !== null && profile.size !== Number(this.size.value)) {
      throw new GenerationError("profile");
    }
    return normalizeRecipe({
      ...defaultRecipe(this.material.value as Material),
      size: Number(this.size.value),
      seed: this.seed.valueAsNumber,
      intensity: this.intensity.valueAsNumber,
      distribution: this.distribution.valueAsNumber,
      featureSize: this.featureSize.valueAsNumber,
      geometry: this.geometry.value,
      coverage: this.coverage.valueAsNumber,
      palette: profile.palette,
      alpha: profile.alpha
    });
  }
  private invalidate(): void {
    this.request++;
    this.service.cancel();
    this.result = undefined;
    this.generating = false;
    this.canvas
      .getContext("2d")
      ?.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.swatches.replaceChildren();
    this.updateActions();
  }
  private updateActions(): void {
    if (this.apply) {
      this.apply.disabled = !this.result || this.generating || this.applying;
    }
    if (this.cancel) {
      this.cancel.disabled = !this.generating;
    }
    const generate = this.dialog.querySelector<HTMLButtonElement>(
      "#procedural-generate"
    );
    if (generate) {
      generate.dataset.i18n = this.generating
        ? "Generating preview…"
        : "Generate preview";
      generate.textContent = t(generate.dataset.i18n);
    }
    this.dialog.setAttribute(
      "aria-busy",
      String(this.generating || this.applying)
    );
  }
  private tell(message: string): void {
    this.message.textContent = t(message);
  }
  private error(error: unknown): void {
    const messages: Record<GenerationError["code"], string> = {
      unsupported:
        "This recipe uses an unsupported algorithm version. Its saved image is preserved.",
      cancelled: "Generation cancelled. Your drawing is unchanged.",
      stale: "The document changed. Generate a new preview before applying.",
      invalid:
        "Check the numeric values and select a saved recipe. Your drawing is unchanged.",
      bounds:
        "The texture must fit inside the document at the chosen position. Resize explicitly in Precision editor first.",
      profile:
        "The recipe conflicts with the project resolution, palette or transparency policy. Adjust the profile or generate a new preview.",
      worker:
        "Could not generate this preview. Your drawing is unchanged; try again.",
      limit:
        "The document has reached its pixel, layer or recipe limit. Save a revision before starting another document."
    };
    this.tell(
      messages[error instanceof GenerationError ? error.code : "worker"]
    );
  }
  private async generate(saved?: Recipe): Promise<void> {
    if (this.applying) {
      return;
    }
    this.invalidate();
    const request = this.request,
      controller = app.piskelController;
    if (!controller) {
      return;
    }
    try {
      const recipe = saved || this.readRecipe(),
        token = documentToken(controller);
      this.generating = true;
      this.updateActions();
      this.tell("Generating preview…");
      const result = await this.service.generate(recipe);
      if (request !== this.request || !this.dialog.open) {
        return;
      }
      if (token !== documentToken(controller)) {
        throw new GenerationError("stale");
      }
      this.result = result;
      this.token = token;
      this.canvas.width = result.recipe.size;
      this.canvas.height = result.recipe.size;
      this.canvas
        .getContext("2d")
        ?.putImageData(
          new ImageData(
            new Uint8ClampedArray(result.rgba),
            result.recipe.size,
            result.recipe.size
          ),
          0,
          0
        );
      this.swatches.replaceChildren();
      for (const color of result.recipe.palette) {
        const swatch = document.createElement("span");
        swatch.style.backgroundColor = color;
        swatch.title = color;
        swatch.setAttribute("aria-label", color);
        this.swatches.append(swatch);
      }
      this.tell("Preview ready. Your drawing is unchanged until you apply it.");
    } catch (error) {
      if (request === this.request) {
        this.error(error);
      }
    } finally {
      if (request === this.request) {
        this.generating = false;
        this.updateActions();
      }
    }
  }
  private async applyResult(): Promise<void> {
    const result = this.result,
      controller = app.piskelController,
      request = this.request;
    if (!result || !controller || this.applying) {
      return;
    }
    this.applying = true;
    this.updateActions();
    const controls = Array.from(
      this.dialog.querySelectorAll<
        HTMLInputElement | HTMLSelectElement | HTMLButtonElement
      >("input,select,button")
    ).map((element) => ({ element, disabled: element.disabled }));
    controls.forEach(({ element }) => {
      if (element.id !== "procedural-close") {
        element.disabled = true;
      }
    });
    try {
      await applyGeneration(
        controller,
        result,
        {
          mode: this.mode.value as "new-layer" | "replace",
          x: this.x.valueAsNumber,
          y: this.y.valueAsNumber,
          frame: controller.getCurrentFrameIndex(),
          layer: controller.getCurrentLayerIndex()
        },
        this.token,
        () =>
          this.dialog.open && request === this.request && result === this.result
      );
      this.dialog.close();
    } catch (error) {
      this.error(error);
    } finally {
      controls.forEach(({ element, disabled }) => {
        element.disabled = disabled;
      });
      this.applying = false;
      this.updateActions();
    }
  }
  private refreshProfile(): void {
    const profile = activeProject?.profile || defaultProfile();
    this.profile.textContent = `${activeProject?.name || t("Free document")} · ${t(profile.alpha === "rgba" ? "Full RGBA" : profile.alpha === "binary" ? "Transparent or opaque" : "Opaque only")}`;
  }
  private refreshRecipes(): void {
    const recipes = app.piskelController?.getPiskel().proceduralRecipes || [];
    this.saved.replaceChildren(new Option(t("Choose a saved recipe"), ""));
    recipes.forEach((record, index) => {
      const recipe = record.recipe;
      const label =
        (typeof recipe.material === "string" &&
          MATERIAL_LABELS[recipe.material as Material]) ||
        "Unknown material";
      this.saved.add(
        new Option(
          `${index + 1} · ${t(label)} · ${t("Seed")} ${typeof recipe.seed === "number" || typeof recipe.seed === "string" ? String(recipe.seed) : "?"}`,
          record.id
        )
      );
    });
  }
}
