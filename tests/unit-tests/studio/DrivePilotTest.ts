import { expect, it } from "vitest";
import { LibraryRepository } from "@/studio/library/Repository";
import { parseBackup } from "@/studio/library/Schema";
import { DrivePilot } from "@/studio/storage/DrivePilot";
import fixture from "./fixtures/project-v1.json";

function fakeDrive(
  options: {
    shared?: boolean;
    dropCreateReply?: boolean;
    conflictOnCreate?: boolean;
    corruptDownload?: boolean;
    wrongParent?: boolean;
    revokeOnPost?: boolean;
  } = {}
) {
  let allowed = true;
  let uploads = 0;
  let file: Record<string, unknown> | undefined;
  let bytes: string | undefined;
  const history: string[] = [];
  const request = async (source: string, init: RequestInit) => {
    const url = new URL(source);
    const method = init.method ?? "GET";
    history.push(`${method} ${url.pathname}`);
    expect(url.origin).toBe("https://www.googleapis.com");
    expect(init.credentials).toBe("omit");
    expect(init.redirect).toBe("error");
    if (url.pathname.endsWith("/test-folder")) {
      return Response.json({
        id: "test-folder",
        mimeType: "application/vnd.google-apps.folder",
        shared: options.shared ?? false,
        ownedByMe: true,
        trashed: false,
        capabilities: { canAddChildren: true }
      });
    }
    if (url.pathname.endsWith("/generateIds")) {
      return Response.json({ ids: ["reserved-file"] });
    }
    if (method === "POST" && url.pathname === "/upload/drive/v3/files") {
      uploads++;
      expect(url.searchParams.get("uploadType")).toBe("multipart");
      expect(init.body).toBeInstanceOf(Blob);
      const body = await (init.body as Blob).text();
      const boundary = new Headers(init.headers)
        .get("content-type")
        ?.split("boundary=")[1];
      const [, serializedMeta, data] = body.split(`--${boundary}`);
      const request = JSON.parse(serializedMeta.split("\r\n\r\n")[1]);
      bytes = data.split("\r\n\r\n")[1].slice(0, -2);
      expect(request.id).toBe("reserved-file");
      expect(request.parents).toEqual(["test-folder"]);
      file = {
        ...request,
        shared: false,
        ownedByMe: true,
        trashed: false,
        size: String(new TextEncoder().encode(bytes).byteLength),
        ...(options.wrongParent ? { parents: ["another-folder"] } : {})
      };
      if (options.revokeOnPost) {
        allowed = false;
      }
      if (options.dropCreateReply) {
        throw new TypeError("connection lost");
      }
      return options.conflictOnCreate
        ? new Response(null, { status: 409 })
        : Response.json({ id: "reserved-file" });
    }
    if (url.pathname.endsWith("/reserved-file")) {
      if (!file) {
        return new Response(null, { status: 404 });
      }
      if (url.searchParams.get("alt") === "media") {
        return new Response(
          options.corruptDownload ? bytes?.replace("Água", "Égua") : bytes
        );
      }
      return Response.json(file);
    }
    throw new Error("Unexpected request");
  };
  return {
    permission: {
      folderId: "test-folder",
      allowed: (folderId: string) => allowed && folderId === "test-folder",
      request
    },
    uploads: () => uploads,
    revoke: () => {
      allowed = false;
    },
    history
  };
}

it("prepares offline, verifies the returned exact bytes and restores a fixture into an isolated library", async () => {
  const drive = fakeDrive();
  const pilot = await DrivePilot.prepare(drive.permission, fixture);
  expect(drive.history).toEqual([]);
  const result = await pilot.run();
  expect(result.fileId).toBe("reserved-file");
  expect(result.restored).toEqual(await parseBackup(fixture));
  expect(drive.uploads()).toBe(1);
  const repo = new LibraryRepository(`drive-pilot-test-${crypto.randomUUID()}`);
  try {
    const restored = await repo.importProject(result.restored);
    const resultBackup = await repo.exportProject(restored.id);
    expect(resultBackup.revisions[0].pixels).toEqual(
      result.restored.revisions[0].pixels
    );
    expect(resultBackup.revisions[0].document).toBe(
      result.restored.revisions[0].document
    );
  } finally {
    await repo.close();
    indexedDB.deleteDatabase(repo.databaseName);
  }
});

it("does not duplicate a file after a lost reply or 409", async () => {
  const drive = fakeDrive({ dropCreateReply: true });
  const pilot = await DrivePilot.prepare(drive.permission, fixture);
  await expect(pilot.run()).rejects.toMatchObject({ code: "unknown" });
  expect((await pilot.run()).fileId).toBe("reserved-file");
  expect(drive.uploads()).toBe(1);

  const collision = fakeDrive({ conflictOnCreate: true });
  const retry = await DrivePilot.prepare(collision.permission, fixture);
  expect((await retry.run()).fileId).toBe("reserved-file");
  expect(collision.uploads()).toBe(1);
});

it("rejects shared destinations, mismatched parents and modified downloads", async () => {
  for (const [options, expected, posts] of [
    [{ shared: true }, "destination", 0],
    [{ wrongParent: true }, "conflict", 1],
    [{ corruptDownload: true }, "conflict", 1]
  ] as const) {
    const drive = fakeDrive(options);
    const pilot = await DrivePilot.prepare(drive.permission, fixture);
    await expect(pilot.run()).rejects.toMatchObject({ code: expected });
    expect(drive.uploads()).toBe(posts);
  }
});

it("keeps the provider untouched if access ends before upload; after upload it does not claim completion", async () => {
  const revoked = fakeDrive();
  const pilot = await DrivePilot.prepare(revoked.permission, fixture);
  revoked.revoke();
  await expect(pilot.run()).rejects.toMatchObject({ code: "access" });
  expect(revoked.history).toEqual([]);

  const pending = fakeDrive({ revokeOnPost: true });
  const flight = await DrivePilot.prepare(pending.permission, fixture);
  await expect(flight.run()).rejects.toMatchObject({ code: "unknown" });
  await expect(flight.run()).rejects.toMatchObject({ code: "unknown" });
  expect(pending.uploads()).toBe(1);
});

it("refuses malformed/oversized input and refuses concurrent execution", async () => {
  const drive = fakeDrive();
  await expect(DrivePilot.prepare(drive.permission, {})).rejects.toBeDefined();
  await expect(
    DrivePilot.prepare(drive.permission, "x".repeat(256 * 1024))
  ).rejects.toMatchObject({
    code: "payload"
  });
  expect(drive.history).toEqual([]);
  const pilot = await DrivePilot.prepare(drive.permission, fixture);
  const pending = pilot.run();
  await expect(pilot.run()).rejects.toMatchObject({ code: "busy" });
  await pending;
  expect(drive.uploads()).toBe(1);
});
