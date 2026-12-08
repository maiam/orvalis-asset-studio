import { activateProject } from "@/studio/precision/ProjectContext";
import { app } from "@/app";
import { Events } from "@/Events";
import { t, applyTranslations, getLocale, localizeText } from "@/studio/I18n";
import { captureDocument, importDocument, openDocument } from "./EditorBridge";
import { backupFiles, publicationFiles } from "@/studio/storage/LocalPreview";
import {
  gameTextureFilename,
  type GameTextureTarget,
  gameTexturePackage
} from "@/studio/storage/GameTexturePackage";
import { PreviewPanel } from "@/studio/storage/PreviewPanel";
import { LibraryRepository } from "./Repository";
import { mountOriginalSpriteCatalog } from "./OriginalSpriteCatalog";
import { tinyTownSource } from "./TinyTownSource";
import { tinyTownTiles } from "./TinyTownTiles";

type CatalogTile = (typeof tinyTownTiles)[number];
const tileName = (tile: CatalogTile) =>
  getLocale() === "en" ? tile.name : tile.namePt;

import {
  type Asset,
  LibraryError,
  type Project,
  type ProjectKind,
  type Revision,
  type Status
} from "./Schema";

export class LibraryPanel {
  readonly repository: LibraryRepository = new LibraryRepository();
  private dialog = document.createElement("dialog");
  private projectId = "";
  private selected: Asset | undefined;
  private revisions: Revision[] = [];
  private opened: Asset | undefined;
  private busy = false;
  private preview =
    new URLSearchParams(location.search).get("storage") === "demo"
      ? new PreviewPanel()
      : undefined;
  private gameExportPilot =
    new URLSearchParams(location.search).get("gameExport") === "demo";
  private copyingTile = false;
  private refreshNumber = 0;
  private status = document.createElement("p");
  private projectSelect = document.createElement("select");
  private list = document.createElement("div");
  private details = document.createElement("div");
  private query = document.createElement("input");
  private filter = document.createElement("input");
  private category = document.createElement("input");
  private name = document.createElement("input");
  private projectName = document.createElement("input");
  private kind = document.createElement("select");
  private file = document.createElement("input");
  private backupFile = document.createElement("input");
  private asCopy = document.createElement("input");
  constructor() {
    this.dialog.id = "studio-library";
    this.dialog.className = "studio-library";
    this.dialog.setAttribute("aria-labelledby", "library-title");
    const heading = document.createElement("h2");
    heading.id = "library-title";
    heading.dataset.i18n = "Asset library";
    heading.textContent = t("Asset library");
    this.dialog.append(heading);
    const note = document.createElement("p");
    note.dataset.i18n =
      "Stored only in this browser. Export a project backup to keep a portable copy.";
    note.textContent = t(note.dataset.i18n);
    this.dialog.append(note);
    this.status.setAttribute("role", "status");
    this.status.setAttribute("aria-live", "polite");
    this.status.id = "library-message";
    this.field(this.projectName, "Project name", "library-project-name");
    for (const [value, label] of [
      ["orvalis", "Orvalis"],
      ["mundoblocos", "MundoBlocos"],
      ["free", "Free project"]
    ]) {
      const option = new Option(t(label), value);
      option.dataset.i18n = label;
      this.kind.add(option);
    }
    this.field(this.kind, "Project type", "library-project-kind");
    this.button(
      "Create project",
      () => this.createProject(),
      this.dialog,
      "library-create-project"
    );
    this.field(this.projectSelect, "Project", "library-project");
    this.projectSelect.addEventListener("change", () => {
      this.projectId = this.projectSelect.value;
      this.selected = undefined;
      this.revisions = [];
      void this.run(() => this.refresh());
    });
    this.field(this.name, "Asset name", "library-name");
    this.field(this.category, "Category", "library-category");
    this.button(
      "Save current as new asset",
      () => this.save(true),
      this.dialog,
      "library-save-new"
    );
    this.button(
      "Save opened asset revision",
      () => this.save(false),
      this.dialog,
      "library-save"
    );
    this.file.type = "file";
    this.file.accept = ".png,.piskel";
    this.field(this.file, "Import PNG or .piskel", "library-import");
    this.file.addEventListener("change", () => {
      const f = this.file.files?.[0];
      if (f) {
        void this.run(() => this.import(f));
      }
      this.file.value = "";
    });
    if (new URLSearchParams(location.search).get("assets") === "demo") {
      this.addTinyTown();
    }
    this.field(this.query, "Search assets", "library-search");
    this.field(this.filter, "Filter category", "library-filter");
    this.query.addEventListener(
      "input",
      () =>
        void this.refreshAssets().catch(() =>
          this.message("Project or asset not found.")
        )
    );
    this.filter.addEventListener(
      "input",
      () =>
        void this.refreshAssets().catch(() =>
          this.message("Project or asset not found.")
        )
    );
    this.list.className = "library-assets";
    this.list.id = "library-assets";
    this.details.id = "library-details";
    this.dialog.append(this.list, this.details);
    this.button(
      "Export project backup",
      () => this.export(),
      this.dialog,
      "library-export"
    );
    if (this.preview) {
      this.button(
        "Preview project backup",
        async () => {
          const id = this.requireProject();
          const backup = await this.repository.exportProject(id);
          return this.preview?.show(
            t("Backup: {project} (includes drafts)", {
              project: backup.project.name
            }),
            async () => backupFiles(backup)
          );
        },
        this.dialog,
        "library-preview-backup"
      );
      this.dialog.append(this.preview.root);
      this.dialog.addEventListener("close", () => this.preview?.clear());
    }
    this.asCopy.type = "checkbox";
    this.field(this.asCopy, "Restore as separate project", "library-copy");
    this.backupFile.type = "file";
    this.backupFile.accept = ".json,.orvalis";
    this.field(this.backupFile, "Restore project backup", "library-restore");
    this.backupFile.addEventListener("change", () => {
      const f = this.backupFile.files?.[0];
      if (f) {
        void this.run(() => this.restore(f));
      }
      this.backupFile.value = "";
    });
    this.button(
      "Close",
      async () => this.dialog.close(),
      this.dialog,
      "library-close"
    );
    this.dialog.append(this.status);
    document.body.append(this.dialog);
    const grid = document.createElement("div");
    grid.className = "library-grid";
    const group = (title: string, ids: string[], className: string) => {
      const section = document.createElement("fieldset");
      section.className = className;
      const legend = document.createElement("legend");
      legend.dataset.i18n = title;
      legend.textContent = t(title);
      section.append(legend);
      ids.forEach((id) => {
        const node = this.dialog.querySelector<HTMLElement>("#" + id);
        if (node) {
          section.append(node.closest("label") || node);
        }
      });
      grid.append(section);
    };
    group(
      "Projects",
      [
        "library-project-name",
        "library-project-kind",
        "library-create-project",
        "library-project"
      ],
      "library-projects"
    );
    group(
      "Add or save assets",
      [
        "library-name",
        "library-category",
        "library-save-new",
        "library-save",
        "library-import",
        "library-tiny-town"
      ],
      "library-add"
    );
    group(
      "Find assets",
      ["library-search", "library-filter", "library-assets"],
      "library-find"
    );
    group("Saved revisions", ["library-details"], "library-revisions");
    group(
      "Portable project backup",
      [
        "library-export",
        "library-copy",
        "library-restore",
        "library-preview-backup",
        "library-storage-preview"
      ],
      "library-backup"
    );
    this.dialog.insertBefore(grid, this.dialog.querySelector("#library-close"));
    const saveButton =
      this.dialog.querySelector<HTMLButtonElement>("#library-save");
    if (saveButton) {
      saveButton.disabled = true;
    }
    // Native modal focus containment; prevent editor shortcuts behind it.
    this.dialog.addEventListener("keydown", (event) => event.stopPropagation());
    this.dialog.addEventListener("cancel", (event) => {
      if (this.copyingTile) {
        event.preventDefault();
      }
    });
    const button = document.createElement("button");
    button.type = "button";
    button.className = "studio-button";
    button.id = "studio-library-open";
    button.dataset.i18n = "Asset library";
    button.textContent = t("Asset library");
    document.querySelector("#studio-files")?.append(button);
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      applyTranslations(this.dialog);
      this.dialog.showModal();
      void this.run(() => this.refresh());
    });
    this.dialog.addEventListener("close", () => button.focus());
    mountOriginalSpriteCatalog((name, category) => {
      this.opened = undefined;
      this.name.value = name;
      this.category.value = category;
    });
    // The asset belongs to this editing session. Undo/redo and resize rebuild
    // Piskel objects; those resets must not detach the active asset.
  }
  private sourceLink(label: string): HTMLAnchorElement {
    const link = document.createElement("a");
    link.textContent = label;
    link.href = tinyTownSource.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  }
  private addTinyTown(): void {
    const pack = document.createElement("details");
    pack.id = "library-tiny-town";
    const summary = document.createElement("summary");
    localizeText(summary, "Tiny Town collection (demo)");
    const credit = document.createElement("p");
    credit.append(this.sourceLink("Kenney · Tiny Town 1.1 · CC0-1.0"));
    const select = document.createElement("select");
    const label = document.createElement("label");
    const categoryLabel = document.createElement("span");
    localizeText(categoryLabel, "Collection category");
    label.append(categoryLabel, select);
    select.id = "tiny-town-category";
    for (const category of [
      "All categories",
      ...new Set(tinyTownTiles.map((tile) => tile.category))
    ]) {
      const option = new Option(t(category), category);
      option.dataset.i18n = category;
      select.add(option);
    }
    const grid = document.createElement("div");
    grid.className = "tiny-town-grid";
    let selected: CatalogTile | undefined;
    const copy = this.button(
      "Open as copy",
      async () => {
        if (selected) {
          await this.copyTinyTown(selected);
        }
      },
      pack,
      "tiny-town-copy"
    );
    const render = () => {
      selected = undefined;
      copy.disabled = true;
      grid.replaceChildren();
      for (const tile of tinyTownTiles) {
        if (
          select.value !== "All categories" &&
          tile.category !== select.value
        ) {
          continue;
        }
        const button = document.createElement("button");
        button.type = "button";
        button.className = "studio-button tiny-town-tile";
        button.dataset.tile = tile.tile;
        button.setAttribute("aria-pressed", "false");
        const img = document.createElement("img");
        img.src = tile.png;
        img.alt = "";
        img.width = 32;
        img.height = 32;
        const name = document.createElement("span");
        name.textContent = tileName(tile);
        button.append(img, name);
        button.addEventListener("click", () => {
          grid
            .querySelector('[aria-pressed="true"]')
            ?.setAttribute("aria-pressed", "false");
          button.setAttribute("aria-pressed", "true");
          selected = tile;
          copy.disabled = false;
        });
        grid.append(button);
      }
    };
    select.addEventListener("change", render);
    pack.addEventListener("toggle", () => {
      if (pack.open) {
        render();
      } else {
        grid.replaceChildren();
        selected = undefined;
        copy.disabled = true;
      }
    });
    pack.prepend(summary, credit, label, grid);
    copy.disabled = true;
    this.dialog.append(pack);
  }
  private async copyTinyTown(tile: CatalogTile): Promise<void> {
    if (!this.projectId) {
      this.message("Create or select a project to save a collection copy.");
      return;
    }
    if (
      app.savedStatusService?.isDirty() &&
      !window.confirm(t("Discard unsaved changes and open this asset?"))
    ) {
      return;
    }
    this.copyingTile = true;
    try {
      const name = tileName(tile);
      const bytes = Uint8Array.from(atob(tile.png.split(",")[1]), (char) =>
        char.charCodeAt(0)
      );
      const sprite = await importDocument(
        new File([bytes], name + ".png", { type: "image/png" })
      );
      const snapshot = await captureDocument(sprite);
      const copy = await this.repository.createAsset(
        this.requireProject(),
        name,
        t(tile.category),
        snapshot,
        { ...tinyTownSource, tile: tile.tile }
      );
      const loaded = await this.repository.load(copy.id);
      this.selected = loaded.asset;
      this.revisions = loaded.revisions;
      await this.open(loaded.revisions[0], false);
      await this.refreshAssets();
      this.message("Collection copy saved.");
    } finally {
      this.copyingTile = false;
    }
  }
  private field(
    input: HTMLInputElement | HTMLSelectElement,
    label: string,
    id: string
  ): void {
    const wrapper = document.createElement("label"),
      span = document.createElement("span");
    span.dataset.i18n = label;
    span.textContent = t(label);
    input.id = id;
    if (input instanceof HTMLInputElement && input.type === "text") {
      input.maxLength = 120;
    }
    wrapper.append(span, input);
    this.dialog.append(wrapper);
  }
  private button(
    label: string,
    action: () => Promise<unknown>,
    parent: HTMLElement = this.details,
    id?: string
  ): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "studio-button";
    if (id) {
      button.id = id;
    }
    button.dataset.i18n = label;
    button.textContent = t(label);
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      void this.run(action);
    });
    parent.append(button);
    return button;
  }
  private async run(action: () => Promise<unknown>): Promise<void> {
    if (this.busy) {
      return;
    }
    this.busy = true;
    const controls = Array.from(
      this.dialog.querySelectorAll<
        HTMLInputElement | HTMLSelectElement | HTMLButtonElement
      >("input, select, button")
    ).map((element) => ({ element, disabled: element.disabled }));
    controls.forEach(({ element }) => {
      if (element.id !== "library-close") {
        element.disabled = true;
      }
    });
    this.dialog.setAttribute("aria-busy", "true");
    try {
      await action();
    } catch (error) {
      const messages: Record<string, string> = {
        conflict:
          "This asset changed in another tab. Reopen it before saving, or save as a new asset.",
        collision:
          "This project already exists. Restore it as a separate project to keep both.",
        future:
          "This backup was created by a newer version. No data was changed.",
        missing: "Project or asset not found.",
        invalid: "Invalid or damaged file. No data was changed.",
        storage:
          "Local storage failed or is blocked. The last saved revision is preserved. Export a backup when storage is available."
      };
      this.message(
        messages[error instanceof LibraryError ? error.code : "invalid"]
      );
    } finally {
      controls.forEach(({ element, disabled }) => {
        if (element.isConnected) {
          element.disabled = disabled;
        }
      });
      const saveButton =
        this.dialog.querySelector<HTMLButtonElement>("#library-save");
      if (saveButton) {
        saveButton.disabled =
          !this.opened || this.opened.projectId !== this.projectId;
      }
      this.busy = false;
      this.dialog.removeAttribute("aria-busy");
    }
  }
  private message(text: string): void {
    this.status.dataset.i18n = text;
    this.status.textContent = t(text);
  }
  private async refresh(): Promise<void> {
    const projects = await this.repository.projects();
    this.projectSelect.replaceChildren();
    for (const p of projects) {
      this.projectSelect.add(new Option(p.name, p.id));
    }
    if (!projects.some((p) => p.id === this.projectId)) {
      this.projectId = projects[0]?.id || "";
    }
    this.projectSelect.value = this.projectId;
    activateProject(projects.find((p) => p.id === this.projectId));
    await this.refreshAssets();
  }
  private async refreshAssets(): Promise<void> {
    const number = ++this.refreshNumber,
      assets = await this.repository.assets(
        this.projectId,
        this.query.value,
        this.filter.value
      );
    if (number !== this.refreshNumber) {
      return;
    }
    this.list.replaceChildren();
    if (!assets.length) {
      const p = document.createElement("p");
      p.dataset.i18n = "No assets in this selection.";
      p.textContent = t(p.dataset.i18n);
      this.list.append(p);
    }
    for (const asset of assets) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "library-asset";
      button.dataset.assetId = asset.id;
      button.textContent = asset.name + " · " + asset.category;
      button.addEventListener(
        "click",
        () =>
          void this.run(async () => {
            const loaded = await this.repository.load(asset.id);
            this.selected = loaded.asset;
            this.revisions = loaded.revisions;
            this.renderDetails();
          })
      );
      this.list.append(button);
    }
    this.renderDetails();
  }
  private renderDetails(): void {
    this.preview?.clear();
    this.details.replaceChildren();
    const a = this.selected;
    if (!a) {
      return;
    }
    const head = this.revisions.find((r) => r.id === a.headRevisionId);
    if (!head) {
      return;
    }
    const img = document.createElement("img");
    img.src = head.thumbnail;
    img.alt = a.name;
    img.width = 96;
    img.height = 96;
    const info = document.createElement("p");
    info.textContent = `${a.name} · ${head.width}×${head.height} · ${head.frames} ${t("Frames")} · ${head.layers} ${t("Layers")} · ${t(head.status)} · v${head.number}`;
    this.details.append(img, info);
    if (a.source) {
      const credit = document.createElement("p");
      credit.id = "library-asset-source";
      const { author, pack, release, license, tile } = a.source;
      credit.append(
        this.sourceLink(`${author} · ${pack} ${release} · ${license} · ${tile}`)
      );
      this.details.append(credit);
    }
    this.button(
      "Open asset",
      () => this.open(head),
      this.details,
      "library-open-asset"
    );
    this.button(
      "Rename asset",
      async () => {
        const name = window.prompt(t("Asset name"), a.name);
        if (name !== null) {
          this.selected = await this.repository.rename(a.id, a.version, name);
          if (this.opened?.id === a.id) {
            this.opened = this.selected;
          }
          await this.refreshAssets();
        }
      },
      this.details,
      "library-rename"
    );
    this.button(
      "Duplicate asset",
      async () => {
        const copy = await this.repository.duplicate(
          a.id,
          a.version,
          a.name + " (" + t("Copy") + ")"
        );
        const loaded = await this.repository.load(copy.id);
        this.selected = loaded.asset;
        this.revisions = loaded.revisions;
        await this.refreshAssets();
      },
      this.details,
      "library-duplicate"
    );
    for (const state of ["draft", "review", "approved"] as Status[]) {
      const b = this.button(
        {
          draft: "Mark as draft",
          review: "Request review",
          approved: "Approve saved revision"
        }[state],
        async () => {
          this.selected = await this.repository.status(a.id, a.version, state);
          this.revisions = (await this.repository.load(a.id)).revisions;
          if (this.opened?.id === a.id) {
            this.opened = this.selected;
          }
          this.renderDetails();
        }
      );
      b.id = "library-status-" + state;
      b.disabled = head.status === "approved" || head.status === state;
    }
    const history = document.createElement("ol");
    history.id = "library-history";
    for (const r of [...this.revisions].reverse()) {
      const row = document.createElement("li");
      const text = document.createElement("span");
      text.textContent = `v${r.number} · ${t(r.status)} · ${new Date(r.createdAt).toLocaleString()}`;
      row.append(text);
      this.button("Open revision", () => this.open(r), row);
      if (this.preview && r.status === "approved") {
        this.button(
          "Preview revision publication",
          async () =>
            this.preview?.show(
              t("Publication: {asset} v{revision}", {
                asset: a.name,
                revision: r.number
              }),
              async () => {
                const loaded = await this.repository.load(a.id);
                const revision = loaded.revisions.find(({ id }) => id === r.id);
                if (!revision) {
                  throw new LibraryError("missing");
                }
                return publicationFiles(
                  this.requireProject(),
                  loaded.asset,
                  revision
                );
              },
              { projectId: a.projectId, assetId: a.id, revisionId: r.id }
            ),
          row
        );
      }
      if (this.gameExportPilot && r.status === "approved") {
        this.button(
          "Export stone top for Orvalis (pilot)",
          () => this.exportGameTexture(a.id, r.id, "orvalis/pedra-topo"),
          row
        );
        this.button(
          "Export sand for Orvalis (pilot)",
          () => this.exportGameTexture(a.id, r.id, "orvalis/areia"),
          row
        );
      }
      history.append(row);
    }
    this.details.append(history);
  }
  private async exportGameTexture(
    assetId: string,
    revisionId: string,
    target: GameTextureTarget
  ): Promise<void> {
    const projectId = this.requireProject();
    try {
      const [{ asset, revisions }, projects] = await Promise.all([
        this.repository.load(assetId),
        this.repository.projects()
      ]);
      const revision = revisions.find(({ id }) => id === revisionId);
      const project = projects.find(({ id }) => id === projectId);
      if (!revision || !project) {
        throw new LibraryError("missing");
      }
      const blob = await gameTexturePackage(project, asset, revision, target);
      if (
        !this.dialog.open ||
        this.projectId !== projectId ||
        this.selected?.id !== assetId
      ) {
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = gameTextureFilename(target);
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.message("Texture package downloaded. Nothing was published.");
    } catch (error) {
      if (error instanceof LibraryError) {
        throw error;
      }
      this.message(
        "Use an approved, single-frame, opaque 32 × 32 texture matching the project palette."
      );
    }
  }
  private requireProject(): string {
    if (!this.projectId) {
      throw new LibraryError("missing");
    }
    return this.projectId;
  }
  private async createProject(): Promise<void> {
    const p = await this.repository.createProject(
      this.projectName.value,
      this.kind.value as ProjectKind
    );
    this.projectId = p.id;
    this.selected = undefined;
    this.projectName.value = "";
    await this.refresh();
    this.message("Project created.");
  }
  private async save(asNew: boolean): Promise<void> {
    const controller = app.piskelController;
    if (!controller) {
      throw new LibraryError("missing");
    }
    const document = controller.getPiskel(),
      snapshot = await captureDocument(document);
    let saved: Asset;
    if (asNew) {
      saved = await this.repository.createAsset(
        this.requireProject(),
        this.name.value || document.getDescriptor().name,
        this.category.value,
        snapshot
      );
    } else {
      if (!this.opened || this.opened.projectId !== this.projectId) {
        throw new LibraryError("missing");
      }
      saved = await this.repository.save(
        this.opened.id,
        this.opened.version,
        this.category.value,
        snapshot,
        this.name.value || this.opened.name
      );
    }
    const loaded = await this.repository.load(saved.id);
    this.opened = saved;
    this.selected = saved;
    this.projectId = saved.projectId;
    this.revisions = loaded.revisions;
    this.name.value = saved.name;
    this.category.value = saved.category;
    await this.refresh();
    this.message("Revision saved.");
    // The captured document is durable; do not mark a newer edit during async persistence saved.
    if (
      controller.getPiskel() === document &&
      (await captureDocument(document)).digest === snapshot.digest
    ) {
      $.publish(Events.PISKEL_SAVED);
    }
  }
  private async import(file: File): Promise<void> {
    const piskel = await importDocument(file),
      snapshot = await captureDocument(piskel);
    const a = await this.repository.createAsset(
      this.requireProject(),
      this.name.value || piskel.getDescriptor().name,
      this.category.value,
      snapshot
    );
    const loaded = await this.repository.load(a.id);
    this.selected = a;
    this.revisions = loaded.revisions;
    await this.refreshAssets();
    this.message("Asset imported.");
  }
  private async open(revision: Revision, confirmDiscard = true): Promise<void> {
    if (
      confirmDiscard &&
      app.savedStatusService?.isDirty() &&
      !window.confirm(t("Discard unsaved changes and open this asset?"))
    ) {
      return;
    }
    if (!this.selected) {
      return;
    }
    const asset = this.selected;
    await openDocument(revision, asset.name);
    activateProject(
      (await this.repository.projects()).find((p) => p.id === asset.projectId)
    );
    this.opened = asset;
    this.name.value = asset.name;
    this.category.value = asset.category;
    // Opening an old revision keeps the current asset token; saving creates a new head, never rewrites history.
    $.publish(Events.PISKEL_SAVED);
    this.dialog.close();
  }
  private async export(): Promise<void> {
    const backup = await this.repository.exportProject(this.requireProject());
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(backup)], { type: "application/json" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download =
      backup.project.name.replace(/[^a-zA-Z0-9_-]/g, "_") + ".orvalis.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.message("Project backup exported.");
  }
  private async restore(file: File): Promise<void> {
    if (file.size > 150_000_000) {
      throw new LibraryError("invalid");
    }
    const p: Project = await this.repository.importProject(
      JSON.parse(await file.text()),
      this.asCopy.checked
    );
    this.projectId = p.id;
    this.selected = undefined;
    await this.refresh();
    this.message("Project restored.");
  }
}
