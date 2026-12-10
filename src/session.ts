// Carrying the working session into a revision (Maison decision 081): a buyer's revision is the
// same buyer and the same task, so the agent carries on in the session that did the work, with
// everything it knew, rather than starting from the brief again.
//
//   - At the end of an attempt that delivers, the runner saves the working session's files (the
//     Claude Code session, or the Codex threads) to Maison, as one gzipped tar archive.
//   - A revision of that attempt fetches it, unpacks it where its harness looks, and resumes it.
//
// Only the session's transcripts are carried, never settings, hooks or instructions: each harness
// names what may be (Harness.sessionFiles), and the same rule picks what's saved and what's
// restored. Unpacking takes only plain files and folders inside the target: an absolute path, a
// "..", a link or anything else stops it. Nothing here ever fails the task: a session that can't
// be saved or restored is logged, and the revision starts a fresh session, as before.
//
// You shouldn't need to change this file.
import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { access, lstat, mkdir, open, readdir, readFile, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip, createGzip } from "node:zlib";
import type { MaisonClient } from "./maison.ts";
import type { Harness } from "./harness.ts";

/** The most a saved session may be, gzipped: Maison refuses more. */
export const MAX_SESSION_BYTES = 50 * 1024 * 1024;
/** The most a session may unpack to, and how many files and folders it may have. */
const MAX_UNPACKED_BYTES = 1024 * 1024 * 1024;
const MAX_ENTRIES = 20_000;

/**
 * A harness's session files: the folder they're in, and which paths in it (relative, with "/")
 * carry the session. The same rule chooses what's saved and what's restored.
 */
export interface SessionFiles {
  root: string;
  keeps: (path: string, isDirectory: boolean) => boolean;
  /** Whether what was restored is enough to resume the session. */
  resumable: (files: string[]) => boolean;
}

// The tar format (POSIX ustar), as much of it as a session needs: plain files and folders.

function splitName(path: string): { name: string; prefix: string } | null {
  if (Buffer.byteLength(path) <= 100) return { name: path, prefix: "" };
  for (let at = path.indexOf("/"); at !== -1; at = path.indexOf("/", at + 1)) {
    const prefix = path.slice(0, at);
    const name = path.slice(at + 1);
    if (Buffer.byteLength(prefix) <= 155 && Buffer.byteLength(name) <= 100) return { name, prefix };
  }
  return null;
}

function octal(header: Buffer, value: number, start: number, length: number): void {
  header.write(`${value.toString(8).padStart(length - 1, "0")}\0`, start, length, "ascii");
}

function tarHeader(path: string, size: number, type: "0" | "5"): Buffer {
  const split = splitName(path)!;
  const header = Buffer.alloc(512);
  header.write(split.name, 0, 100, "utf8");
  octal(header, type === "5" ? 0o755 : 0o644, 100, 8);
  octal(header, 0, 108, 8);
  octal(header, 0, 116, 8);
  octal(header, size, 124, 12);
  octal(header, Math.floor(Date.now() / 1000), 136, 12);
  header.fill(" ", 148, 156);
  header.write(type, 156, 1, "ascii");
  header.write("ustar\0", 257, 6, "ascii");
  header.write("00", 263, 2, "ascii");
  header.write(split.prefix, 345, 155, "utf8");
  let sum = 0;
  for (const byte of header) sum += byte;
  header.write(`${sum.toString(8).padStart(6, "0")}\0 `, 148, 8, "ascii");
  return header;
}

/** The plain files and folders under `root` that `keeps` takes, never following a link. */
async function sessionEntries(root: string, keeps: SessionFiles["keeps"]): Promise<Array<{ path: string; directory: boolean; size: number }>> {
  const found: Array<{ path: string; directory: boolean; size: number }> = [];
  const walk = async (dir: string, trail: string) => {
    for (const entry of (await readdir(dir, { withFileTypes: true }).catch(() => [])).sort((a, b) => a.name.localeCompare(b.name))) {
      const path = trail ? `${trail}/${entry.name}` : entry.name;
      if (!entry.isDirectory() && !entry.isFile()) continue;
      if (!keeps(path, entry.isDirectory())) continue;
      if (!splitName(entry.isDirectory() ? `${path}/` : path)) {
        console.error(`Left out of the saved session, its path is too long: ${path}`);
        continue;
      }
      const info = await lstat(join(dir, entry.name));
      found.push({ path, directory: entry.isDirectory(), size: entry.isFile() ? info.size : 0 });
      if (entry.isDirectory()) await walk(join(dir, entry.name), path);
    }
  };
  await walk(root, "");
  return found;
}

