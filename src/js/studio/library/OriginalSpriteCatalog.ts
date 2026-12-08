import { app } from "@/app";
import { localizeText, t } from "@/studio/I18n";
import { Descriptor } from "@/model/piskel/Descriptor";
import { importDocument } from "./EditorBridge";
import lantern from "./original-sprites/PNGs/lanterna-de-cais.png?inline";
import bread from "./original-sprites/PNGs/pao-de-viagem.png?inline";
import chest from "./original-sprites/PNGs/bau-de-ferragens.png?inline";
import pouch from "./original-sprites/PNGs/bolsa-de-runas.png?inline";
import tonic from "./original-sprites/PNGs/tonico-de-orvalho.png?inline";
import berries from "./original-sprites/PNGs/framboesas-do-vale.png?inline";

const sprites = [
  {
    id: "lanterna-de-cais",
    name: "Dock lantern",
    group: "Utensils",
    png: lantern
  },
  { id: "pao-de-viagem", name: "Travel bread", group: "Food", png: bread },
  {
    id: "bau-de-ferragens",
    name: "Ironbound chest",
    group: "Furniture",
    png: chest
  },
  { id: "bolsa-de-runas", name: "Rune pouch", group: "Magic", png: pouch },
  { id: "tonico-de-orvalho", name: "Dew tonic", group: "Alchemy", png: tonic },
  {
    id: "framboesas-do-vale",
    name: "Valley raspberries",
    group: "Foraging",
    png: berries
  }
] as const;

type Sprite = (typeof sprites)[number];
const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export function mountOriginalSpriteCatalog(
  detachSavedAsset: (name: string, category: string) => void
): void {
  if (new URLSearchParams(location.search).get("sprites") !== "demo") {
    return;
  }
  const sidebar = document.querySelector("#studio-files");
  if (!sidebar) {
    return;
  }
  const dialog = document.createElement("dialog");
  dialog.id = "original-sprites-dialog";
  dialog.className = "studio-library";
  dialog.setAttribute("aria-labelledby", "original-sprites-title");
  const title = document.createElement("h2");
  title.id = "original-sprites-title";
  title.tabIndex = -1;
  localizeText(title, "Original sprites (demo)");
  const note = document.createElement("p");
  localizeText(note, "Village objects · Original Orvalis art · 32 × 32 px");
  const search = document.createElement("input");
  search.id = "original-sprites-search";
  search.type = "search";
  search.maxLength = 120;
  const label = document.createElement("label");
  label.htmlFor = search.id;
  label.append(document.createElement("span"), search);
  localizeText(label.firstElementChild as HTMLElement, "Search sprites");
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  const grid = document.createElement("div");
  grid.className = "original-sprites-grid";
  const button = (text: string) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "studio-button";
    localizeText(el, text);
    return el;
  };
  const opener = button("Original sprites (demo)");
  opener.id = "original-sprites-open";
  const close = button("Close");
  let busy = false;
  let session = 0;
  const open = async (sprite: Sprite, trigger: HTMLButtonElement) => {
    if (busy || !dialog.open) {
      return;
    }
    busy = true;
    const openedIn = session;
    search.readOnly = true;
    dialog.setAttribute("aria-busy", "true");
    try {
      const name = t(sprite.name);
      const bytes = Uint8Array.from(atob(sprite.png.split(",")[1]), (char) =>
        char.charCodeAt(0)
      );
      const next = await importDocument(
        new File([bytes], name + ".png", { type: "image/png" })
      );
      const controller = app.piskelController;
      if (!dialog.open || openedIn !== session || !controller) {
        return;
      }
      if (
        app.savedStatusService?.isDirty() &&
        !window.confirm(t("Discard unsaved changes and open this asset?"))
      ) {
        trigger.focus();
        return;
      }
      next.setDescriptor(
        new Descriptor(name, `Orvalis · Objetos da aldeia · ${sprite.id}`)
      );
      // Detach the existing library revision. A later Save as new is explicit.
      detachSavedAsset(name, t(sprite.group));
      controller.setPiskel(next);
      dialog.close();
    } catch {
      if (openedIn === session && dialog.open) {
        localizeText(status, "Could not open sprite. No changes were saved.");
      }
    } finally {
      busy = false;
      search.readOnly = false;
      dialog.removeAttribute("aria-busy");
    }
  };
  const render = () => {
    const tokens = normalize(search.value).trim().split(/\s+/).filter(Boolean);
    const results = sprites.filter((sprite) => {
      const terms = normalize(
        [
          sprite.id,
          sprite.name,
          t(sprite.name),
          sprite.group,
          t(sprite.group)
        ].join(" ")
      );
      return tokens.every((token) => terms.includes(token));
    });
    grid.replaceChildren();
    if (results.length) {
      delete status.dataset.i18n;
      status.textContent = "";
    } else {
      localizeText(status, "No sprites match this search.");
    }
    for (const sprite of results) {
      const card = document.createElement("article");
      card.className = "original-sprite-card";
      card.dataset.spriteId = sprite.id;
      const img = document.createElement("img");
      img.src = sprite.png;
      img.alt = "";
      img.width = 64;
      img.height = 64;
      const heading = document.createElement("h3");
      heading.id = "original-sprite-" + sprite.id;
      localizeText(heading, sprite.name);
      const group = document.createElement("p");
      localizeText(group, sprite.group);
      const action = button("Open in editor");
      action.id = "open-sprite-" + sprite.id;
      action.setAttribute("aria-labelledby", action.id + " " + heading.id);
      action.addEventListener("click", () => void open(sprite, action));
      card.append(img, heading, group, action);
      grid.append(card);
    }
  };
  search.addEventListener("input", render);
  dialog.addEventListener("keydown", (event) => event.stopPropagation());
  dialog.addEventListener("close", () => opener.focus());
  close.addEventListener("click", () => dialog.close());
  opener.addEventListener("click", () => {
    session++;
    search.value = "";
    render();
    dialog.showModal();
    title.focus();
  });
  dialog.append(title, note, label, status, grid, close);
  document.body.append(dialog);
  sidebar.append(opener);
}
