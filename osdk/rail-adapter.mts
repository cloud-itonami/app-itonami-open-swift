import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  buildPain001, buildPacs008, parsePacs002, transitionFlow,
  type CreditTransferInput, type FlowStatus, type Pacs002Parsed,
} from "./domain.mts";
import type { SwiftSqliteStore } from "./sqlite-store.mts";
import { reconcileFlowStatus } from "./queries.mts";

// Settlement rail adapters (AWAI-4630). Sandbox rail writes files only.
// Live SWIFTNet rail is strictly fail-closed (ADR-0042 O1/O2/O5).

export const RAIL_GATE = "ADR-0042-O1-O2-O5" as const;
export class RailGateError extends Error {
  readonly requiresOwner = true as const;
  readonly gate = RAIL_GATE;
  constructor(message: string) {
    super(message);
    this.name = "RailGateError";
  }
}
export interface RailDispatchResult {
  rail: string;
  messageId: string;
  uetr: string;
  fileName?: string;
  xml?: string;
}
export interface SwiftRailAdapter {
  readonly railName: string;
  dispatch(input: CreditTransferInput): Promise<RailDispatchResult>;
  ingestAcks(): Promise<Pacs002Parsed[]>;
}

export class LocalFileDropSwiftRailAdapter implements SwiftRailAdapter {
  readonly railName = "local-file-drop-sandbox" as const;
  readonly outboxDir: string;
  readonly inboxDir: string;
  readonly store: SwiftSqliteStore;
  constructor(opts: { outboxDir: string; inboxDir: string; store: SwiftSqliteStore }) {
    this.outboxDir = opts.outboxDir;
    this.inboxDir = opts.inboxDir;
    this.store = opts.store;
  }
  async dispatch(input: CreditTransferInput): Promise<RailDispatchResult> {
    const xml = buildPacs008(input);
    // Validate pain.001 shape too (same subset, both builders share validation).
    buildPain001(input);
    await mkdir(this.outboxDir, { recursive: true });
    const fileName = `${input.messageId}.pacs.008.xml`;
    await writeFile(join(this.outboxDir, fileName), xml, "utf8");
    this.store.putObject("KokyakuSokinMessage", input.uetr, {
      entityId: input.uetr, messageId: input.messageId, uetr: input.uetr,
      senderBicCode: input.debtorBic, receiverBicCode: input.creditorBic,
      amountMinorUnits: input.amountMinorUnits, currencyCode: input.currency,
      status: "dispatched",
    }, "rail-dispatch");
    return { rail: this.railName, messageId: input.messageId, uetr: input.uetr, fileName, xml };
  }
  async ingestAcks(): Promise<Pacs002Parsed[]> {
    await mkdir(this.inboxDir, { recursive: true });
    const names = (await readdir(this.inboxDir)).filter((n) => n.endsWith(".xml")).sort();
    const out: Pacs002Parsed[] = [];
    for (const name of names) {
      const xml = await readFile(join(this.inboxDir, name), "utf8");
      const parsed = parsePacs002(xml);
      out.push(parsed);
      const { flow } = reconcileFlowStatus(this.store, parsed.uetr);
      const current = String(flow?.flowStatus ?? "pending") as FlowStatus;
      const next: FlowStatus = parsed.status === "ACK" ? (canAck(current) ? "settled" : current) : "rejected";
      if (flow && next !== current && canTransitionOrSettle(current, next)) {
        this.store.putObject("KariKawariFlow", String(flow.entityId), { ...flow, flowStatus: next }, parsed.status === "ACK" ? "pacs002-ack" : "pacs002-nack");
      } else if (!flow) {
        this.store.putObject("KariKawariFlow", parsed.uetr, {
          entityId: parsed.uetr, flowReference: parsed.originalMessageId ?? parsed.uetr,
          flowStatus: parsed.status === "ACK" ? "dispatched" : "rejected",
          pacs002Status: parsed.status, pacs002Reason: parsed.reason ?? null,
        }, parsed.status === "ACK" ? "pacs002-ack" : "pacs002-nack");
      } else {
        this.store.putObject("KariKawariFlow", String(flow.entityId), { ...flow, pacs002Status: parsed.status, pacs002Reason: parsed.reason ?? null }, "pacs002-receipt");
      }
    }
    return out;
  }
}
function canAck(current: string): boolean { return current === "dispatched" || current === "approved"; }
function canTransitionOrSettle(from: string, to: string): boolean {
  try { transitionFlow(from as FlowStatus, to as FlowStatus); return true; } catch { return false; }
}

export class LiveSwiftNetRailAdapter implements SwiftRailAdapter {
  readonly railName = "live-swiftnet" as const;
  async dispatch(_input: CreditTransferInput): Promise<RailDispatchResult> {
    throw new RailGateError(`Live SWIFTNet dispatch refused fail-closed (${RAIL_GATE}): requiresOwner=true; no network call attempted`);
  }
  async ingestAcks(): Promise<Pacs002Parsed[]> {
    throw new RailGateError(`Live SWIFTNet ingest refused fail-closed (${RAIL_GATE}): requiresOwner=true; no network call attempted`);
  }
}
