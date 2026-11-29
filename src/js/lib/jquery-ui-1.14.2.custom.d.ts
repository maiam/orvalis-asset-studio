import type { JQueryCollection } from "./jquery-3.7.1";

export type SortableUi = { item: { get(index: number): HTMLElement } };

export type SortableOptions = {
  placeholder?: string;
  forcePlaceholderSize?: boolean;
  items?: string;
  tolerance?: string;
  axis?: string;
  scroll?: boolean;
  update?: (event: Event, ui: SortableUi) => void;
  stop?: (event: Event, ui: SortableUi) => void;
  start?: (event: Event, ui: SortableUi) => void;
};

export type JQueryUiMethods = {
  sortable(options: SortableOptions | "destroy"): JQueryCollection;
  disableSelection(): JQueryCollection;
};
