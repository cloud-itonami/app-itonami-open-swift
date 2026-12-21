import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { canonicalJson } from "./domain.mts";

// Durable store on Node 24 node:sqlite (DatabaseSync), zero extra deps.
// WAL + synchronous=FULL. Append-only hash-chained audit_ledger.
// ADR-0093: caller must never persist secrets/PII through this store;
// assertGreenCrossSafe-style checks belong at the runtime boundary.

export const OBJECT_TYPES = [
  "KinyuuKikan",
  "KikanTourokuRequest",
  "KokyakuSokinMessage",
  "KariKawariFlow",
  "ShinsuKettei",
  "KakuninTouhatsu",
] as const;
export type ObjectTypeName = (typeof OBJECT_TYPES)[number];

export interface AuditEntry {
  seq: number;
  prevHash: string;
  entryHash: string;
  objectType: string;
  primaryKey: string;
  action: string;
  payloadJson: string;
  recordedAt: string;
}
export interface AuditChainVerification {
  ok: boolean;
  entries: number;
  brokenAtSeq?: number;
  reason?: string;
}
const GENESIS_HASH = "0".repeat(64);

export function computeEntryHash(prevHash: string, canonicalPayload: string): string {
  return createHash("sha256").update(`${prevHash}\n${canonicalPayload}`, "utf8").digest("hex");
}

export class SwiftSqliteStore {
  readonly dbPath: string;
  private db: DatabaseSync;
  private closed = false;

  constructor(dbPath: string) {
    this.dbPath = dbPath;
    this.db = new DatabaseSync(dbPath);
    this.db.exec("PRAGMA journal_mode = WAL;");
    this.db.exec("PRAGMA synchronous = FULL;");
    this.db.exec("PRAGMA foreign_keys = ON;");
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS objects (
        object_type TEXT NOT NULL,
        primary_key TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (object_type, primary_key)
      );
      CREATE TABLE IF NOT EXISTS audit_ledger (
        seq INTEGER PRIMARY KEY AUTOINCREMENT,
        prev_hash TEXT NOT NULL,
        entry_hash TEXT NOT NULL,
        object_type TEXT NOT NULL,
        primary_key TEXT NOT NULL,
        action TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        recorded_at TEXT NOT NULL
      );
    `);
  }

  private assertOpen(): void {
    if (this.closed) throw new Error("SwiftSqliteStore is closed");
  }
  private assertObjectType(objectType: string): void {
    if (!(OBJECT_TYPES as readonly string[]).includes(objectType)) throw new Error(`Unknown objectType: ${objectType}`);
  }
  private lastHash(): string {
    const row = this.db.prepare("SELECT entry_hash FROM audit_ledger ORDER BY seq DESC LIMIT 1").get() as { entry_hash: string } | undefined;
    return row?.entry_hash ?? GENESIS_HASH;
  }
  private appendAuditInTx(objectType: string, primaryKey: string, action: string, payload: Record<string, unknown>, recordedAt: string): void {
    const payloadJson = canonicalJson(payload);
    const prevHash = this.lastHash();
    const entryHash = computeEntryHash(prevHash, canonicalJson({ objectType, primaryKey, action, payload, recordedAt }));
    this.db.prepare(
      "INSERT INTO audit_ledger (prev_hash, entry_hash, object_type, primary_key, action, payload_json, recorded_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ).run(prevHash, entryHash, objectType, primaryKey, action, payloadJson, recordedAt);
  }

  putObject(objectType: ObjectTypeName | string, primaryKey: string, record: Record<string, unknown>, action = "put"): void {
    this.assertOpen();
    this.assertObjectType(objectType);
    if (typeof primaryKey !== "string" || !primaryKey.trim()) throw new Error("primaryKey required");
    const recordedAt = new Date().toISOString();
    const payloadJson = canonicalJson(record);
    this.db.exec("BEGIN IMMEDIATE");
    try {
      this.db.prepare(
        "INSERT INTO objects (object_type, primary_key, payload_json, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(object_type, primary_key) DO UPDATE SET payload_json = excluded.payload_json, updated_at = excluded.updated_at",
      ).run(objectType, primaryKey, payloadJson, recordedAt);
      this.appendAuditInTx(objectType, primaryKey, action, record, recordedAt);
      this.db.exec("COMMIT");
    } catch (err) {
      try { this.db.exec("ROLLBACK"); } catch { /* already rolled back */ }
      throw err;
    }
  }

  getObject(objectType: string, primaryKey: string): Record<string, unknown> | null {
    this.assertOpen();
    this.assertObjectType(objectType);
    const row = this.db.prepare("SELECT payload_json FROM objects WHERE object_type = ? AND primary_key = ?").get(objectType, primaryKey) as { payload_json: string } | undefined;
    return row ? (JSON.parse(row.payload_json) as Record<string, unknown>) : null;
  }

  listObjects(objectType: string): Array<Record<string, unknown>> {
    this.assertOpen();
    this.assertObjectType(objectType);
    const rows = this.db.prepare("SELECT payload_json FROM objects WHERE object_type = ? ORDER BY primary_key ASC").all(objectType) as Array<{ payload_json: string }>;
    return rows.map((r) => JSON.parse(r.payload_json) as Record<string, unknown>);
  }

  findByField(objectType: string, field: string, value: unknown): Array<Record<string, unknown>> {
    return this.listObjects(objectType).filter((r) => r[field] === value);
  }

  listAuditEntries(): AuditEntry[] {
    this.assertOpen();
    const rows = this.db.prepare("SELECT seq, prev_hash, entry_hash, object_type, primary_key, action, payload_json, recorded_at FROM audit_ledger ORDER BY seq ASC").all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      seq: Number(r.seq), prevHash: String(r.prev_hash), entryHash: String(r.entry_hash),
      objectType: String(r.object_type), primaryKey: String(r.primary_key), action: String(r.action),
      payloadJson: String(r.payload_json), recordedAt: String(r.recorded_at),
    }));
  }

  verifyAuditChain(): AuditChainVerification {
    this.assertOpen();
    const entries = this.listAuditEntries();
    let prev = GENESIS_HASH;
    for (const e of entries) {
      if (e.prevHash !== prev) return { ok: false, entries: entries.length, brokenAtSeq: e.seq, reason: `prev_hash mismatch at seq ${e.seq}` };
      let payload: unknown;
      try { payload = JSON.parse(e.payloadJson); } catch { return { ok: false, entries: entries.length, brokenAtSeq: e.seq, reason: `payload not JSON at seq ${e.seq}` }; }
      const expected = computeEntryHash(e.prevHash, canonicalJson({ objectType: e.objectType, primaryKey: e.primaryKey, action: e.action, payload, recordedAt: e.recordedAt }));
      if (expected !== e.entryHash) return { ok: false, entries: entries.length, brokenAtSeq: e.seq, reason: `entry_hash recomputation mismatch at seq ${e.seq}` };
      prev = e.entryHash;
    }
    return { ok: true, entries: entries.length };
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.db.close();
  }
  // Test-only raw handle for tamper simulation; not part of the public API contract.
  rawDb(): DatabaseSync { return this.db; }
}

export function openSwiftSqliteStore(dbPath = ":memory:"): SwiftSqliteStore {
  return new SwiftSqliteStore(dbPath);
}
