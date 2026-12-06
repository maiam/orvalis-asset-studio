import { captureDocument, decodeDocument } from "@/studio/library/EditorBridge";
import { PiskelController } from "@/controller/piskel/PiskelController";
import { PublicPiskelController } from "@/controller/piskel/PublicPiskelController";
import { Frame } from "@/model/Frame";
import { Layer } from "@/model/Layer";
import { Piskel } from "@/model/Piskel";
import { Descriptor } from "@/model/piskel/Descriptor";
import { HistoryService } from "@/service/HistoryService";
import { ShortcutService } from "@/service/keyboard/ShortcutService";
import {
  type PrecisionPolicy,
  demoPrecisionProvider,
  preparePrecisionProposal
} from "@/studio/ai/PrecisionProposal";
import {
  applyPrecisionReview,
  previewPrecisionReview
} from "@/studio/ai/PrecisionReview";
import type { ProposalProvider } from "@/studio/ai/ProposalProvider";
import {
  createCommandApi,
  type InternalCommandApi
} from "@/studio/commands/CommandApi";
import { defaultProfile } from "@/studio/precision/Profile";
import { describe, expect, it } from "vitest";

function setup(): {
  api: InternalCommandApi;
  controller: PublicPiskelController;
  history: HistoryService;
  policy: PrecisionPolicy;
} {
  const controller = new PublicPiskelController(
    new PiskelController(
      Piskel.fromLayers(
        [Layer.fromFrames("Base", [new Frame(16, 16)])],
        12,
        new Descriptor("Demo", "")
      )
    )
  );
  const history = new HistoryService(controller, new ShortcutService());
  history.saveState({ type: HistoryService.SNAPSHOT });
  return {
    api: createCommandApi(controller, { history }),
    controller,
    history,
    policy: {
      layerIndex: 0,
      frameIndex: 0,
      layerOpacity: 1,
      profile: defaultProfile(),
      projectKey: "fixture"
    }
  };
}
const signal = () => new AbortController().signal;

describe("read-only precision proposals", () => {
  it("suggests v1 envelopes and the real command API accepts them in a cancelled test batch", async () => {
    const { api, controller, history, policy } = setup();
    const original = controller.getPiskel();
    const before = history.getCurrentStateId();
    const draft = await preparePrecisionProposal(
      api,
      demoPrecisionProvider,
      () => policy,
      "pinte o pixel 1 2 #ff0000\nretângulo 3 4 2 2 #00ff00",
      signal()
    );
    expect(draft.commands.map((c) => c.command)).toEqual([
      "setPixel",
      "fillRectangle"
    ]);
    expect(controller.getPiskel()).toBe(original);
    expect(history.getCurrentStateId()).toBe(before);
    const { documentId, expectedRevision } = draft.commands[0].args;
    const guard = { documentId, expectedRevision };
    const batch = await api.execute({
      version: 1,
      requestId: "begin",
      command: "beginBatch",
      args: guard
    });
    if (!batch.ok) {
      throw new Error(batch.error.code);
    }
    const batchId = batch.result.batchId;
    for (const command of draft.commands) {
      expect(
        await api.execute({ ...command, args: { ...command.args, batchId } })
      ).toMatchObject({
        ok: true,
        result: { changed: true, provisional: true }
      });
    }
    expect(
      await api.execute({
        version: 1,
        requestId: "cancel",
        command: "cancelBatch",
        args: { ...guard, batchId }
      })
    ).toMatchObject({ ok: true });
    expect(controller.getPiskel()).toBe(original);
    expect(history.getCurrentStateId()).toBe(before);
  });

  it("rejects out-of-bounds, palette/profile violations and non-allowlisted commands", async () => {
    const { api, policy } = setup();
    const restricted = {
      ...policy,
      profile: {
        ...policy.profile,
        alpha: "opaque" as const,
        palette: ["#ff0000ff"]
      }
    };
    for (const instruction of [
      "pixel 16 0 #ff0000",
      "retângulo 15 15 2 2 #ff0000",
      "exportPNG"
    ]) {
      await expect(
        preparePrecisionProposal(
          api,
          demoPrecisionProvider,
          () => restricted,
          instruction,
          signal()
        )
      ).rejects.toMatchObject({ code: "invalid" });
    }
    for (const instruction of ["pixel 0 0 #00ff00", "pixel 0 0 #ff000080"]) {
      await expect(
        preparePrecisionProposal(
          api,
          demoPrecisionProvider,
          () => restricted,
          instruction,
          signal()
        )
      ).rejects.toMatchObject({ code: "policy" });
    }
    const wrongFormat = {
      ...policy,
      profile: { ...policy.profile, size: 32 as const }
    };
    await expect(
      preparePrecisionProposal(
        api,
        demoPrecisionProvider,
        () => wrongFormat,
        "pixel 0 0 #ff0000",
        signal()
      )
    ).rejects.toMatchObject({ code: "policy" });
    const malformed: ProposalProvider = {
      capabilities: demoPrecisionProvider.capabilities,
      async propose() {
        return {
          version: 1,
          kind: "precision",
          operations: [
            {
              command: "setPixel",
              x: 0,
              y: 0,
              rgba: [255, 0, 0, 255],
              layerId: "not-a-host-selection"
            }
          ]
        };
      }
    };
    await expect(
      preparePrecisionProposal(
        api,
        malformed,
        () => policy,
        "pixel 0 0 #ff0000",
        signal()
      )
    ).rejects.toMatchObject({ code: "invalid" });
  });

  it("rejects an answer for an edited document and respects cancellation", async () => {
    const { api, controller, policy } = setup();
    const original = controller.getPiskel();
    const value = "pixel 0 0 #ff0000";
    const delayed: ProposalProvider = {
      capabilities: demoPrecisionProvider.capabilities,
      async propose(request, abort) {
        controller
          .getPiskel()
          .getLayerAt(0)
          .getFrameAt(0)
          .setPixel(7, 7, "#00ff00");
        return demoPrecisionProvider.propose(request, abort);
      }
    };
    await expect(
      preparePrecisionProposal(api, delayed, () => policy, value, signal())
    ).rejects.toMatchObject({ code: "stale" });
    expect(controller.getPiskel()).toBe(original);
    const abort = new AbortController();
    const canceller: ProposalProvider = {
      capabilities: demoPrecisionProvider.capabilities,
      async propose(request) {
        abort.abort();
        return demoPrecisionProvider.propose(request, signal());
      }
    };
    await expect(
      preparePrecisionProposal(
        api,
        canceller,
        () => policy,
        value,
        abort.signal
      )
    ).rejects.toMatchObject({ name: "AbortError" });
  });
});

