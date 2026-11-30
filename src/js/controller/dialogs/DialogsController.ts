import { type DialogShowInfo, Events } from "@/Events";
import { app } from "@/app";
import type { JQueryEvent } from "@/lib/jquery-3.7.1";
import type { Shortcut } from "@/service/keyboard/Shortcut";
import { Shortcuts } from "@/service/keyboard/Shortcuts";
import { Dom } from "@/utils/Dom";
import { EventUtils } from "@/utils/Event";
import { Template } from "@/utils/Template";
import { assertInitialized } from "@/utils/core";
import type { PublicPiskelController } from "@/controller/piskel/PublicPiskelController";
import { BrowseLocalController } from "./BrowseLocalController";
import { CheatsheetController } from "./CheatsheetController";
import { CreatePaletteController } from "./CreatePaletteController";
import { PerformanceInfoController } from "./PerformanceInfoController";
import { UnsupportedBrowserController } from "./UnsupportedBrowserController";
import { BrowseBackups } from "./backups/BrowseBackups";
import { ImportWizard } from "./importwizard/ImportWizard";

type DialogController = {
  init(initArgs?: unknown): void;
  destroy(): void;
};

type DialogDefinition = {
  template: string;
  controller: new (
    piskelController: PublicPiskelController,
    args?: unknown
  ) => DialogController;
};

const dialogs: Record<string, DialogDefinition> = {
  cheatsheet: {
    template: "templates/dialogs/cheatsheet.html",
    controller: CheatsheetController
  },
  "create-palette": {
    template: "templates/dialogs/create-palette.html",
    controller: CreatePaletteController
  },
  "browse-local": {
    template: "templates/dialogs/browse-local.html",
    controller: BrowseLocalController
  },
  import: {
    template: "templates/dialogs/import.html",
    controller: ImportWizard
  },
  "performance-info": {
    template: "templates/dialogs/performance-info.html",
    controller: PerformanceInfoController
  },
  "unsupported-browser": {
    template: "templates/dialogs/unsupported-browser.html",
    controller: UnsupportedBrowserController
  },
  "browse-backups": {
    template: "templates/dialogs/browse-backups.html",
    controller: BrowseBackups
  }
};

export class DialogsController {
  piskelController: PublicPiskelController;
  closePopupShortcut: Shortcut;
  currentDialog_: { id: string; controller: DialogController } | null;
  dialogContainer_: HTMLElement | undefined;
  dialogWrapper_: HTMLElement | undefined;
  isHiding_: boolean | undefined;
  returnFocus_: HTMLElement | null = null;

  constructor(piskelController: PublicPiskelController) {
    this.piskelController = piskelController;
    this.closePopupShortcut = Shortcuts.MISC.CLOSE_POPUP;
    this.currentDialog_ = null;
  }

  init(): void {
    this.dialogContainer_ = Dom.getElement<HTMLElement>("#dialog-container");
    this.dialogWrapper_ = Dom.getElement<HTMLElement>(
      "#dialog-container-wrapper"
    );

    $.subscribe(Events.DIALOG_SHOW, this.onDialogDisplayEvent_.bind(this));
    $.subscribe(Events.DIALOG_HIDE, this.hideDialog.bind(this));

    document.addEventListener(
      "keydown",
      (event) => {
        if (!this.isDisplayingDialog_() || this.isHiding_) {
          return;
        }
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopImmediatePropagation();
          this.hideDialog();
        } else if (
          event.key === "Tab" &&
          !this.dialogContainer_?.contains(document.activeElement)
        ) {
          event.preventDefault();
          this.dialogContainer_
            ?.querySelector<HTMLElement>(".dialog-close")
            ?.focus();
        }
      },
      true
    );
    new MutationObserver(() => {
      if (
        this.isDisplayingDialog_() &&
        !this.isHiding_ &&
        document.activeElement === document.body
      ) {
        this.dialogContainer_
          ?.querySelector<HTMLElement>(".dialog-close")
          ?.focus();
      }
    }).observe(this.dialogContainer_, { childList: true, subtree: true });

    const createPaletteShortcut = Shortcuts.COLOR.CREATE_PALETTE;
    assertInitialized(app.shortcutService, "shortcutService").registerShortcut(
      createPaletteShortcut,
      this.onCreatePaletteShortcut_.bind(this)
    );

    const cheatsheetShortcut = Shortcuts.MISC.CHEATSHEET;
    assertInitialized(app.shortcutService, "shortcutService").registerShortcut(
      cheatsheetShortcut,
      this.onCheatsheetShortcut_.bind(this)
    );
    EventUtils.addEventListener(
      ".cheatsheet-link",
      "click",
      this.onCheatsheetShortcut_,
      this
    );

