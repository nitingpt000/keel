import { promises as fs } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";

/**
 * The change ledger (`.lockstep/ledger.json`) — a cumulative record of every file
 * Lockstep owns in a repo, keyed by path. It's how `lockstep upgrade` knows what's safe
 * to re-emit (§4.2, §10): a file in the ledger is Lockstep-managed; its stored hash
 * reveals whether the user has hand-edited it (drift) since it was generated.
 */
export interface LedgerEntry {
  /** sha256 of the file contents Lockstep last wrote. */
  hash: string;
  /** Lockstep version that wrote it. */
  version: string;
  /** Command that produced it, e.g. "create" or "add eslint". */
  command: string;
  /** ISO timestamp of the last write. */
  at: string;
}

export interface Ledger {
  /** The Lockstep version recorded at the last write (the repo's current baseline). */
  version: string;
  entries: Record<string, LedgerEntry>;
}

export const LEDGER_PATH = ".lockstep/ledger.json";

export function sha256(contents: string): string {
  return createHash("sha256").update(contents, "utf8").digest("hex");
}

export async function readLedger(root: string): Promise<Ledger> {
  try {
    const raw = await fs.readFile(path.join(root, LEDGER_PATH), "utf8");
    const parsed = JSON.parse(raw) as Partial<Ledger>;
    return { version: parsed.version ?? "0.0.0", entries: parsed.entries ?? {} };
  } catch {
    return { version: "0.0.0", entries: {} };
  }
}

export async function writeLedger(root: string, ledger: Ledger): Promise<void> {
  const dir = path.join(root, ".lockstep");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(
    path.join(root, LEDGER_PATH),
    JSON.stringify(ledger, null, 2) + "\n",
    "utf8",
  );
}

/** Ownership of a managed path relative to what's on disk and in the ledger. */
export type Ownership =
  | "new" // Lockstep wants it, not in ledger, absent on disk → safe to add
  | "managed-clean" // in ledger, disk matches ledger hash → safe to update
  | "managed-drift" // in ledger, disk edited since generated → protect unless --force
  | "conflict"; // not in ledger but present on disk → user's own file, protect

export function classifyOwnership(
  relPath: string,
  diskContents: string | null,
  ledger: Ledger,
): Ownership {
  const entry = ledger.entries[relPath];
  if (!entry) {
    return diskContents === null ? "new" : "conflict";
  }
  if (diskContents === null) return "new"; // ledgered but deleted by user → re-create
  return sha256(diskContents) === entry.hash ? "managed-clean" : "managed-drift";
}
