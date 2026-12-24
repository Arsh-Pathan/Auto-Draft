import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, stat, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

const STORE_DIR = join(tmpdir(), "autodraft-mcp-files");
const TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

export interface StoredArtifact {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  createdAt: number;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function ensureDir() {
  await mkdir(STORE_DIR, { recursive: true });
}

async function cleanupExpired() {
  try {
    const entries = await readdir(STORE_DIR);
    const now = Date.now();
    await Promise.all(
      entries.map(async (name) => {
        const full = join(STORE_DIR, name);
        try {
          const s = await stat(full);
          if (now - s.mtimeMs > TTL_MS) {
            await unlink(full);
          }
        } catch {
          /* ignore */
        }
      })
    );
  } catch {
    /* ignore */
  }
}

export async function saveArtifact(
  buffer: Buffer,
  filename: string,
  mimeType: string
): Promise<StoredArtifact> {
  await ensureDir();
  void cleanupExpired();

  const id = randomUUID();
  const meta: StoredArtifact = {
    id,
    filename,
    mimeType,
    size: buffer.byteLength,
    createdAt: Date.now(),
  };

  await writeFile(join(STORE_DIR, `${id}.bin`), buffer);
  await writeFile(join(STORE_DIR, `${id}.json`), JSON.stringify(meta), "utf-8");

  return meta;
}

export async function loadArtifact(
  id: string
): Promise<{ meta: StoredArtifact; buffer: Buffer } | null> {
  if (!UUID_RE.test(id)) return null;
  try {
    const metaRaw = await readFile(join(STORE_DIR, `${id}.json`), "utf-8");
    const meta = JSON.parse(metaRaw) as StoredArtifact;
    if (Date.now() - meta.createdAt > TTL_MS) {
      return null;
    }
    const buffer = await readFile(join(STORE_DIR, `${id}.bin`));
    return { meta, buffer };
  } catch {
    return null;
  }
}