    // adding the .animated class here instead of in the markup to avoid an animation during app startup
    this.dialogWrapper_.classList.add("animated");
    this.dialogWrapper_.setAttribute("inert", "");
    EventUtils.addEventListener(
      this.dialogWrapper_,
      "click",
      this.onWrapperClicked_,
      this
    );
  }

  onCreatePaletteShortcut_(): void {
    this.toggleDialog_("create-palette");
  }

  onCheatsheetShortcut_(): void {
    this.toggleDialog_("cheatsheet");
  }

  /**
   * If no dialog is currently displayed, the dialog with the provided id will be displayed.
   * If a dialog is displayed and has the same id as the provided id, hide it.
   * Otherwise, no-op.
   */
  toggleDialog_(dialogId: string): void {
    if (!this.isDisplayingDialog_()) {
      this.showDialog(dialogId);
    } else if (this.getCurrentDialogId_() === dialogId) {
      this.hideDialog();
    }
  }

  onDialogDisplayEvent_(_evt: JQueryEvent, args: DialogShowInfo): void {
    this.showDialog(args.dialogId, args.initArgs);
  }

  onWrapperClicked_(evt: Event): void {
    if (evt.target === this.dialogWrapper_) {
      this.hideDialog();
    }
  }

  showDialog(dialogId: string, initArgs?: unknown): void {
    if (this.isDisplayingDialog_()) {
      return;
    }

    this.returnFocus_ =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const config = dialogs[dialogId];
    if (!config) {
      console.error(
        "Could not find dialog configuration for dialogId : " + dialogId
      );
      return;
    }

    assertInitialized(this.dialogContainer_, "dialogContainer_").classList.add(
      dialogId
    );

    assertInitialized(this.dialogContainer_, "dialogContainer_").innerHTML =
      Template.get(config.template);
    const controller = new config.controller(this.piskelController);
    controller.init(initArgs);

    this.currentDialog_ = {
      id: dialogId,
      controller: controller
    };

    assertInitialized(app.shortcutService, "shortcutService").registerShortcut(
      this.closePopupShortcut,
      this.hideDialog.bind(this)
    );
    assertInitialized(this.dialogWrapper_, "dialogWrapper_").classList.add(
      "show"
    );
    const container = assertInitialized(
      this.dialogContainer_,
      "dialogContainer_"
    );
    assertInitialized(this.dialogWrapper_, "dialogWrapper_").removeAttribute(
      "inert"
    );
    container.setAttribute("role", "dialog");
    container.setAttribute("aria-modal", "true");
    const heading = container.querySelector<HTMLElement>(".dialog-head");
    if (heading) {
      const label =
        heading.querySelector<HTMLElement>(".dialog-title,[data-i18n]") ||
        heading;
      label.id = "studio-dialog-title";
      container.setAttribute("aria-labelledby", label.id);
    }
    container.tabIndex = -1;
    const close = container.querySelector<HTMLElement>(".dialog-close");
    if (close) {
      close.tabIndex = 0;
      close.setAttribute("role", "button");
      close.dataset.i18nAriaLabel = "Close";
      close.onkeydown = (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          this.hideDialog();
        }
      };
    }
    container.onkeydown = (event) => {
      event.stopPropagation();
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        this.hideDialog();
      }
      if (event.key !== "Tab") {
        return;
      }
      const items = Array.from(
        container.querySelectorAll<HTMLElement>(
          'button, input, select, textarea, a[href], [tabindex="0"]'
        )
      ).filter(
        (el) => !el.hasAttribute("disabled") && el.getClientRects().length > 0
      );
      const first = items[0],
        last = items[items.length - 1];
      if (!first) {
        event.preventDefault();
        container.focus();
      } else if (
        event.shiftKey &&
        (document.activeElement === first ||
          document.activeElement === container)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    if (!container.contains(document.activeElement)) {
      (close || container).focus();
    }
  }

  hideDialog(): void {
    if (this.isHiding_ || !this.isDisplayingDialog_()) {
      return;
    }

    assertInitialized(
      app.shortcutService,
      "shortcutService"
    ).unregisterShortcut(this.closePopupShortcut);
    assertInitialized(this.dialogWrapper_, "dialogWrapper_").classList.remove(
      "show"
    );
    this.isHiding_ = true;
    assertInitialized(this.dialogWrapper_, "dialogWrapper_").setAttribute(
      "inert",
      ""
    );
    this.cleanupDialogContainer_();
  }

  cleanupDialogContainer_(): void {
    assertInitialized(
      this.dialogContainer_,
      "dialogContainer_"
    ).classList.remove(
      assertInitialized(this.currentDialog_, "currentDialog_").id
    );
    assertInitialized(
      this.currentDialog_,
      "currentDialog_"
    ).controller.destroy();
    this.currentDialog_ = null;

    assertInitialized(this.dialogContainer_, "dialogContainer_").innerHTML = "";
    this.isHiding_ = false;
    if (this.returnFocus_?.isConnected) {
      this.returnFocus_.focus();
    }
  }

  isDisplayingDialog_(): boolean {
    return this.currentDialog_ !== null;
  }

  getCurrentDialogId_(): string | null {
    if (this.currentDialog_) {
      return this.currentDialog_.id;
    }
    return null;
  }
}
