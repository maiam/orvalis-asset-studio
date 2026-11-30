import { app } from "@/app";
import { Events } from "@/Events";
import { Constants } from "@/Constants";
import { Palette } from "@/model/Palette";
import { UserSettings } from "@/utils/UserSettings";
import type { Project } from "@/studio/library/Schema";
import { defaultProfile } from "./Profile";
export const PROJECT_CHANGED = "orvalis-project-changed";
export let activeProject: Project | undefined;
export function activateProject(project: Project | undefined): void {
  activeProject = project;
  const service = app.paletteService;
  if (service) {
    service.dynamicPalettes = service.dynamicPalettes.filter(
      (p) => !p.id.startsWith("orvalis-project-")
    );
    const colors = (project?.profile || defaultProfile()).palette;
    const id =
      project && colors.length
        ? "orvalis-project-" + project.id
        : Constants.CURRENT_COLORS_PALETTE_ID;
    if (project && colors.length) {
      service.addDynamicPalette(new Palette(id, project.name, [...colors]));
    }
    $.publish(Events.PALETTE_LIST_UPDATED);
    UserSettings.set(UserSettings.SELECTED_PALETTE, id);
  }
  window.dispatchEvent(new CustomEvent(PROJECT_CHANGED));
}
