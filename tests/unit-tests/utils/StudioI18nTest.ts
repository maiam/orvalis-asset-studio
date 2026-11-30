import { afterEach, describe, expect, it } from "vitest";
import { annotate, applyTranslations, setLocale, t } from "@/studio/I18n";
import { Template } from "@/utils/Template";

afterEach(() => setLocale("en"));

describe("Studio localization boundaries", () => {
  it("uses Portuguese and falls back to the original message", () => {
    setLocale("pt-BR");
    expect(t("Layers")).toBe("Camadas");
    expect(t("Unknown application message")).toBe(
      "Unknown application message"
    );
  });
  it("localizes application markup without translating user values", () => {
    setLocale("pt-BR");
    const html = annotate(
      '<label>Name</label><span class="user">{{name}}</span><input value="{{name}}">'
    );
    const host = document.createElement("div");
    host.innerHTML = Template.replace(html, { name: 'Layers " <b>Save</b>' });
    applyTranslations(host);
    expect(host.querySelector("label")?.textContent).toBe("Nome");
    expect(host.querySelector(".user")?.textContent).toBe(
      'Layers " <b>Save</b>'
    );
    expect(host.querySelector("input")?.value).toBe('Layers " <b>Save</b>');
    expect(host.querySelector("b")).toBeNull();
  });
  it("retains valid attribute boundaries for annotated HTML tooltips", () => {
    const tip = annotate("<div>Pen tool <span>(P)</span></div>");
    const host = document.createElement("div");
    host.innerHTML = Template.replace('<button title="{{title}}"></button>', {
      title: tip
    });
    expect(host.children).toHaveLength(1);
    expect(host.querySelector("button")?.getAttribute("title")).toBe(tip);
    expect(host.querySelector("button")?.attributes).toHaveLength(1);
  });
  it("switches annotated controls without rewriting form contents", () => {
    const host = document.createElement("div");
    host.innerHTML = annotate(
      '<button>Save</button><input type="text" value="Layers"><textarea>Save</textarea>'
    );
    setLocale("pt-BR");
    applyTranslations(host);
    expect(host.querySelector("button")?.textContent).toBe("Salvar");
    expect(host.querySelector("input")?.value).toBe("Layers");
    expect(host.querySelector("textarea")?.value).toBe("Save");
    setLocale("en");
    applyTranslations(host);
    expect(host.querySelector("button")?.textContent).toBe("Save");
  });
  it("preserves case-sensitive template slots in standalone attributes", () => {
    const source = annotate(
      '<input type="radio" {{expandChecked}}><span>{{assetName}}</span>'
    );
    expect(source).toContain("{{expandChecked}}");
    expect(source).not.toContain("{{expandchecked}}");
    const host = document.createElement("div");
    host.innerHTML = Template.replace(source, {
      expandChecked: 'checked="checked"',
      assetName: "Layers"
    });
    expect(host.querySelector("input")?.checked).toBe(true);
    expect(host.querySelector("span")?.textContent).toBe("Layers");
  });
});
