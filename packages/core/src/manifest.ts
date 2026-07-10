import { promises as fs } from "node:fs";
import path from "node:path";
import { readLedger, writeLedger, sha256, type Ledger } from "./ledger.js";

export type ChangeKind = "create" | "overwrite" | "skip" | "delete";

export interface PlannedChange {
  kind: ChangeKind;
  /** Repo-relative path. */
  path: string;
  /** File contents for create/overwrite. */
  contents?: string;
  /** Human note shown in --dry-run output. */
  note?: string;
  /**
   * Produced by a deep JSON merge (mergeJson), so re-applying is non-destructive
   * even if the user edited the file. `lockstep upgrade` applies these regardless of
   * drift, since a merge preserves user additions.
   */
  mergeSafe?: boolean;
}

export interface ManifestRecord {
  generatedBy: string;
  /** ISO timestamp, stamped by the caller (core stays deterministic/clock-free). */
  at: string;
  command: string;
  changes: Array<Omit<PlannedChange, "contents">>;
}

/**
 * Collects planned file changes so a command can be previewed (`--dry-run`),
 * applied atomically, and logged to `.lockstep/manifest.json` for `lockstep upgrade`
 * diffing and rollback (§4.2).
 */
export class ChangeManifest {
  private changes: PlannedChange[] = [];

  constructor(
    readonly root: string,
    readonly generatedBy: string,
  ) {}

  /** Queue a file write. Marks `skip` if identical content already on disk. */
  async write(relPath: string, contents: string, note?: string): Promise<void> {
    const abs = path.join(this.root, relPath);
    let kind: ChangeKind = "create";
    try {
      const existing = await fs.readFile(abs, "utf8");
      kind = existing === contents ? "skip" : "overwrite";
    } catch {
      kind = "create";
    }
    this.changes.push({ kind, path: relPath, contents, note });
  }

  /**
   * Deep-merge a patch into an existing JSON file (e.g. add deps/scripts to
   * package.json) — the typed, mergeable edit the §4.2 modifier system needs.
   * Bases the merge on the latest queued content for the path if another
   * capability already touched it this run, else the on-disk file, else `{}`.
   */
  async mergeJson(relPath: string, patch: Record<string, unknown>, note?: string): Promise<void> {
    const base = await this.latestJson(relPath);
    const merged = deepMergeJson(base, patch);
    // Replace any prior queued write for this path so we don't double-apply.
    this.changes = this.changes.filter((c) => c.path !== relPath);
    await this.write(relPath, JSON.stringify(merged, null, 2) + "\n", note);
    const last = this.changes[this.changes.length - 1];
    if (last) last.mergeSafe = true;
  }

  private async latestJson(relPath: string): Promise<Record<string, unknown>> {
    for (let i = this.changes.length - 1; i >= 0; i--) {
      const c = this.changes[i]!;
      if (c.path === relPath && c.contents !== undefined) {
        try {
          return JSON.parse(c.contents) as Record<string, unknown>;
        } catch {
          return {};
        }
      }
    }
    try {
      return JSON.parse(await fs.readFile(path.join(this.root, relPath), "utf8")) as Record<
        string,
        unknown
      >;
    } catch {
      return {};
    }
  }

  queueDelete(relPath: string, note?: string): void {
    this.changes.push({ kind: "delete", path: relPath, note });
  }

  get planned(): readonly PlannedChange[] {
    return this.changes;
  }

  /** Keep only the changes matching the predicate (used by `lockstep upgrade` to
   * drop changes to user-owned or hand-edited files). */
  retain(pred: (change: PlannedChange) => boolean): void {
    this.changes = this.changes.filter(pred);
  }

  summary(): { create: number; overwrite: number; skip: number; delete: number } {
    const s = { create: 0, overwrite: 0, skip: 0, delete: 0 };
    for (const c of this.changes) s[c.kind]++;
    return s;
  }

  /** Apply all queued changes. Skips no-op writes. */
  async apply(): Promise<void> {
    for (const change of this.changes) {
      const abs = path.join(this.root, change.path);
      if (change.kind === "delete") {
        await fs.rm(abs, { force: true });
        continue;
      }
      if (change.kind === "skip") continue;
      await fs.mkdir(path.dirname(abs), { recursive: true });
      await fs.writeFile(abs, change.contents ?? "", "utf8");
    }
  }

  /**
   * Update the cumulative ledger (`.lockstep/ledger.json`) after applying: record a
   * hash for every file Lockstep wrote, drop deleted paths, and stamp the version.
   * This is what lets `lockstep upgrade` distinguish managed files from user files.
   */
  async recordLedger(version: string, command: string, at: string): Promise<Ledger> {
    const ledger = await readLedger(this.root);
    ledger.version = version;
    for (const change of this.changes) {
      if (change.kind === "delete") {
        delete ledger.entries[change.path];
      } else if (change.contents !== undefined) {
        ledger.entries[change.path] = {
          hash: sha256(change.contents),
          version,
          command,
          at,
        };
      }
    }
    await writeLedger(this.root, ledger);
    return ledger;
  }

  /** Persist a redacted record (no file bodies) for upgrade/rollback tooling. */
  async record(command: string, at: string): Promise<void> {
    const rec: ManifestRecord = {
      generatedBy: this.generatedBy,
      at,
      command,
      changes: this.changes.map(({ contents: _contents, ...rest }) => rest),
    };
    const dir = path.join(this.root, ".lockstep");
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(
      path.join(dir, "manifest.json"),
      JSON.stringify(rec, null, 2) + "\n",
      "utf8",
    );
  }
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Recursive object merge; arrays are unioned (deduped), scalars overwrite. */
function deepMergeJson(
  base: Record<string, unknown>,
  patch: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(patch)) {
    const existing = out[k];
    if (isObj(existing) && isObj(v)) {
      out[k] = deepMergeJson(existing, v);
    } else if (Array.isArray(existing) && Array.isArray(v)) {
      out[k] = [...new Set([...existing, ...v])];
    } else {
      out[k] = v;
    }
  }
  return out;
}