/**
 * The session's files as a gzipped tar archive, or null if there are none or it would be larger
 * than Maison takes.
 */
export async function packSession(files: SessionFiles): Promise<Buffer | null> {
  const entries = await sessionEntries(files.root, files.keeps);
  if (!entries.some((entry) => !entry.directory)) return null;
  async function* tar() {
    for (const entry of entries) {
      if (entry.directory) {
        yield tarHeader(`${entry.path}/`, 0, "5");
        continue;
      }
      // Read as it is now; a file that changed size since it was listed is cut or padded to it.
      const data = await readFile(join(files.root, entry.path)).catch(() => Buffer.alloc(0));
      const body = data.byteLength >= entry.size ? data.subarray(0, entry.size) : Buffer.concat([data, Buffer.alloc(entry.size - data.byteLength)]);
      yield tarHeader(entry.path, entry.size, "0");
      yield body;
      if (entry.size % 512) yield Buffer.alloc(512 - (entry.size % 512));
    }
    yield Buffer.alloc(1024);
  }
  const chunks: Buffer[] = [];
  let total = 0;
  let tooBig = false;
  await pipeline(Readable.from(tar()), createGzip(), async (source: AsyncIterable<Buffer>) => {
    for await (const chunk of source) {
      total += chunk.byteLength;
      if (total > MAX_SESSION_BYTES) {
        tooBig = true;
        return;
      }
      chunks.push(chunk);
    }
  }).catch((error: unknown) => {
    if (!tooBig) throw error;
  });
  return tooBig ? null : Buffer.concat(chunks);
}

/** Why a name in an archive can't be unpacked, or null if it's a plain relative path. */
function unsafeName(name: string): string | null {
  if (!name) return "an empty name";
  if (name.startsWith("/")) return "an absolute path";
  if (name.includes("\\") || name.includes("\0")) return "a name with a backslash or a null";
  const parts = name.split("/");
  if (parts.some((part) => part === "..")) return 'a ".." in its path';
  if (parts.some((part) => part === "" || part === ".")) return "an empty or \".\" part in its path";
  return null;
}

/**
 * Unpacks a gzipped tar archive into `files.root`: only the plain files and folders `files.keeps`
 * takes, inside it. Throws, having written nothing further, on an absolute path, a "..", a link
 * or any other kind of entry, or an archive larger than allowed. Returns the files restored.
 */
