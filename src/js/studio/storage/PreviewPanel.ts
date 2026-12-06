import { localizeText, t } from "@/studio/I18n";
import { type Candidate, previewFiles } from "./LocalPreview";

export class PreviewPanel {
  readonly root: HTMLDivElement = document.createElement("div");
  private result = document.createElement("div");
  private scenario = document.createElement("select");
  private request = 0;

  constructor() {
    this.root.id = "library-storage-preview";
    const label = document.createElement("label");
    const title = document.createElement("span");
    localizeText(title, "Simulated destination");
    for (const [value, key] of [
      ["empty", "Empty destination"],
      ["same", "Identical files"],
      ["different", "One different file"]
    ]) {
      const option = new Option(t(key), value);
      option.dataset.i18n = key;
      this.scenario.append(option);
    }
    this.scenario.addEventListener("change", () => this.clear());
    label.append(title, this.scenario);
    const note = document.createElement("p");
    localizeText(note, "Local preview only. Nothing is sent or saved.");
    this.result.setAttribute("aria-live", "polite");
    this.result.tabIndex = -1;
    this.root.append(note, label, this.result);
  }

  clear(): void {
    this.request++;
    this.result.replaceChildren();
  }

  async show(
    title: string,
    read: () => Promise<readonly Candidate[]>
  ): Promise<void> {
    this.clear();
    const request = this.request;
    const scenario = this.scenario.value;
    const files = await read();
    const empty = await previewFiles(files, new Map());
    const baseline =
      scenario === "empty"
        ? new Map<string, string>()
        : new Map(
            empty.entries.map(({ path, sha256 }, index) => [
              path,
              scenario === "different" && index === 0
                ? (sha256.startsWith("0") ? "1" : "0") + sha256.slice(1)
                : sha256
            ])
          );
    const preview = await previewFiles(files, baseline);
    if (this.request !== request || !this.root.closest("dialog[open]")) {
      return;
    }
    const heading = document.createElement("p");
    heading.textContent = title;
    const verdict = document.createElement("p");
    localizeText(
      verdict,
      preview.blocked ? "Blocked: destination differs." : "Preview ready."
    );
    this.result.append(heading, verdict);
    const list = document.createElement("ul");
    for (const entry of preview.entries) {
      const row = document.createElement("li");
      row.dataset.previewAction = entry.action;
      const name = document.createElement("code");
      name.textContent = entry.path;
      const action = document.createElement("span");
      localizeText(
        action,
        {
          add: "Add file",
          unchanged: "Unchanged file",
          conflict: "File conflict"
        }[entry.action]
      );
      const hash = document.createElement("details");
      const summary = document.createElement("summary");
      summary.textContent = "SHA-256";
      const digest = document.createElement("code");
      digest.textContent = entry.sha256;
      hash.append(summary, digest);
      row.append(
        name,
        " · ",
        action,
        ` · ${entry.size} B · ${entry.mediaType}`,
        hash
      );
      list.append(row);
    }
    this.result.append(list);
    this.result.focus();
  }
}
