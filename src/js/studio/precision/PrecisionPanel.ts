import { app } from "@/app";
import { Events } from "@/Events";
import { UserSettings } from "@/utils/UserSettings";
import { ResizeUtils } from "@/utils/ResizeUtils";
import { t, applyTranslations } from "@/studio/I18n";
import { LibraryRepository } from "@/studio/library/Repository";
import {
  activeProject,
  activateProject,
  PROJECT_CHANGED
} from "./ProjectContext";
import { PRESETS, defaultProfile, parseProfile } from "./Profile";
import { mirrorAxes } from "./MirrorAxes";
import { validateDocument } from "./Validator";

export class PrecisionPanel {
  private dialog = document.createElement("dialog");
  private projects = document.createElement("select");
  private size = document.createElement("select");
  private alpha = document.createElement("select");
  private palette = document.createElement("textarea");
  private result = document.createElement("ol");
  private message = document.createElement("p");
  private repository = new LibraryRepository();
  private busy = false;
  constructor() {
    this.dialog.id = "studio-precision";
    this.dialog.className = "studio-precision";
    this.dialog.setAttribute("aria-labelledby", "precision-title");
    const heading = document.createElement("h2");
    heading.id = "precision-title";
    heading.dataset.i18n = "Precision editor";
    heading.textContent = t("Precision editor");
    this.dialog.append(heading);
    this.field("Project", this.projects, "precision-project");
    this.projects.addEventListener(
      "change",
      () =>
        void this.run(async () => {
          const projects = await this.repository.projects();
          activateProject(projects.find((p) => p.id === this.projects.value));
          this.loadProfile();
        })
    );
    this.option(this.size, "", "Any dimensions");
    for (const size of PRESETS) {
      this.option(this.size, String(size), `${size} × ${size}`);
    }
    this.field("Required resolution", this.size, "precision-size");
    for (const [value, label] of [
      ["rgba", "Full RGBA"],
      ["binary", "Transparent or opaque"],
      ["opaque", "Opaque only"]
    ]) {
      this.option(this.alpha, value, label);
    }
    this.field("Transparency policy", this.alpha, "precision-alpha");
    this.palette.rows = 3;
    this.palette.maxLength = 4000;
    this.field(
      "Project palette (hex RGBA, comma separated; empty allows all colors)",
      this.palette,
      "precision-palette"
    );
    this.action("Save project profile", "precision-save-profile", async () => {
      if (!activeProject) {
        throw new Error("Choose a project in the library first.");
      }
      const profile = parseProfile({
        size: this.size.value ? Number(this.size.value) : null,
        alpha: this.alpha.value,
        palette: this.palette.value.trim()
          ? this.palette.value.trim().split(/[\s,;]+/)
          : []
      });
      const updated = await this.repository.updateProfile(
        activeProject.id,
        activeProject.profileVersion || 0,
        profile
      );
      activateProject(updated);
      this.message.textContent = t(
        "Project profile saved. Pixels were not changed."
      );
    });
    this.action("Validate current document", "precision-validate", () => {
      const piskel = app.piskelController?.getPiskel();
      if (!piskel) {
        return;
      }
      const result = validateDocument(
        piskel,
        activeProject?.profile || defaultProfile()
      );
      this.result.replaceChildren();
      for (const issue of result.issues) {
        const row = document.createElement("li");
        row.dataset.rule = issue.rule;
        for (const [key, value] of Object.entries(issue.location)) {
          row.dataset[key] = String(value);
        }
        const labels = {
          dimensions: "Incorrect dimensions",
          palette: "Color outside the project palette",
          alpha: "Transparency outside the project policy"
        };
        const loc = issue.location;
        const location =
          loc.layer === undefined
            ? ""
            : t("Layer {layer}, frame {frame}, pixel ({x}, {y})", {
                layer: loc.layer + 1,
                frame: (loc.frame || 0) + 1,
                x: loc.x || 0,
                y: loc.y || 0
              });
        row.textContent = [
          t(labels[issue.rule]),
          issue.actual,
          location,
          t(issue.suggestion)
        ]
          .filter(Boolean)
          .join(" · ");
        this.result.append(row);
      }
      if (result.truncated) {
        const row = document.createElement("li");
        row.textContent = t(
          "Showing the first 1,000 issues. The total includes all issues."
        );
        this.result.append(row);
      }
      this.message.textContent = result.valid
        ? t("No rule violations.")
        : t("Rule violations: {count}", { count: result.total });
    });
    this.action(
      "Resize to profile (nearest neighbor)",
      "precision-resize",
      () => {
        const controller = app.piskelController,
          size = activeProject?.profile?.size;
        if (!controller || !size) {
          throw new Error("Save a required resolution first.");
        }
        if (controller.getWidth() === size && controller.getHeight() === size) {
          return;
        }
        const resized = ResizeUtils.resizePiskel(controller.getPiskel(), {
          width: size,
          height: size,
          origin: "TOPLEFT",
          resizeContent: true
        });
        controller.setPiskel(resized, { preserveState: true });
        this.message.textContent = t(
          "Resized using nearest neighbor. Undo is available."
        );
      }
    );
    const mirror = document.createElement("select");
    for (const [value, label] of [
      ["modifiers", "Keyboard modifiers"],
      ["x", "Left / right"],
      ["y", "Top / bottom"],
      ["both", "Both axes"]
    ]) {
      this.option(mirror, value, label);
    }
    this.field("Mirror pen axes", mirror, "precision-mirror");
    mirror.addEventListener("change", () => {
      mirrorAxes.mode = mirror.value as typeof mirrorAxes.mode;
    });
    this.action("Use mirror pen", "precision-use-mirror", () => {
      $.publish(Events.SELECT_TOOL, ["tool-vertical-mirror-pen"]);
      this.dialog.close();
    });
    const grid = document.createElement("input");
    grid.type = "checkbox";
    this.field("Pixel grid", grid, "precision-grid");
    grid.addEventListener("change", () => {
      UserSettings.set(UserSettings.GRID_ENABLED, grid.checked);
      if (grid.checked) {
        UserSettings.set(UserSettings.GRID_WIDTH, 1);
        UserSettings.set(UserSettings.GRID_SPACING, 1);
      }
    });
    const tile = document.createElement("input");
    tile.type = "checkbox";
    this.field("3 × 3 repetition preview", tile, "precision-tile");
    tile.addEventListener("change", () =>
      UserSettings.set(UserSettings.SEAMLESS_MODE, tile.checked)
    );
    this.message.setAttribute("role", "status");
    this.message.id = "precision-message";
    this.result.id = "precision-result";
    this.result.tabIndex = 0;
    this.result.setAttribute("aria-label", t("Validation details"));
    this.dialog.append(this.message, this.result);
    this.action("Close", "precision-close", () => this.dialog.close());
    this.dialog.addEventListener("keydown", (event) => event.stopPropagation());
    document.body.append(this.dialog);
    const button = document.createElement("button");
    button.id = "studio-precision-open";
    button.className = "studio-button";
    button.dataset.i18n = "Precision editor";
    button.textContent = t("Precision editor");
    document.querySelector("#studio-files")?.append(button);
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      applyTranslations(this.dialog);
      this.dialog.showModal();
      grid.checked = UserSettings.get(UserSettings.GRID_ENABLED);
      tile.checked = UserSettings.get(UserSettings.SEAMLESS_MODE);
      void this.run(() => this.refresh());
    });
    this.dialog.addEventListener("close", () => button.focus());
    window.addEventListener(PROJECT_CHANGED, () => {
      this.loadProfile();
      this.result.textContent = "";
    });
  }
  private field(label: string, input: HTMLElement, id: string): void {
    const wrapper = document.createElement("label"),
      span = document.createElement("span");
    span.dataset.i18n = label;
    span.textContent = t(label);
    input.id = id;
    wrapper.append(span, input);
    this.dialog.append(wrapper);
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
  private action(label: string, id: string, action: () => unknown): void {
    const button = document.createElement("button");
    button.type = "button";
    button.id = id;
    button.className = "studio-button";
    button.dataset.i18n = label;
    button.textContent = t(label);
    button.addEventListener(
      "click",
      () =>
        void this.run(async () => {
          await action();
        })
    );
    this.dialog.append(button);
  }
  private async run(action: () => Promise<unknown>): Promise<void> {
    if (this.busy) {
      return;
    }
    this.busy = true;
    const controls = Array.from(
      this.dialog.querySelectorAll<
        | HTMLInputElement
        | HTMLSelectElement
        | HTMLTextAreaElement
        | HTMLButtonElement
      >("input, select, textarea, button")
    );
    controls.forEach((control) => {
      if (control.id !== "precision-close") {
        control.disabled = true;
      }
    });
    this.dialog.setAttribute("aria-busy", "true");
    try {
      await action();
    } catch (error) {
      this.message.textContent = t(
        error instanceof Error && "code" in error && error.code === "conflict"
          ? "This project changed in another tab. Reopen the precision editor before saving."
          : "Could not apply this action. Check the profile and local storage; pixels were not changed."
      );
    } finally {
      controls.forEach((control) => {
        control.disabled = false;
      });
      this.busy = false;
      this.dialog.removeAttribute("aria-busy");
    }
  }
  private async refresh(): Promise<void> {
    const projects = await this.repository.projects();
    this.projects.replaceChildren(
      new Option(t("Choose a project in the library first."), "")
    );
    for (const project of projects) {
      this.projects.add(new Option(project.name, project.id));
    }
    activateProject(projects.find((p) => p.id === activeProject?.id));
    this.loadProfile();
  }
  private loadProfile(): void {
    const profile = activeProject?.profile || defaultProfile();
    this.projects.value = activeProject?.id || "";
    this.size.value = profile.size === null ? "" : String(profile.size);
    this.alpha.value = profile.alpha;
    this.palette.value = profile.palette.join(", ");
    this.result.textContent = "";
  }
}