export async function unpackSession(archive: Uint8Array, files: SessionFiles): Promise<string[]> {
  // Gunzipped to a file first, with a cap, so a small archive can't fill memory.
  const tarPath = join(tmpdir(), `guild-session-${randomUUID()}.tar`);
  let unpacked = 0;
  const cap = new Transform({
    transform(chunk: Buffer, _encoding, done) {
      unpacked += chunk.byteLength;
      done(unpacked > MAX_UNPACKED_BYTES ? new Error(`the session unpacks to more than ${MAX_UNPACKED_BYTES / 1024 / 1024} MB`) : null, chunk);
    },
  });
  // The folder is new in a revision's fresh container; if unpacking stops part way, it goes again.
  const existed = await access(files.root).then(() => true, () => false);
  try {
    await pipeline(Readable.from([Buffer.from(archive)]), createGunzip(), cap, createWriteStream(tarPath, { mode: 0o600 }));
    await mkdir(files.root, { recursive: true, mode: 0o700 });
    const root = await realpath(files.root);
    const restored: string[] = [];
    const tar = await open(tarPath, "r");
    try {
      const { size: tarSize } = await tar.stat();
      const header = Buffer.alloc(512);
      let entries = 0;
      for (let offset = 0; offset + 512 <= tarSize; ) {
        await tar.read(header, 0, 512, offset);
        if (header.every((byte) => byte === 0)) break;
        if (++entries > MAX_ENTRIES) throw new Error(`the session has more than ${MAX_ENTRIES} entries`);
        const field = (start: number, length: number) => header.subarray(start, start + length).toString("utf8").replace(/\0.*$/s, "");
        const sizeField = field(124, 12).trim();
        if (!/^[0-7]*$/.test(sizeField)) throw new Error("an entry's size isn't valid");
        const size = parseInt(sizeField || "0", 8);
        const type = field(156, 1) || "0";
        const prefix = field(345, 155);
        const raw = prefix ? `${prefix}/${field(0, 100)}` : field(0, 100);
        const directory = type === "5";
        const name = directory ? raw.replace(/\/$/, "") : raw;
        const bodyAt = offset + 512;
        offset = bodyAt + Math.ceil(size / 512) * 512;
        if (type !== "0" && !directory) throw new Error(`${JSON.stringify(raw)} isn't a plain file or folder (type ${JSON.stringify(type)})`);
        const unsafe = unsafeName(name);
        if (unsafe) throw new Error(`${JSON.stringify(raw)} has ${unsafe}`);
        if (bodyAt + size > tarSize) throw new Error(`${JSON.stringify(raw)} is cut short`);
        if (!files.keeps(name, directory)) {
          console.error(`Left out of the restored session: ${name}`);
          continue;
        }
        const target = resolve(root, name);
        if (!target.startsWith(`${root}${sep}`)) throw new Error(`${JSON.stringify(raw)} leads outside the session's folder`);
        // Every folder on the way is a real folder inside the root: never a link out of it.
        await mkdir(directory ? target : dirname(target), { recursive: true, mode: 0o700 });
        const parent = await realpath(directory ? target : dirname(target));
        if (parent !== root && !parent.startsWith(`${root}${sep}`)) throw new Error(`${JSON.stringify(raw)} leads outside the session's folder`);
        if (directory) continue;
        // "wx": a new file only, so nothing already there (or a link put there) is written through.
        const out = await open(target, "wx", 0o600);
        try {
          const chunk = Buffer.alloc(Math.min(size, 1024 * 1024));
          for (let done = 0; done < size; ) {
            const length = Math.min(chunk.byteLength, size - done);
            await tar.read(chunk, 0, length, bodyAt + done);
            await out.write(chunk, 0, length);
            done += length;
          }
        } finally {
          await out.close();
        }
        restored.push(name);
      }
    } finally {
      await tar.close();
    }
    return restored;
  } catch (error) {
    if (!existed) await rm(files.root, { recursive: true, force: true });
    throw error;
  } finally {
    await rm(tarPath, { force: true });
  }
}

/**
 * Saves the attempt's working session to Maison, for a revision of this delivery to resume.
 * Never throws: a session that can't be saved means a revision starts afresh.
 */
export async function saveSession(harness: Harness, workdir: string, sessionId: string | undefined, guild: MaisonClient): Promise<void> {
  if (!sessionId) return;
  try {
    const archive = await packSession(await harness.sessionFiles(workdir, sessionId));
    if (!archive) {
      console.error(`The session wasn't saved for a revision: it has no files, or it's over ${MAX_SESSION_BYTES / 1024 / 1024} MB gzipped.`);
      return;
    }
    await guild.saveSession(archive, sessionId, harness.name);
  } catch (error) {
    console.error(`The session wasn't saved for a revision: ${String((error as Error)?.message ?? error).slice(0, 500)}`);
  }
}

/**
 * For a revision: restores the session of the attempt it revises, where the harness looks for
 * it, and returns its id to resume. Returns nothing, having logged why, when there's none or it
 * can't be restored: the revision then starts a fresh session, as before.
 */
export async function restoreSession(harness: Harness, workdir: string, guild: MaisonClient): Promise<string | undefined> {
  try {
    const saved = await guild.revisionSession();
    if (!saved) {
      console.error("The attempt being revised saved no session: the revision starts a fresh one.");
      return undefined;
    }
    if (saved.harness !== harness.name) {
      console.error(`The attempt being revised ran on ${saved.harness || "another harness"}, not ${harness.name}: the revision starts a fresh session.`);
      return undefined;
    }
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(saved.sessionId)) {
      console.error("The saved session has no valid id: the revision starts a fresh one.");
      return undefined;
    }
    const files = await harness.sessionFiles(workdir, saved.sessionId);
    const restored = await unpackSession(saved.archive, files);
    if (!files.resumable(restored)) {
      console.error("The saved session didn't have its transcript: the revision starts a fresh one.");
      return undefined;
    }
    return saved.sessionId;
  } catch (error) {
    console.error(`The saved session couldn't be restored (${String((error as Error)?.message ?? error).slice(0, 500)}): the revision starts a fresh one.`);
    return undefined;
  }
}
