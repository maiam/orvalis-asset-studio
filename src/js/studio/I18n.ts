import { portuguese } from "./catalog";

export type Locale = "pt-BR" | "en";
const preferenceKey = "orvalis.locale";
let locale: Locale = "pt-BR";
try {
  const requested = new URLSearchParams(location.search).get("lang");
  const stored = localStorage.getItem(preferenceKey);
  locale = (requested || stored) === "en" ? "en" : "pt-BR";
} catch {
  /* Storage restrictions must not prevent editing. */
}

const normalize = (text: string) => text.trim().replace(/\s+/g, " ");
export function t(
  message: string,
  values: Record<string, string | number> = {}
): string {
  const translated =
    locale === "en"
      ? message
      : Object.prototype.hasOwnProperty.call(portuguese, normalize(message))
        ? portuguese[normalize(message)]
        : message;
  return translated.replace(/\{(\w+)\}/g, (token, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key)
      ? String(values[key])
      : token
  );
}
export function localizeText(element: HTMLElement, message: string): void {
  element.dataset.i18n = message;
  element.textContent = t(message);
}
export function getLocale(): Locale {
  return locale;
}

// Called only on application-authored markup, BEFORE user values are substituted.
// User names, descriptions and imported document content are never catalog keys.
export function annotate(html: string): string {
  const fragment = document.createElement("template");
  // HTML parsers lowercase standalone attribute names. Protect template slots
  // (including checked-attribute fragments) until Template.replace substitutes them.
  const slots: string[] = [];
  fragment.innerHTML = html.replace(/\{\{[^}]+\}\}/g, (slot) => {
    slots.push(slot);
    return `__orvalis_i18n_slot_${slots.length - 1}__`;
  });
  const walker = document.createTreeWalker(
    fragment.content,
    NodeFilter.SHOW_TEXT
  );
  const nodes: Text[] = [];
  while (walker.nextNode()) {
    nodes.push(walker.currentNode as Text);
  }
  for (const node of nodes) {
    const parent = node.parentElement;
    const key = normalize(node.data);
    if (
      node.data.includes("__orvalis_i18n_slot_") &&
      parent &&
      !parent.closest("script,style,textarea,[data-i18n]")
    ) {
      const pieces = node.data.split(/(__orvalis_i18n_slot_\d+__)/g);
      const replacement = document.createDocumentFragment();
      for (const piece of pieces) {
        const message = normalize(piece);
        if (!Object.prototype.hasOwnProperty.call(portuguese, message)) {
          replacement.append(piece);
          continue;
        }
        const span = document.createElement("span");
        span.dataset.i18n = message;
        span.textContent = message;
        replacement.append(
          piece.match(/^\s*/)?.[0] || "",
          span,
          piece.match(/\s*$/)?.[0] || ""
        );
      }
      node.replaceWith(replacement);
      continue;
    }
    if (
      !parent ||
      parent.closest("script,style,textarea,[data-i18n]") ||
      !Object.prototype.hasOwnProperty.call(portuguese, key)
    ) {
      continue;
    }
    if (parent.childNodes.length === 1) {
      parent.dataset.i18n = key;
    } else {
      const span = document.createElement("span");
      span.dataset.i18n = key;
      const before = node.data.match(/^\s*/)?.[0] || "";
      const after = node.data.match(/\s*$/)?.[0] || "";
      node.replaceWith(
        document.createTextNode(before),
        span,
        document.createTextNode(after)
      );
      span.textContent = key;
    }
  }
  for (const el of fragment.content.querySelectorAll<HTMLElement>("*")) {
    for (const attr of ["title", "placeholder", "aria-label"]) {
      const value = el.getAttribute(attr);
      if (
        value &&
        !value.includes("{{") &&
        !value.includes("__orvalis_i18n_slot_")
      ) {
        el.setAttribute("data-i18n-" + attr, value);
      }
    }
    if (
      el instanceof HTMLInputElement &&
      ["button", "submit"].includes(el.type) &&
      !el.value.includes("__orvalis_i18n_slot_")
    ) {
      el.dataset.i18nValue = el.value;
    }
  }
  return fragment.innerHTML.replace(
    /__orvalis_i18n_slot_(\d+)__(?:="")?/g,
    (_match, index: string) => slots[Number(index)]
  );
}

