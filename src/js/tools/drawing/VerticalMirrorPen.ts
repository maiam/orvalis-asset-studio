import { mirrorAxes } from "@/studio/precision/MirrorAxes";
import { app } from "@/app";
import type { Frame } from "@/model/Frame";
import { Shortcuts } from "@/service/keyboard/Shortcuts";
import type { TooltipDescriptor } from "@/utils/TooltipFormatter";
import { UserAgent } from "@/utils/UserAgent";
import { assertInitialized } from "@/utils/core";
import { SimplePen } from "./SimplePen";

export class VerticalMirrorPen extends SimplePen {
  tooltipDescriptors: TooltipDescriptor[];

  constructor() {
    super();

    this.toolId = "tool-vertical-mirror-pen";
    this.helpText = "Vertical Mirror pen";
    this.shortcut = Shortcuts.TOOL.MIRROR_PEN;

    this.tooltipDescriptors = [
      { key: "ctrl", description: "Use horizontal axis" },
      { key: "shift", description: "Use horizontal and vertical axis" }
    ];
  }

  /**
   * @override
   */
  applyToolAt(
    col: number,
    row: number,
    frame: Frame,
    overlay: Frame,
    event: MouseEvent
  ): void {
    const color = this.getToolColor();
    this.drawUsingPenSize(color, col, row, frame, overlay);

    const mirroredCol = this.getSymmetricCol_(col, frame);
    const mirroredRow = this.getSymmetricRow_(row, frame);

    const hasCtrlKey = UserAgent.isMac ? event.metaKey : event.ctrlKey;
    const explicit = mirrorAxes.mode !== "modifiers";
    const mirrorX = explicit ? mirrorAxes.mode !== "y" : !hasCtrlKey;
    const mirrorY = explicit
      ? mirrorAxes.mode !== "x"
      : event.shiftKey || hasCtrlKey;
    if (mirrorX) {
      this.drawUsingPenSize(color, mirroredCol, row, frame, overlay);
    }

    if (mirrorY) {
      this.drawUsingPenSize(color, col, mirroredRow, frame, overlay);
    }

    if (explicit ? mirrorX && mirrorY : event.shiftKey) {
      this.drawUsingPenSize(color, mirroredCol, mirroredRow, frame, overlay);
    }

    this.previousCol = col;
    this.previousRow = row;
  }

  getSymmetricCol_(col: number, frame: Frame): number {
    return frame.getWidth() - col - this.getPenSizeOffset_();
  }

  getSymmetricRow_(row: number, frame: Frame): number {
    return frame.getHeight() - row - this.getPenSizeOffset_();
  }

  /**
   * Depending on the pen size, the mirrored index need to have an offset of 1 pixel.
   */
  getPenSizeOffset_(): number {
    return (
      assertInitialized(app.penSizeService, "penSizeService").getPenSize() % 2
    );
  }
}
