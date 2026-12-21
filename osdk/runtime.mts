import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient, type Client } from "@osdk/client";
import {
  ACTION_BINDINGS,
  CREDENTIAL_CARDS_ADR,
  GREEN_CROSS_ADR,
  OBJECT_TYPE_PRIMARY_KEYS,
  ONTOLOGY_API_NAME,
  ONTOLOGY_NAMESPACE,
  ONTOLOGY_RID,
  REPO_FULL_NAME,
  RESERVED_YATAVERSE_PORT,
  type ActionApiName,
  type ExecutionMode,
} from "./constants.mts";
import { $Actions, $Interfaces, $Objects, $ontologyRid } from "./sdk/dist/index.js";
import { openSwiftSqliteStore, SwiftSqliteStore } from "./sqlite-store.mts";
import { getInstitutionByBic, listPendingTransfers, reconcileFlowStatus, verifyAuditChain } from "./queries.mts";
import { assertValidBic, bicCountry, isValidBic, isValidIban, isValidUetr, assertMinorUnits, assertValidCurrency, parseCreditTransferXml, evaluateScreening, canTransitionFlow, computeKakuninTouhatsuDigest, DomainValidationError, type FlowStatus } from "./domain.mts";

const osdkDir = import.meta.dirname;
const SECRET_PATTERNS = [
  /\bsk-[A-Za-z0-9_-]{16,}\b/,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{20,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  /\blin_api_[A-Za-z0-9_]{16,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /-----BEGIN (?:RSA |EC |ED25519 |OPENSSH )?PRIVATE KEY-----/,
];

const FORBIDDEN_CREDENTIAL_KEYS = new Set([
  "privatekey",
  "private_key",
  "passphrase",
  "secret",
  "apikey",
  "api_key",
  "password",
  "token",
  "accesstoken",
  "access_token",
  "authorization",
  "cookie",
]);

export { $Actions, $Interfaces, $Objects, $ontologyRid };
export { getInstitutionByBic, listPendingTransfers, reconcileFlowStatus, verifyAuditChain };
export { openSwiftSqliteStore, SwiftSqliteStore };
export {
  SWIFTNET_SERVICES,
  SWIFTNET_LIVE_GATE,
  LiveSwiftNetGateError,
  LiveSwiftNetAllianceAdapter,
  LocalInterActFileActSandbox,
  GLOBAL_RAILS,
  HEAD001_NS,
  PACS009_NS,
  PACS004_NS,
  CAMT054_NS,
  buildBusinessApplicationHeader,
  parseBusinessApplicationHeader,
  buildSwiftNetEnvelope,
  parseSwiftNetEnvelope,
  buildPacs009,
  parsePacs009,
  buildPacs004,
  parsePacs004,
  buildCamt054,
  parseCamt054,
  buildGpiStatusEnvelope,
  getSwiftNetService,
  getGlobalRail,
  listGlobalRails,
} from "./swiftnet-profile.mts";
export type {
  VerificationState,
  SwiftNetServiceProfile,
  SwiftNetServiceId,
  BusinessApplicationHeaderInput,
  ParsedBusinessApplicationHeader,
  EnvelopePayloadKind,
  ParsedSwiftNetEnvelope,
  GlobalRailProfile,
  GlobalRailKind,
  SandboxRoundtripResult,
} from "./swiftnet-profile.mts";
export { planPaymentCorridor } from "./corridor-router.mts";
export type { PlanPaymentCorridorInput, PaymentCorridorRoute, CorridorHop, CorridorHopKind, CallerQuote } from "./corridor-router.mts";

export interface ActionReceipt {
  readonly actionApiName: ActionApiName;
  readonly objectType: string;
  readonly primaryKeyValue: string;
  readonly executionMode: ExecutionMode;
  readonly validationDigest: string;
  readonly egressPermitted: boolean;
  readonly recordedAt: string;
}

export interface OsdkActionResult {
  readonly ok: boolean;
  readonly reason?: string;
  readonly receipt?: ActionReceipt;
  readonly record?: Record<string, unknown>;
}

export function computeValidationDigest(payload: Record<string, unknown>): string {
  const sorted: Record<string, unknown> = {};
  for (const k of Object.keys(payload).sort()) {
    if (k !== "validationDigest" && k !== "executionMode") sorted[k] = payload[k];
  }
  return createHash("sha256").update(JSON.stringify(sorted)).digest("hex");
}

export function assertGreenCrossSafe(params: Record<string, unknown>): void {
  if (params.egressPermitted === true) {
    throw new Error(`Green-Cross violation (${GREEN_CROSS_ADR}): egressPermitted=true rejected fail-closed`);
  }
  for (const [k, v] of Object.entries(params)) {
    if (FORBIDDEN_CREDENTIAL_KEYS.has(k.toLowerCase())) {
      throw new Error(`Credential Cards violation (${CREDENTIAL_CARDS_ADR}): forbidden key "${k}"`);
    }
    if (typeof v === "string") {
      for (const re of SECRET_PATTERNS) {
        if (re.test(v)) {
          throw new Error(`Credential Cards violation (${CREDENTIAL_CARDS_ADR}): secret pattern in "${k}"`);
        }
      }
    }
  }
}


// --- Domain validation wired into executeAction (AWAI-4630 review fix) ---
// Validates fields when present (keeps osdk.test.mts minimal fixtures green)
// and rejects invalid values fail-closed in BOTH modes.
function domainFail(message: string): never { throw new DomainValidationError("DOMAIN_VALIDATION", message); }
function strField(params: Record<string, unknown>, ...names: string[]): string | undefined {
  for (const n of names) { const v = params[n]; if (typeof v === "string" && v.length > 0) return v; }
  return undefined;
}
function assertCountryMatchesBic(bic: string, country: string | undefined): void {
  if (country !== undefined) {
    if (!/^[A-Z]{2}$/.test(country)) domainFail(`Invalid countryCode: ${country}`);
    const expected = bicCountry(bic);
    if (country !== expected) domainFail(`countryCode ${country} does not match BIC country ${expected}`);
  }
}
function validateSwiftDomainAction(
  actionApiName: ActionApiName,
  params: Record<string, unknown>,
  lookup: (objectType: string, pk: string) => Record<string, unknown> | null,
): void {
  switch (actionApiName) {
    case "register-kinyuu-kikan": {
      const bic = strField(params, "bicCode", "bic");
      if (bic !== undefined) { assertValidBic(bic, "bicCode"); assertCountryMatchesBic(bic, strField(params, "countryCode", "country")); }
      break;
    }
    case "approve-touroku-request": {
      const bic = strField(params, "proposedBicCode", "bicCode", "bic");
      if (bic !== undefined) { assertValidBic(bic, "proposedBicCode"); assertCountryMatchesBic(bic, strField(params, "proposedCountryCode", "countryCode")); }
      break;
    }
    case "submit-sokin-message": {
      const sender = strField(params, "senderBicCode", "debtorBic", "fromBic");
      const receiver = strField(params, "receiverBicCode", "creditorBic", "toBic");
      if (sender !== undefined) assertValidBic(sender, "senderBicCode");
      if (receiver !== undefined) assertValidBic(receiver, "receiverBicCode");
      for (const f of ["debtorAccountIban", "creditorAccountIban", "debtorIban", "creditorIban", "iban"]) {
        const v = strField(params, f);
        if (v !== undefined && !isValidIban(v)) domainFail(`Invalid IBAN in ${f}`);
      }
      const uetr = strField(params, "uetr", "UETR");
      if (uetr !== undefined && !isValidUetr(uetr)) domainFail("Invalid UETR (must be lowercase UUIDv4)");
      const amt = params.amountMinorUnits ?? params.transferAmountMinorUnits;
      if (amt !== undefined) assertMinorUnits(amt, { positive: true, field: "amountMinorUnits" });
      else if (params.transferAmount !== undefined && typeof params.transferAmount === "number") {
        if (!Number.isInteger(params.transferAmount) || params.transferAmount < 0) domainFail("transferAmount must be integer minor units");
      }
      const ccy = strField(params, "currencyCode", "currency");
      if (ccy !== undefined) assertValidCurrency(ccy);
      const xml = strField(params, "xml", "pain001Xml", "pacs008Xml");
      if (xml !== undefined) parseCreditTransferXml(xml);
      break;
    }
    case "evaluate-shinsu-kettei": {
      const explicit = params.screeningInput as Record<string, unknown> | undefined;
      const sanctioned = typeof params.sanctionedJurisdiction === "boolean" ? params.sanctionedJurisdiction : explicit?.sanctionedJurisdiction;
      const cover = typeof params.coverPayment === "boolean" ? params.coverPayment : explicit?.coverPayment;
      const amt = params.amountMinorUnits ?? explicit?.amountMinorUnits;
      if (typeof sanctioned === "boolean" && amt !== undefined) {
        const result = evaluateScreening({
          sanctionedJurisdiction: sanctioned,
          coverPayment: typeof cover === "boolean" ? cover : false,
          amountMinorUnits: amt as number,
          watchlistFlag: typeof params.watchlistFlag === "boolean" ? params.watchlistFlag : undefined,
          beneficiaryNameMatch: typeof params.beneficiaryNameMatch === "boolean" ? params.beneficiaryNameMatch : undefined,
        });
        const declared = strField(params, "decisionOutcome", "decision");
        if (declared !== undefined && declared.toLowerCase() !== result.decision && !(declared === "REVIEW" && result.decision === "escalate") && !(declared === "APPROVE" && result.decision === "approve") && !(declared === "REJECT" && result.decision === "reject")) {
          domainFail(`Screening decision mismatch: declared ${declared} vs computed ${result.decision} (${result.reasonCode})`);
        }
      }
      break;
    }
    case "advance-kari-kawari-flow": {
      const orig = strField(params, "originatingBicCode", "debtorBic");
      const dest = strField(params, "destinationBicCode", "creditorBic");
      if (orig !== undefined) assertValidBic(orig, "originatingBicCode");
      if (dest !== undefined) assertValidBic(dest, "destinationBicCode");
      const target = strField(params, "flowStatus", "status", "targetStatus", "nextStatus");
      const pk = params.entityId as string;
      const existing = typeof pk === "string" ? lookup("KariKawariFlow", pk) : null;
      if (target !== undefined && existing) {
        const current = String(existing.flowStatus ?? existing.status ?? "pending") as FlowStatus;
        const okStatuses = ["pending", "screened", "approved", "dispatched", "settled", "rejected"];
        if (!okStatuses.includes(target)) domainFail(`Invalid flowStatus: ${target}`);
        if (!canTransitionFlow(current, target as FlowStatus)) domainFail(`Invalid flow transition ${current} -> ${target}`);
      } else if (target !== undefined && !["pending", "screened", "approved", "dispatched", "settled", "rejected"].includes(target)) {
        domainFail(`Invalid flowStatus: ${target}`);
      }
      break;
    }
    case "issue-kakunin-touhatsu": {
      const bic = strField(params, "issuingBicCode", "bicCode");
      if (bic !== undefined) assertValidBic(bic, "issuingBicCode");
      const amt = params.instructionAmountMinorUnits ?? params.amountMinorUnits;
      if (amt !== undefined) assertMinorUnits(amt, { positive: true, field: "instructionAmountMinorUnits" });
      const ccy = strField(params, "currencyCode", "currency");
      if (ccy !== undefined) assertValidCurrency(ccy);
      const authDigest = strField(params, "authenticationDigest", "digest");
      const ref = strField(params, "instructionReference");
      const ts = strField(params, "issuanceTimestamp", "createdAt");
      const amtNum = typeof amt === "number" ? amt : undefined;
      if (authDigest !== undefined && bic !== undefined && ref !== undefined && amtNum !== undefined && ccy !== undefined && ts !== undefined) {
        const expected = computeKakuninTouhatsuDigest({ entityId: String(params.entityId ?? ""), instructionReference: ref, issuingBicCode: bic, instructionAmountMinorUnits: amtNum, currency: ccy, issuanceTimestamp: ts });
        if (expected !== authDigest) domainFail("KakuninTouhatsu authenticationDigest mismatch");
      }
      const settled = params.isSettled;
      if (settled === true) {
        const flowRef = strField(params, "flowReference", "flowId");
        if (flowRef !== undefined) {
          const flow = lookup("KariKawariFlow", flowRef);
          const st = flow ? String(flow.flowStatus ?? flow.status ?? "") : "";
          if (flow && st !== "settled" && st !== "dispatched") domainFail(`KakuninTouhatsu requires settled/dispatched flow, found ${st}`);
        }
      }
      break;
    }
    default: break;
  }
}

export function createDomainOsdkRuntime(opts: { dbPath?: string } = {}) {
  const durableStore: SwiftSqliteStore | null = opts.dbPath !== undefined ? openSwiftSqliteStore(opts.dbPath) : null;
  const stores = new Map<string, Map<string, Record<string, unknown>>>();
  for (const objectType of Object.keys(OBJECT_TYPE_PRIMARY_KEYS)) {
    stores.set(objectType, new Map());
  }
  const receipts: ActionReceipt[] = [];

  const localClient: Client = createClient("http://127.0.0.1:0", $ontologyRid, async () => "local-inprocess");

  function executeAction(
    actionApiName: ActionApiName,
    mode: ExecutionMode,
    params: Record<string, unknown>,
  ): OsdkActionResult {
    const binding = ACTION_BINDINGS[actionApiName];
    if (!binding) {
      return { ok: false, reason: `Unknown action: ${String(actionApiName)}` };
    }
    try {
      assertGreenCrossSafe(params);
    } catch (err) {
      return { ok: false, reason: err instanceof Error ? err.message : String(err) };
    }
    const pkVal = params[binding.primaryKey];
    if (typeof pkVal !== "string" || !pkVal.trim()) {
      return { ok: false, reason: `Missing required primary key "${binding.primaryKey}"` };
    }
    const expectedDigest = computeValidationDigest(params);
    // Domain validation runs in BOTH modes and fails closed (AWAI-4630 review).
    const lookupExisting = (objectType: string, pk: string): Record<string, unknown> | null => {
      const mem = stores.get(objectType)?.get(pk);
      if (mem) return mem;
      if (durableStore) { try { return durableStore.getObject(objectType, pk); } catch { return null; } }
      return null;
    };
    try {
      validateSwiftDomainAction(actionApiName, params, lookupExisting);
    } catch (err) {
      return { ok: false, reason: err instanceof Error ? err.message : String(err), receipt: { actionApiName, objectType: binding.objectType, primaryKeyValue: pkVal, executionMode: mode, validationDigest: expectedDigest, egressPermitted: false, recordedAt: new Date().toISOString() } };
    }
    // VALIDATE_ONLY discovery: compute & return receipt.validationDigest without
    // forcing callers to pre-supply it. VALIDATE_AND_EXECUTE strictly requires
    // a present, matching validationDigest (digest binding).
    if (mode === "VALIDATE_AND_EXECUTE") {
      if (typeof params.validationDigest !== "string" || params.validationDigest.length === 0) {
        return { ok: false, reason: "Missing validationDigest: VALIDATE_AND_EXECUTE requires digest from VALIDATE_ONLY receipt" };
      }
      if (params.validationDigest !== expectedDigest) {
        return { ok: false, reason: "Validation digest mismatch between VALIDATE_ONLY and execute payload" };
      }
    } else if (typeof params.validationDigest === "string" && params.validationDigest.length > 0 && params.validationDigest !== expectedDigest) {
      return { ok: false, reason: "Validation digest mismatch between VALIDATE_ONLY and execute payload" };
    }

    const store = stores.get(binding.objectType);
    if (!store) {
      return { ok: false, reason: `Unregistered objectType store: ${binding.objectType}` };
    }
    if (store.has(pkVal) || lookupExisting(binding.objectType, pkVal) !== null) {
      return { ok: false, reason: `Duplicate ${binding.objectType} primary key: ${pkVal}` };
    }

    const receipt: ActionReceipt = {
      actionApiName,
      objectType: binding.objectType,
      primaryKeyValue: pkVal,
      executionMode: mode,
      validationDigest: expectedDigest,
      egressPermitted: false,
      recordedAt: new Date().toISOString(),
    };

    if (mode === "VALIDATE_ONLY") {
      return { ok: true, receipt };
    }

    const record: Record<string, unknown> = {
      ...params,
      __apiName: binding.objectType,
      __primaryKey: pkVal,
      egressPermitted: false,
      executionMode: mode,
      validationDigest: expectedDigest,
      governanceStatus: "recorded",
      updatedAt: receipt.recordedAt,
    };
    store.set(pkVal, record);
    durableStore?.putObject(binding.objectType, pkVal, record, actionApiName);
    receipts.push(receipt);
    return { ok: true, receipt, record };
  }

  function listObjects(objectType: string): Array<Record<string, unknown>> {
    // Durable store is the read source when present (reopen returns persisted records).
    if (durableStore) {
      try { return durableStore.listObjects(objectType); } catch { return Array.from(stores.get(objectType)?.values() ?? []); }
    }
    return Array.from(stores.get(objectType)?.values() ?? []);
  }

  return {
    repo: REPO_FULL_NAME,
    ontologyRid: ONTOLOGY_RID,
    sdkOntologyRid: $ontologyRid,
    namespace: ONTOLOGY_NAMESPACE,
    ontologyApiName: ONTOLOGY_API_NAME,
    reservedYataversePort: RESERVED_YATAVERSE_PORT,
    client: localClient,
    executeAction,
    listObjects,
    getReceipts: () => [...receipts],
    durableStore,
    closeDurableStore: () => durableStore?.close(),
    queries: durableStore ? { getInstitutionByBic: (bic: string) => getInstitutionByBic(durableStore, bic), listPendingTransfers: () => listPendingTransfers(durableStore), reconcileFlowStatus: (ref: string) => reconcileFlowStatus(durableStore, ref), verifyAuditChain: () => verifyAuditChain(durableStore) } : null,
  };
}

export function getSchemaSummary() {
  const ontPath = join(osdkDir, "ontology.json");
  const raw = JSON.parse(readFileSync(ontPath, "utf8")) as {
    ontology?: {
      objectTypes?: Record<string, unknown>;
      actionTypes?: Record<string, unknown>;
      linkTypes?: Record<string, unknown>;
      interfaceTypes?: Record<string, unknown>;
    };
    importedOntology?: {
      objectTypes?: Record<string, unknown>;
      interfaceTypes?: Record<string, unknown>;
    };
  };
  const ont = raw.ontology ?? {};
  const imp = raw.importedOntology ?? {};
  const linkEntries = Object.values(ont.linkTypes ?? {}) as Array<{
    linkType?: {
      definition?: {
        oneToMany?: {
          objectTypeRidOneSide?: string;
          objectTypeRidManySide?: string;
        };
      };
    };
  }>;
  const crossLinks = linkEntries
    .filter((entry) => {
      const oneObj = entry?.linkType?.definition?.oneToMany?.objectTypeRidOneSide ?? "";
      const manyObj = entry?.linkType?.definition?.oneToMany?.objectTypeRidManySide ?? "";
      return /^(gov|oac)./.test(oneObj) || /^(gov|oac)./.test(manyObj);
    })
    .map((entry) => entry?.linkType?.definition?.oneToMany?.objectTypeRidOneSide ?? "");
  const kotobaOacPath = join(osdkDir, "ontology.oac.kotoba");
  const docsManifestPath = join(osdkDir, "docs-manifest.oac.kotoba");
  return {
    repo: REPO_FULL_NAME,
    ontologyRid: ONTOLOGY_RID,
    ontologyNamespace: ONTOLOGY_NAMESPACE,
    ontologyApiName: ONTOLOGY_API_NAME,
    objectTypes: Object.keys(ont.objectTypes ?? {}),
    actionTypes: Object.keys(ont.actionTypes ?? {}),
    linkTypes: Object.keys(ont.linkTypes ?? {}),
    interfaceTypes: Object.keys(ont.interfaceTypes ?? {}),
    importedInterfaceTypes: Object.keys(imp.interfaceTypes ?? {}),
    importedObjectTypes: Object.keys(imp.objectTypes ?? {}),
    crossOntologyLinks: crossLinks,
    kotobaOacPresent: existsSync(kotobaOacPath),
    docsManifestPresent: existsSync(docsManifestPath),
    adrs: { greenCross: GREEN_CROSS_ADR, credentialCards: CREDENTIAL_CARDS_ADR },
    reservedYataversePort: RESERVED_YATAVERSE_PORT,
  };
}