function translatedAttribute(source: string): string {
  if (!source.includes("<")) {
    return t(source);
  }
  const fragment = document.createElement("template");
  fragment.innerHTML = annotate(source);
  applyTranslations(fragment.content);
  return fragment.innerHTML;
}
export function applyTranslations(root: ParentNode): void {
  for (const el of root.querySelectorAll<HTMLElement>('[rel="tooltip"]')) {
    if (
      el.matches(".layer-name,.local-piskel-name,[data-test-id=layer-name]") ||
      el.hasAttribute("data-i18n-title")
    ) {
      continue;
    }
    const source =
      el.getAttribute("title") || el.getAttribute("data-original-title");
    if (source) {
      el.dataset.i18nTitle = source;
    }
  }
  const elements = Array.from(
    root.querySelectorAll<HTMLElement>(
      "[data-i18n], [data-i18n-title], [data-i18n-placeholder], [data-i18n-aria-label], [data-i18n-value]"
    )
  );
  if (root instanceof HTMLElement) {
    elements.unshift(root);
  }
  for (const el of elements) {
    if (el.dataset.i18n) {
      const value = t(el.dataset.i18n);
      if (el.textContent !== value) {
        el.textContent = value;
      }
    }
    for (const attr of ["title", "placeholder", "aria-label", "value"]) {
      const source = el.getAttribute("data-i18n-" + attr);
      if (!source) {
        continue;
      }
      const value = translatedAttribute(source);
      if (
        attr === "title" &&
        el.matches("button,[role=button],.tool-icon") &&
        (!el.hasAttribute("data-i18n-aria-label") ||
          el.dataset.studioAutoAria === "true")
      ) {
        const title = document.createElement("template");
        title.innerHTML = source;
        title.content
          .querySelectorAll(".tooltip-shortcut")
          .forEach((node) => node.remove());
        const label = (
          title.content.querySelector(".tooltip-container > div")
            ?.textContent ||
          title.content.querySelector(".highlight")?.textContent ||
          title.content.textContent ||
          ""
        ).trim();
        if (label) {
          el.dataset.i18nAriaLabel = label;
          el.dataset.studioAutoAria = "true";
        }
      }
      // Bootstrap moves tooltip titles to this attribute on first use.
      const target =
        attr === "title" && el.hasAttribute("data-original-title")
          ? "data-original-title"
          : attr;
      if (el.getAttribute(target) !== value) {
        el.setAttribute(target, value);
      }
    }
  }
}
export function setLocale(value: Locale): void {
  locale = value === "en" ? "en" : "pt-BR";
  try {
    localStorage.setItem(preferenceKey, value);
  } catch {
    /* Optional preference. */
  }
  document.documentElement.lang = locale;
  applyTranslations(document.body);
  document.querySelectorAll(".tooltip").forEach((el) => el.remove());
}
export function initTranslations(): void {
  // Only initial static UI is annotated; controllers have not inserted user data yet.
  for (const el of Array.from(document.body.children)) {
    if (el.tagName === "SCRIPT" || el.tagName === "STYLE") {
      continue;
    }
    // Preserve the actual mounting elements and their identity.
    el.innerHTML = annotate(el.innerHTML);
  }
  setLocale(locale);
  new MutationObserver((records) => {
    for (const record of records) {
      if (
        record.type === "attributes" &&
        record.target instanceof HTMLElement
      ) {
        const el = record.target;
        if (
          el.matches(".layer-name,.local-piskel-name,[data-test-id=layer-name]")
        ) {
          continue;
        }
        const value = el.getAttribute(record.attributeName || "");
        if (!value) {
          // Bootstrap clears title when moving it to data-original-title.
          if (
            record.attributeName === "data-original-title" ||
            !el.getAttribute("data-original-title")
          ) {
            delete el.dataset.i18nTitle;
          }
        } else if (value !== translatedAttribute(el.dataset.i18nTitle || "")) {
          // A controller updated a live tooltip (color value, validation, shortcut).
          el.dataset.i18nTitle = value;
          applyTranslations(el);
        }
      }
      for (const node of record.addedNodes) {
        if (node instanceof HTMLElement) {
          applyTranslations(node);
        }
      }
    }
  }).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["title", "data-original-title"]
  });
}
