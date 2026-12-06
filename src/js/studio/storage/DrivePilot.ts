import { parseBackup, type ProjectBackup } from "@/studio/library/Schema";
import { sha256 } from "./LocalPreview";

const api = "https://www.googleapis.com/drive/v3/files";
const upload = "https://www.googleapis.com/upload/drive/v3/files";
const mime = "application/json";
const folderMime = "application/vnd.google-apps.folder";
const maximum = 256 * 1024;
const fileFields =
  "id,name,mimeType,parents,trashed,shared,ownedByMe,driveId,size,appProperties";

type Code =
  | "access"
  | "destination"
  | "payload"
  | "busy"
  | "conflict"
  | "remote"
  | "unknown";
export class DrivePilotError extends Error {
  constructor(readonly code: Code) {
    super(code);
  }
}
export type DrivePilotPermission = Readonly<{
  folderId: string;
  // The future auth host must bind these functions to the user's selected folder
  // and driver session. This module never reads or stores OAuth credentials.
  allowed: (folderId: string) => boolean;
  request: (url: string, init: RequestInit) => Promise<Response>;
}>;
export type DrivePilotResult = {
  fileId: string;
  digest: string;
  bytes: number;
  restored: ProjectBackup;
};

function id(value: unknown): string {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,150}$/.test(value)) {
    throw new DrivePilotError("destination");
  }
  return value;
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new DrivePilotError("remote");
  }
  return value as Record<string, unknown>;
}
function privateOwned(metadata: Record<string, unknown>): boolean {
  return (
    metadata.trashed === false &&
    metadata.shared === false &&
    metadata.ownedByMe === true &&
    metadata.driveId === undefined
  );
}
async function readLimited(
  response: Response,
  max: number
): Promise<Uint8Array<ArrayBuffer>> {
  if (Number(response.headers.get("content-length")) > max || !response.body) {
    throw new DrivePilotError("payload");
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) {
        break;
      }
      length += chunk.value.byteLength;
      if (length > max) {
        await reader.cancel();
        throw new DrivePilotError("payload");
      }
      chunks.push(chunk.value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}
async function metadata(response: Response): Promise<Record<string, unknown>> {
  if (!response.ok) {
    throw new DrivePilotError("remote");
  }
  return record(
    JSON.parse(new TextDecoder().decode(await readLimited(response, 16_384)))
  );
}

// One bounded, in-memory pilot operation. The caller must obtain approval for
// this exact folder before invoking run(). Nothing is overwritten or deleted.
export class DrivePilot {
  private readonly folderId: string;
  private readonly fixtureName = "orvalis-drive-pilot.orvalis.json";
  private fileId?: string;
  private active = false;
  private createWasAttempted = false;

  private constructor(
    private readonly permission: DrivePilotPermission,
    private readonly payload: Uint8Array<ArrayBuffer>,
    private readonly digest: string
  ) {
    this.folderId = id(permission.folderId);
  }

  static async prepare(
    permission: DrivePilotPermission,
    fixture: unknown
  ): Promise<DrivePilot> {
    const bytes = new TextEncoder().encode(JSON.stringify(fixture));
    if (bytes.byteLength > maximum) {
      throw new DrivePilotError("payload");
    }
    // Work from immutable supplied bytes, not from a live project reference.
    await parseBackup(JSON.parse(new TextDecoder().decode(bytes)));
    return new DrivePilot(permission, bytes, await sha256(bytes));
  }

  private checkAccess(): void {
    if (!this.permission.allowed(this.folderId)) {
      throw new DrivePilotError(this.createWasAttempted ? "unknown" : "access");
    }
  }

  private async call(url: string, init: RequestInit = {}): Promise<Response> {
    this.checkAccess();
    let response: Response;
    try {
      response = await this.permission.request(url, {
        ...init,
        credentials: "omit",
        redirect: "error",
        cache: "no-store"
      });
    } catch {
      throw new DrivePilotError(this.createWasAttempted ? "unknown" : "remote");
    }
    this.checkAccess();
    if (response.status === 401 || response.status === 403) {
      throw new DrivePilotError(this.createWasAttempted ? "unknown" : "access");
    }
    return response;
  }

  private async checkFolder(): Promise<void> {
    const fields = encodeURIComponent(
      "id,mimeType,trashed,shared,ownedByMe,driveId,capabilities(canAddChildren)"
    );
    const folder = await metadata(
      await this.call(`${api}/${this.folderId}?fields=${fields}`)
    );
    if (
      folder.id !== this.folderId ||
      folder.mimeType !== folderMime ||
      !privateOwned(folder) ||
      record(folder.capabilities).canAddChildren !== true
    ) {
      throw new DrivePilotError("destination");
    }
  }

  private async existing(
    fileId: string
  ): Promise<Record<string, unknown> | undefined> {
    const response = await this.call(
      `${api}/${fileId}?fields=${encodeURIComponent(fileFields)}`
    );
    return response.status === 404 ? undefined : metadata(response);
  }

  private createBody(fileId: string): { body: Blob; headers: HeadersInit } {
    const boundary = `orvalis-${crypto.randomUUID()}`;
    const file = JSON.stringify({
      id: fileId,
      name: this.fixtureName,
      mimeType: mime,
      parents: [this.folderId],
      appProperties: { orvalisPilotSha256: this.digest }
    });
    return {
      body: new Blob([
        `--${boundary}\r\nContent-Type: ${mime}; charset=UTF-8\r\n\r\n${file}\r\n`,
        `--${boundary}\r\nContent-Type: ${mime}\r\n\r\n`,
        this.payload,
        `\r\n--${boundary}--\r\n`
      ]),
      headers: { "Content-Type": `multipart/related; boundary=${boundary}` }
    };
  }

  async run(): Promise<DrivePilotResult> {
    if (this.active) {
      throw new DrivePilotError("busy");
    }
    this.active = true;
    try {
      await this.checkFolder();
      if (!this.fileId) {
        const generated = await metadata(
          await this.call(`${api}/generateIds?count=1&space=drive`)
        );
        this.fileId = id(
          Array.isArray(generated.ids) ? generated.ids[0] : undefined
        );
      }
      const fileId = this.fileId;
      let created = this.createWasAttempted
        ? await this.existing(fileId)
        : undefined;
      if (!created) {
        // Preserve the same pre-generated ID across a lost response or 409.
        this.checkAccess();
        this.createWasAttempted = true;
        const response = await this.call(
          `${upload}?uploadType=multipart&fields=id`,
          { method: "POST", ...this.createBody(fileId) }
        );
        if (!response.ok && response.status !== 409) {
          throw new DrivePilotError("unknown");
        }
        created = await this.existing(fileId);
      }
      if (!created) {
        throw new DrivePilotError("unknown");
      }
      if (
        created.id !== fileId ||
        created.name !== this.fixtureName ||
        created.mimeType !== mime ||
        !privateOwned(created) ||
        !Array.isArray(created.parents) ||
        created.parents.length !== 1 ||
        created.parents[0] !== this.folderId ||
        created.size !== String(this.payload.byteLength) ||
        record(created.appProperties).orvalisPilotSha256 !== this.digest
      ) {
        throw new DrivePilotError("conflict");
      }
      const download = await this.call(`${api}/${fileId}?alt=media`);
      if (!download.ok) {
        throw new DrivePilotError("unknown");
      }
      const recovered = await readLimited(download, this.payload.byteLength);
      if (
        recovered.byteLength !== this.payload.byteLength ||
        (await sha256(recovered)) !== this.digest
      ) {
        throw new DrivePilotError("conflict");
      }
      const restored = await parseBackup(
        JSON.parse(new TextDecoder().decode(recovered))
      );
      this.checkAccess();
      return {
        fileId,
        digest: this.digest,
        bytes: recovered.byteLength,
        restored
      };
    } finally {
      this.active = false;
    }
  }
}
