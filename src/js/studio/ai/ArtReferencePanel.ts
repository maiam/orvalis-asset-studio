import { ProviderFailure } from "./ProviderDeadline";
import { applyTranslations, localizeText, t } from "@/studio/I18n";
import { encodePng } from "@/studio/precision/NativePng";
import { type ArtReference, ArtReferenceSession } from "./ArtReference";

function download(file: Blob, name: string): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function mountArtReferenceDemo(): void {
  if (new URLSearchParams(location.search).get("ai-preview") !== "demo") {
    return;
  }
  const files = document.querySelector("#studio-files");
  if (!files) {
    return;
  }
  const session = new ArtReferenceSession();
  const open = document.createElement("button");
  open.id = "studio-reference-demo-open";
  open.type = "button";
  open.className = "studio-button";
  localizeText(open, "Art reference (demo)");
  files.append(open);

  const dialog = document.createElement("dialog");
  dialog.id = "studio-reference-demo";
  dialog.className = "studio-credits-dialog studio-reference-demo";
  dialog.setAttribute("aria-labelledby", "reference-demo-title");
  const title = document.createElement("h2");
  title.id = "reference-demo-title";
  localizeText(title, "Art reference (demo)");
  const note = document.createElement("p");
  localizeText(
    note,
    "Local stone simulation. No AI service or drawing changes."
  );
  const label = document.createElement("label");
  label.htmlFor = "reference-instruction";
  localizeText(label, "Describe a reference");
  const instruction = document.createElement("textarea");
  instruction.id = "reference-instruction";
  instruction.maxLength = 400;
  instruction.rows = 3;
  const figure = document.createElement("figure");
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-label", t("Generated texture preview"));
  const details = document.createElement("figcaption");
  figure.append(canvas, details);
  const status = document.createElement("p");
  status.id = "reference-demo-status";
  status.setAttribute("role", "status");
  const actions = document.createElement("div");
  actions.className = "studio-reference-actions";
  dialog.append(title, note, label, instruction, figure, status, actions);
  document.body.append(dialog);

  let current: ArtReference | undefined;
  const button = (id: string, text: string, action: () => void) => {
    const element = document.createElement("button");
    element.type = "button";
    element.id = id;
    element.className = "studio-button";
    localizeText(element, text);
    element.addEventListener("click", action);
    actions.append(element);
    return element;
  };
  const tell = (message: string) => {
    status.textContent = t(message);
  };
  const clear = () => {
    session.cancel();
    current = undefined;
    figure.hidden = true;
    canvas.width = 1;
    canvas.height = 1;
    details.textContent = "";
    png.disabled = true;
    metadata.disabled = true;
    reject.disabled = true;
  };
  const generate = button("reference-generate", "Generate preview", () => {
    clear();
    const text = instruction.value.trim();
    if (!text) {
      tell("Enter a reference description.");
      instruction.focus();
      return;
    }
    reject.disabled = false;
    tell("Generating reference…");
    // The 32×32 sample is independent of the current drawing's dimensions.
    void session.generate(text, 32, 32).then(
      (result) => {
        if (!result || !dialog.open) {
          return;
        }
        canvas.width = result.width;
        canvas.height = result.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          clear();
          tell("Could not generate the reference.");
          return;
        }
        const pixels = new Uint8ClampedArray(result.rgba);
        ctx.putImageData(
          new ImageData(pixels, result.width, result.height),
          0,
          0
        );
        current = result;
        details.textContent = `${result.width} × ${result.height} · ${result.providerId}`;
        figure.hidden = false;
        png.disabled = false;
        metadata.disabled = false;
        tell("Reference ready. Your drawing is unchanged.");
      },
      (error: unknown) => {
        clear();
        tell(
          error instanceof ProviderFailure && error.code === "timeout"
            ? "The proposal timed out. Try again."
            : "Could not generate the reference."
        );
      }
    );
  });
  const reject = button("reference-reject", "Discard reference", () => {
    clear();
    tell("Reference discarded.");
    generate.focus();
  });
  const png = button("reference-download", "Download reference PNG", () => {
    if (current) {
      download(
        encodePng(current.width, current.height, current.rgba),
        "orvalis-reference.png"
      );
    }
  });
  const metadata = button(
    "reference-metadata",
    "Download reference details",
    () => {
      if (current) {
        const { rgba, ...details } = current;
        download(
          new Blob(
            [
              JSON.stringify(
                { ...details, resultBytes: rgba.byteLength },
                null,
                2
              )
            ],
            {
              type: "application/json"
            }
          ),
          "orvalis-reference.json"
        );
      }
    }
  );
  const close = () => {
    clear();
    dialog.close();
  };
  button("reference-close", "Close", close);
  clear();
  instruction.addEventListener("input", () => {
    clear();
    status.textContent = "";
  });
  open.addEventListener("click", () => {
    clear();
    instruction.value = "";
    status.textContent = "";
    applyTranslations(dialog);
    dialog.showModal();
    instruction.focus();
  });
  dialog.addEventListener("keydown", (event) => event.stopPropagation());
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener("close", () => open.focus());
}
