import { applyTranslations, localizeText, t } from "@/studio/I18n";
import { ArtReferenceSession } from "./ArtReference";
import { type HandoffSource, pngHandoffProvider } from "./PngHandoff";
import { ProviderFailure } from "./ProviderDeadline";

function download(blob: Blob, name: string): void {
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function mountPngHandoffDemo(): void {
  const menu = document.querySelector("#studio-files");
  if (
    !menu ||
    new URLSearchParams(location.search).get("ai-preview") !== "demo"
  ) {
    return;
  }
  const open = document.createElement("button");
  open.id = "studio-reference-handoff-open";
  open.type = "button";
  open.className = "studio-button";
  localizeText(open, "Review an external PNG (demo)");
  menu.append(open);

  const dialog = document.createElement("dialog");
  dialog.id = "studio-reference-handoff";
  dialog.className = "studio-credits-dialog studio-reference-demo";
  dialog.setAttribute("aria-labelledby", "reference-handoff-title");
  const title = document.createElement("h2");
  title.id = "reference-handoff-title";
  localizeText(title, "Review an external PNG (demo)");
  const note = document.createElement("p");
  localizeText(
    note,
    "Choose a local PNG from Ilustrador or Ateliê. Nothing is uploaded or applied."
  );
  const source = document.createElement("select");
  source.id = "handoff-source";
  for (const [id, name] of [
    ["illustrator", "Ilustrador"],
    ["character-atelier", "Ateliê de Personagem"]
  ]) {
    source.add(new Option(name, id));
  }
  const sourceLabel = document.createElement("label");
  sourceLabel.htmlFor = source.id;
  localizeText(sourceLabel, "Reference source (your selection)");
  const file = document.createElement("input");
  file.type = "file";
  file.id = "handoff-file";
  file.accept = ".png,image/png";
  const fileLabel = document.createElement("label");
  fileLabel.htmlFor = file.id;
  localizeText(fileLabel, "Local PNG file");
  const figure = document.createElement("figure");
  figure.hidden = true;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-label", t("Reference preview"));
  const details = document.createElement("figcaption");
  figure.append(canvas, details);
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  status.id = "handoff-status";
  const actions = document.createElement("div");
  actions.className = "studio-reference-actions";
  dialog.append(
    title,
    note,
    sourceLabel,
    source,
    fileLabel,
    file,
    figure,
    status,
    actions
  );
  document.body.append(dialog);

  let session: ArtReferenceSession | undefined;
  let accepted: { png: Blob; metadata: Blob } | undefined;
  const button = (id: string, label: string, action: () => void) => {
    const item = document.createElement("button");
    item.id = id;
    item.type = "button";
    item.className = "studio-button";
    localizeText(item, label);
    item.addEventListener("click", action);
    actions.append(item);
    return item;
  };
  const clear = () => {
    session?.cancel();
    session = undefined;
    accepted = undefined;
    figure.hidden = true;
    canvas.width = 1;
    canvas.height = 1;
    status.textContent = "";
    details.textContent = "";
    savePng.disabled = true;
    saveInfo.disabled = true;
  };
  const load = button("handoff-review", "Review PNG", () => {
    clear();
    const original = file.files?.[0];
    if (!original) {
      status.textContent = t("Choose a PNG to review.");
      file.focus();
      return;
    }
    const attribution: HandoffSource =
      source.value === "character-atelier"
        ? "character-atelier"
        : "illustrator";
    const authorLabel = source.selectedOptions[0]?.text ?? "";
    const provider = pngHandoffProvider(original, attribution);
    const attempt = new ArtReferenceSession(provider);
    session = attempt;
    status.textContent = t("Reading the PNG locally…");
    void attempt.generate("Local PNG handoff", 32, 32).then(
      (result) => {
        if (!result || session !== attempt || !dialog.open) {
          return;
        }
        canvas.width = result.width;
        canvas.height = result.height;
        const context = canvas.getContext("2d");
        if (!context) {
          clear();
          status.textContent = t("The file is not a supported still PNG.");
          return;
        }
        context.putImageData(
          new ImageData(
            new Uint8ClampedArray(result.rgba),
            result.width,
            result.height
          ),
          0,
          0
        );
        const metadata = new Blob(
          [
            JSON.stringify(
              {
                version: 1,
                source: attribution,
                attribution: "user-selected",
                providerId: result.providerId,
                width: result.width,
                height: result.height
              },
              null,
              2
            )
          ],
          { type: "application/json" }
        );
        // Keep the exact source bytes; the preview canvas is not the export.
        accepted = {
          png: original.slice(0, original.size, "image/png"),
          metadata
        };
        figure.hidden = false;
        savePng.disabled = false;
        saveInfo.disabled = false;
        details.textContent = `${result.width} × ${result.height} · ${authorLabel}`;
        status.textContent = t("Reference ready. Your drawing is unchanged.");
      },
      (error: unknown) => {
        if (session !== attempt || !dialog.open) {
          return;
        }
        clear();
        status.textContent = t(
          error instanceof ProviderFailure && error.code === "timeout"
            ? "The proposal timed out. Try again."
            : "The file is not a supported still PNG."
        );
      }
    );
  });
  const savePng = button("handoff-download", "Download original PNG", () => {
    if (accepted) {
      download(accepted.png, "orvalis-original-reference.png");
    }
  });
  const saveInfo = button(
    "handoff-metadata",
    "Download reference details",
    () => {
      if (accepted) {
        download(accepted.metadata, "orvalis-original-reference.json");
      }
    }
  );
  button("handoff-discard", "Discard reference", () => {
    clear();
    file.value = "";
    status.textContent = t("Reference discarded.");
    load.focus();
  });
  const close = () => {
    clear();
    file.value = "";
    dialog.close();
  };
  button("handoff-close", "Close", close);
  file.addEventListener("change", clear);
  source.addEventListener("change", clear);
  open.addEventListener("click", () => {
    clear();
    applyTranslations(dialog);
    dialog.showModal();
    file.focus();
  });
  dialog.addEventListener("keydown", (event) => event.stopPropagation());
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener("close", () => open.focus());
  clear();
}
