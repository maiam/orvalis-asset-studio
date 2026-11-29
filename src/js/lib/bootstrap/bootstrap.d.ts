import type { JQueryCollection } from "@/lib/jquery-3.7.1";

export type BootstrapMethods = {
  tooltip(options: { selector: string }): JQueryCollection;
  tooltip(action: "show" | "hide"): JQueryCollection;
};