describe("precision review", () => {
  it("previews the selected operations without edits and commits them in one step", async () => {
    const { api, controller, history, policy } = setup();
    const original = controller.getPiskel();
    const before = history.getCurrentStateId();
    const context = { api, readPolicy: () => policy };
    const draft = await preparePrecisionProposal(
      api,
      demoPrecisionProvider,
      context.readPolicy,
      "pixel 1 2 #ff0000\nretângulo 3 4 2 2 #00ff00",
      signal()
    );
    const review = await previewPrecisionReview(context, draft, [1], signal());
    expect(review.before).not.toEqual(review.after);
    expect(review).toMatchObject({
      width: 16,
      height: 16,
      dimensions: 0,
      palette: 0,
      alpha: 0
    });
    expect(controller.getPiskel()).toBe(original);
    expect(history.getCurrentStateId()).toBe(before);
    expect(await applyPrecisionReview(review, signal())).toBe(true);
    const actual = controller
      .getPiskel()
      .getLayerAt(0)
      .getFrameAt(0)
      .getPixels();
    expect(actual[2 * 16 + 1]).toBe(0);
    expect(actual[4 * 16 + 3]).toBe(0xff00ff00);
    const audit = controller.getPiskel().precisionAudit;
    expect(audit).toEqual([
      {
        version: 1,
        source: "local-precision-demo-v1",
        fromRevision: 0,
        toRevision: 1,
        operations: [
          {
            command: "fillRectangle",
            layer: 0,
            frame: 0,
            x: 3,
            y: 4,
            width: 2,
            height: 2,
            rgba: 0xff00ff00
          }
        ]
      }
    ]);
    const snapshot = await captureDocument(controller.getPiskel());
    expect(
      (await decodeDocument(snapshot.document, snapshot.pixels)).precisionAudit
    ).toEqual(audit);

    await expect(applyPrecisionReview(review, signal())).rejects.toMatchObject({
      code: "invalid"
    });
  });

  it("does not record a net no-op", async () => {
    const { api, controller, policy } = setup();
    const context = { api, readPolicy: () => policy };
    const first = controller.getPiskel();
    const draft = await preparePrecisionProposal(
      api,
      demoPrecisionProvider,
      context.readPolicy,
      "pixel 1 2 #ff0000\npixel 1 2 #00000000",
      signal()
    );
    const review = await previewPrecisionReview(
      context,
      draft,
      [0, 1],
      signal()
    );
    expect(review.before).toBe(review.after);
    expect(await applyPrecisionReview(review, signal())).toBe(false);
    expect(controller.getPiskel()).toBe(first);
    expect(first.precisionAudit).toHaveLength(0);
  });

  it("refuses applying a preview after a subsequent edit or a forged proposal", async () => {
    const { api, controller, policy } = setup();
    const context = { api, readPolicy: () => policy };
    const draft = await preparePrecisionProposal(
      api,
      demoPrecisionProvider,
      context.readPolicy,
      "pixel 1 2 #ff0000",
      signal()
    );
    await expect(
      previewPrecisionReview(context, { ...draft }, [0], signal())
    ).rejects.toMatchObject({ code: "stale" });
    const review = await previewPrecisionReview(context, draft, [0], signal());
    const current = controller.getPiskel();
    current.getLayerAt(0).getFrameAt(0).setPixel(7, 7, "#00ff00");
    await expect(applyPrecisionReview(review, signal())).rejects.toMatchObject({
      code: "stale"
    });
    expect(controller.getPiskel()).toBe(current);
    const pixels = current.getLayerAt(0).getFrameAt(0).getPixels();
    expect(pixels[7 * 16 + 7]).toBe(0xff00ff00);
    expect(pixels[2 * 16 + 1]).toBe(0);
  });
});
