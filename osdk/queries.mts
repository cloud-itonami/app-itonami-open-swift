import type { SwiftSqliteStore } from "./sqlite-store.mts";
import { bicCountry, isValidBic } from "./domain.mts";
import type { AuditChainVerification as StoreAudit } from "./sqlite-store.mts";
export type { AuditChainVerification } from "./sqlite-store.mts";

// Read-only query Functions (AWAI-4630). @osdk/maker 0.95 function discovery
// requires @foundry/functions-typescript-osdk-discovery which is not a
// dependency of this package, so defineQuery cannot be cleanly supported.
// These typed read-only Functions are exported from runtime.mts honestly
// as local-inprocess Functions; they never mutate the store.

export function getInstitutionByBic(store: SwiftSqliteStore, bic: string): Record<string, unknown> | null {
  if (!isValidBic(bic)) return null;
  const byPk = store.getObject("KinyuuKikan", bic);
  if (byPk) return byPk;
  const found = store.findByField("KinyuuKikan", "bicCode", bic);
  return found[0] ?? null;
}

export function listPendingTransfers(store: SwiftSqliteStore): Array<Record<string, unknown>> {
  const flows = store.listObjects("KariKawariFlow");
  return flows.filter((f) => {
    const s = String(f.flowStatus ?? f.status ?? "");
    return s === "pending" || s === "screened" || s === "approved" || s === "dispatched";
  });
}

export function reconcileFlowStatus(store: SwiftSqliteStore, uetrOrFlowRef: string): { flow: Record<string, unknown> | null; kakunin: Record<string, unknown> | null } {
  const flows = store.listObjects("KariKawariFlow");
  const flow = flows.find((f) => f.entityId === uetrOrFlowRef || f.flowReference === uetrOrFlowRef || f.uetr === uetrOrFlowRef) ?? null;
  const kakuninAll = store.listObjects("KakuninTouhatsu");
  const kakunin = kakuninAll.find((k) => k.entityId === uetrOrFlowRef || k.instructionReference === uetrOrFlowRef || k.uetr === uetrOrFlowRef) ?? null;
  return { flow, kakunin };
}

export function verifyAuditChain(store: SwiftSqliteStore): StoreAudit {
  return store.verifyAuditChain();
}

export function institutionCountryFromBic(bic: string): string | null {
  return isValidBic(bic) ? bicCountry(bic) : null;
}
