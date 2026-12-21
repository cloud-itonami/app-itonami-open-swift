import { createHash } from "node:crypto";

// Real domain logic for cloud-itonami/app-itonami-open-swift (AWAI-4630).
// Pure functions only. No network, no secrets, no funds movement.
// Live SWIFTNet is fail-closed in rail-adapter.mts (ADR-0042 O1/O2/O5).

export const PAIN001_NS = "urn:iso:std:iso:20022:tech:xsd:pain.001.001.09" as const;
export const PACS008_NS = "urn:iso:std:iso:20022:tech:xsd:pacs.008.001.08" as const;
export const PACS002_NS = "urn:iso:std:iso:20022:tech:xsd:pacs.002.001.10" as const;

export class DomainValidationError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "DomainValidationError";
    this.code = code;
  }
}

// --- BIC (ISO 9362): 8 or 11 chars, [A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})? ---
export function isValidBic(value: unknown): value is string {
  return typeof value === "string" && /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(value);
}
export function bicCountry(bic: string): string {
  if (!isValidBic(bic)) throw new DomainValidationError("INVALID_BIC", `Invalid BIC: ${bic}`);
  return bic.slice(4, 6);
}
export function assertValidBic(value: unknown, field = "bic"): string {
  if (!isValidBic(value)) throw new DomainValidationError("INVALID_BIC", `Invalid BIC in ${field}`);
  return value;
}

// --- IBAN (ISO 13616 mod-97), matching kotoba.banking rules ---
export interface ParsedIban { country: string; checkDigits: string; bban: string; normalized: string }
export function normalizeIban(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value.replace(/\s+/g, "").toUpperCase();
}
export function parseIban(value: unknown): ParsedIban | null {
  const n = normalizeIban(value);
  if (!n || !/^[A-Z]{2}[0-9]{2}[A-Z0-9]{1,30}$/.test(n)) return null;
  return { country: n.slice(0, 2), checkDigits: n.slice(2, 4), bban: n.slice(4), normalized: n };
}
function ibanMod97(normalized: string): number {
  const rearranged = normalized.slice(4) + normalized.slice(0, 4);
  let acc = 0;
  for (const ch of rearranged) {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) {
      const v = code - 65 + 10;
      acc = (acc * 100 + v) % 97;
    } else {
      acc = (acc * 10 + (code - 48)) % 97;
    }
  }
  return acc;
}
export function isValidIban(value: unknown): boolean {
  const parsed = parseIban(value);
  return parsed !== null && ibanMod97(parsed.normalized) === 1;
}

// --- UETR: lowercase UUIDv4 (ISO 20022) ---
const UETR_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export function isValidUetr(value: unknown): value is string {
  return typeof value === "string" && UETR_RE.test(value);
}
export function assertValidUetr(value: unknown): string {
  if (!isValidUetr(value)) throw new DomainValidationError("INVALID_UETR", "UETR must be lowercase UUIDv4");
  return value;
}

// --- Integer minor units + ISO 4217 currency ---
export function isValidCurrencyCode(value: unknown): value is string {
  return typeof value === "string" && /^[A-Z]{3}$/.test(value);
}
export function assertValidCurrency(value: unknown): string {
  if (!isValidCurrencyCode(value)) throw new DomainValidationError("INVALID_CURRENCY", "Currency must be ISO 4217 3-letter uppercase");
  return value;
}
export function isValidMinorUnits(value: unknown, opts: { positive?: boolean } = {}): value is number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || Number.isNaN(value)) return false;
  return opts.positive ? value > 0 : value >= 0;
}
export function assertMinorUnits(value: unknown, opts: { positive?: boolean; field?: string } = {}): number {
  if (!isValidMinorUnits(value, opts)) {
    throw new DomainValidationError("INVALID_AMOUNT", `Amount must be ${opts.positive ? "positive" : "non-negative"} integer minor units${opts.field ? ` (${opts.field})` : ""}`);
  }
  return value;
}
/** Parse a decimal amount string (e.g. "150.00") into integer minor units (15000) without floats. */
export function decimalStringToMinorUnits(value: string): number {
  if (typeof value !== "string" || !/^[0-9]+(\.[0-9]{1,2})?$/.test(value)) {
    throw new DomainValidationError("INVALID_AMOUNT", `Invalid decimal amount: ${value}`);
  }
  const [major, minor = ""] = value.split(".");
  const minorPadded = (minor + "00").slice(0, 2);
  const result = Number(major) * 100 + Number(minorPadded);
  if (!Number.isSafeInteger(result)) throw new DomainValidationError("INVALID_AMOUNT", "Amount out of safe integer range");
  return result;
}
export function minorUnitsToDecimalString(minor: number): string {
  assertMinorUnits(minor);
  const major = Math.trunc(minor / 100);
  const rem = minor % 100;
  return `${major}.${String(rem).padStart(2, "0")}`;
}

// --- XML escaping / strict rejection ---
export function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function rejectForbiddenXml(xml: string): void {
  if (/<!DOCTYPE/i.test(xml)) throw new DomainValidationError("XML_DOCTYPE_FORBIDDEN", "DOCTYPE is forbidden");
  if (/<!--/.test(xml)) throw new DomainValidationError("XML_COMMENT_FORBIDDEN", "XML comments are forbidden");
  if (/<\?/.test(xml.slice(xml.indexOf(">") + 1))) throw new DomainValidationError("XML_PI_FORBIDDEN", "Processing instructions are forbidden after declaration");
  const entityRe = /&([A-Za-z][A-Za-z0-9._-]*);/g;
  let m: RegExpExecArray | null;
  const allowed = new Set(["amp", "lt", "gt", "quot", "apos"]);
  while ((m = entityRe.exec(xml)) !== null) {
    if (!allowed.has(m[1])) throw new DomainValidationError("XML_UNKNOWN_ENTITY", `Unknown XML entity &${m[1]};`);
  }
  if (/&(?!(amp|lt|gt|quot|apos);)/.test(xml)) throw new DomainValidationError("XML_BARE_AMPERSAND", "Bare ampersand rejected; use &amp;");
}
function extractTag(xml: string, tag: string): string[] {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([^<]*)</${tag}>`, "g");
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) out.push(decodeXml(m[1]));
  return out;
}
function extractTagWithAttrs(xml: string, tag: string): Array<{ attrs: string; text: string }> {
  const re = new RegExp(`<${tag}((?:\\s[^>]*)?)>([^<]*)</${tag}>`, "g");
  const out: Array<{ attrs: string; text: string }> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) out.push({ attrs: m[1], text: decodeXml(m[2]) });
  return out;
}
function decodeXml(s: string): string {
  return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}
function requireTag(xml: string, tag: string): string {
  const vals = extractTag(xml, tag);
  if (vals.length === 0) throw new DomainValidationError("XML_MISSING_TAG", `Missing required element <${tag}>`);
  if (vals.length > 1) throw new DomainValidationError("XML_DUPLICATE_TAG", `Duplicate element <${tag}>`);
  return vals[0];
}

// --- pain.001.001.09 / pacs.008.001.08 builder + strict parser ---
export interface CreditTransferInput {
  messageId: string;
  creationDateTime: string;
  uetr: string;
  debtorBic: string;
  creditorBic: string;
  debtorName?: string;
  creditorName?: string;
  debtorAccountIban?: string;
  creditorAccountIban?: string;
  amountMinorUnits: number;
  currency: string;
  endToEndId?: string;
}
export interface ParsedCreditTransfer {
  messageId: string;
  creationDateTime: string;
  numberOfTransactions: number;
  controlSumMinorUnits: number;
  uetr: string;
  debtorBic: string;
  creditorBic: string;
  debtorName?: string;
  creditorName?: string;
  debtorAccountIban?: string;
  creditorAccountIban?: string;
  amountMinorUnits: number;
  currency: string;
  endToEndId?: string;
  kind: "pain.001.001.09" | "pacs.008.001.08";
}
function validateCreditTransferInput(input: CreditTransferInput): void {
  if (typeof input.messageId !== "string" || !input.messageId.trim() || input.messageId.length > 35) throw new DomainValidationError("INVALID_MESSAGE_ID", "messageId required, max 35 chars");
  if (typeof input.creationDateTime !== "string" || Number.isNaN(Date.parse(input.creationDateTime))) throw new DomainValidationError("INVALID_CREATION_TIME", "creationDateTime must be ISO timestamp");
  assertValidUetr(input.uetr);
  assertValidBic(input.debtorBic, "debtorBic");
  assertValidBic(input.creditorBic, "creditorBic");
  assertMinorUnits(input.amountMinorUnits, { positive: true });
  assertValidCurrency(input.currency);
  if (input.debtorAccountIban !== undefined && !isValidIban(input.debtorAccountIban)) throw new DomainValidationError("INVALID_IBAN", "debtorAccountIban mod-97 invalid");
  if (input.creditorAccountIban !== undefined && !isValidIban(input.creditorAccountIban)) throw new DomainValidationError("INVALID_IBAN", "creditorAccountIban mod-97 invalid");
  if (input.endToEndId !== undefined && (input.endToEndId.length === 0 || input.endToEndId.length > 35)) throw new DomainValidationError("INVALID_END_TO_END_ID", "endToEndId max 35 chars");
}
function buildTransferXml(input: CreditTransferInput, kind: "pain.001.001.09" | "pacs.008.001.08", ns: string, rootTag: string): string {
  validateCreditTransferInput(input);
  const amt = minorUnitsToDecimalString(input.amountMinorUnits);
  const endToEnd = input.endToEndId ?? input.messageId;
  const lines: string[] = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<Document xmlns="${ns}">`,
    `  <${rootTag}>`,
    `    <GrpHdr>`,
    `      <MsgId>${escapeXml(input.messageId)}</MsgId>`,
    `      <CreDtTm>${escapeXml(input.creationDateTime)}</CreDtTm>`,
    `      <NbOfTxs>1</NbOfTxs>`,
    `      <CtrlSum>${input.amountMinorUnits}</CtrlSum>`,
    `      <InitgPty><Id><FinInstnId><BIC>${escapeXml(input.debtorBic)}</BIC></FinInstnId></Id></InitgPty>`,
    `    </GrpHdr>`,
    `    <CdtTrfTxInf>`,
  ];
  if (kind === "pacs.008.001.08") lines.push(`      <UETR>${escapeXml(input.uetr)}</UETR>`);
  lines.push(
    `      <PmtId><InstrId>${escapeXml(input.messageId)}</InstrId><EndToEndId>${escapeXml(endToEnd)}</EndToEndId></PmtId>`,
    `      <Amt><InstdAmt Ccy="${escapeXml(input.currency)}">${amt}</InstdAmt></Amt>`,
  );
  if (input.debtorAccountIban) lines.push(`      <DbtrAcct><Id><IBAN>${escapeXml(normalizeIban(input.debtorAccountIban)!)}</IBAN></Id></DbtrAcct>`);
  lines.push(`      <Dbtr><FinInstnId><BIC>${escapeXml(input.debtorBic)}</BIC></FinInstnId>${input.debtorName ? `<Nm>${escapeXml(input.debtorName)}</Nm>` : ""}</Dbtr>`);
  if (input.creditorAccountIban) lines.push(`      <CdtrAcct><Id><IBAN>${escapeXml(normalizeIban(input.creditorAccountIban)!)}</IBAN></Id></CdtrAcct>`);
  lines.push(
    `      <Cdtr><FinInstnId><BIC>${escapeXml(input.creditorBic)}</BIC></FinInstnId>${input.creditorName ? `<Nm>${escapeXml(input.creditorName)}</Nm>` : ""}</Cdtr>`,
    `    </CdtTrfTxInf>`,
    `  </${rootTag}>`,
    `</Document>`,
  );
  return lines.join("\n") + "\n";
}
export function buildPain001(input: CreditTransferInput): string {
  return buildTransferXml(input, "pain.001.001.09", PAIN001_NS, "CstmrCdtTrfInitn");
}
export function buildPacs008(input: CreditTransferInput): string {
  return buildTransferXml(input, "pacs.008.001.08", PACS008_NS, "FIToFICstmrCdtTrf");
}
export function parseCreditTransferXml(xml: string): ParsedCreditTransfer {
  if (typeof xml !== "string" || !xml.trim()) throw new DomainValidationError("XML_EMPTY", "XML empty");
  rejectForbiddenXml(xml);
  const isPain = xml.includes("pain.001.001.09");
  const isPacs = xml.includes("pacs.008.001.08");
  if (isPain === isPacs) throw new DomainValidationError("XML_KIND_AMBIGUOUS", "Exactly one of pain.001 / pacs.008 namespace required");
  const kind = isPain ? "pain.001.001.09" : "pacs.008.001.08";
  const rootTag = isPain ? "CstmrCdtTrfInitn" : "FIToFICstmrCdtTrf";
  if (!xml.includes(`<${rootTag}>`)) throw new DomainValidationError("XML_ROOT_MISMATCH", `Missing root <${rootTag}>`);
  if (!xml.includes("<Document") || !xml.includes("</Document>")) throw new DomainValidationError("XML_MISSING_TAG", "Missing <Document>");
  const messageId = requireTag(xml, "MsgId");
  const creationDateTime = requireTag(xml, "CreDtTm");
  if (Number.isNaN(Date.parse(creationDateTime))) throw new DomainValidationError("INVALID_CREATION_TIME", "CreDtTm invalid");
  const nbOfTxsRaw = requireTag(xml, "NbOfTxs");
  if (!/^\d+$/.test(nbOfTxsRaw)) throw new DomainValidationError("INVALID_NB_OF_TXS", "NbOfTxs must be integer");
  const numberOfTransactions = Number(nbOfTxsRaw);
  if (numberOfTransactions !== 1) throw new DomainValidationError("UNSUPPORTED_NB_OF_TXS", "Only NbOfTxs=1 supported in this subset");
  const ctrlSumRaw = requireTag(xml, "CtrlSum");
  if (!/^\d+$/.test(ctrlSumRaw)) throw new DomainValidationError("INVALID_CTRL_SUM", "CtrlSum must be integer minor units");
  const controlSumMinorUnits = Number(ctrlSumRaw);
  const uetrVals = extractTag(xml, "UETR");
  let uetr: string;
  if (kind === "pacs.008.001.08") {
    if (uetrVals.length !== 1) throw new DomainValidationError("XML_MISSING_TAG", "pacs.008 requires exactly one <UETR>");
    uetr = assertValidUetr(uetrVals[0]);
  } else {
    if (uetrVals.length > 1) throw new DomainValidationError("XML_DUPLICATE_TAG", "Duplicate <UETR>");
    uetr = uetrVals[0] ? assertValidUetr(uetrVals[0]) : "subst:" + messageId;
    if (uetrVals.length === 0) {
      // pain.001 carries no UETR; synthesize a stable non-UETR marker and rely on EndToEndId.
      uetr = "";
    }
  }
  const bicVals = extractTag(xml, "BIC");
  if (bicVals.length < 2) throw new DomainValidationError("XML_MISSING_TAG", "At least debtor and creditor BIC required");
  for (const b of bicVals) assertValidBic(b, "BIC");
  const instd = extractTagWithAttrs(xml, "InstdAmt");
  if (instd.length !== 1) throw new DomainValidationError("XML_MISSING_TAG", "Exactly one <InstdAmt> required");
  const ccyMatch = /Ccy="([^"]+)"/.exec(instd[0].attrs);
  if (!ccyMatch) throw new DomainValidationError("INVALID_CURRENCY", "InstdAmt missing Ccy attribute");
  const currency = assertValidCurrency(decodeXml(ccyMatch[1]));
  const amountMinorUnits = decimalStringToMinorUnits(instd[0].text);
  assertMinorUnits(amountMinorUnits, { positive: true });
  if (controlSumMinorUnits !== amountMinorUnits) throw new DomainValidationError("TOTAL_MISMATCH", `CtrlSum ${controlSumMinorUnits} != amount ${amountMinorUnits}`);
  const ibanVals = extractTag(xml, "IBAN");
  for (const ib of ibanVals) {
    if (!isValidIban(ib)) throw new DomainValidationError("INVALID_IBAN", `Invalid IBAN in XML: ${ib}`);
  }
  const endToEndVals = extractTag(xml, "EndToEndId");
  const result: ParsedCreditTransfer = {
    messageId,
    creationDateTime,
    numberOfTransactions,
    controlSumMinorUnits,
    uetr,
    debtorBic: bicVals[0],
    creditorBic: bicVals[bicVals.length - 1],
    amountMinorUnits,
    currency,
    kind,
  };
  const nmVals = extractTag(xml, "Nm");
  if (nmVals[0]) result.debtorName = nmVals[0];
  if (nmVals[1]) result.creditorName = nmVals[1];
  if (ibanVals[0] && xml.indexOf(ibanVals[0]) < xml.indexOf("<Dbtr>") ) result.debtorAccountIban = normalizeIban(ibanVals[0]) ?? undefined;
  if (ibanVals[1]) result.creditorAccountIban = normalizeIban(ibanVals[1]) ?? undefined;
  if (endToEndVals[0]) result.endToEndId = endToEndVals[0];
  if (kind === "pain.001.001.09") result.uetr = uetrVals[0] ?? "";
  return result;
}

// --- Screening decision rule engine (deterministic DMN-equivalent) ---
// Mirrors dmn/screening.dmn FIRST hit policy. Zero fabricated sanctions claims:
// evaluation is over explicitly supplied booleans/amount inputs only.
export interface ScreeningInput {
  sanctionedJurisdiction: boolean;
  amountMinorUnits: number;
  coverPayment: boolean;
  watchlistFlag?: boolean;
  beneficiaryNameMatch?: boolean;
}
export type ScreeningDecision = "approve" | "escalate" | "reject";
export interface ScreeningResult {
  decision: ScreeningDecision;
  reasonCode: string;
  requireManualReview: boolean;
  riskScore: number;
  rulesEvaluated: string[];
}
export const LARGE_AMOUNT_THRESHOLD_MINOR = 10_000_000;
export function evaluateScreening(input: ScreeningInput): ScreeningResult {
  assertMinorUnits(input.amountMinorUnits);
  if (typeof input.sanctionedJurisdiction !== "boolean" || typeof input.coverPayment !== "boolean") throw new DomainValidationError("INVALID_SCREENING_INPUT", "sanctionedJurisdiction and coverPayment must be boolean");
  const rulesEvaluated: string[] = [];
  // r1
  rulesEvaluated.push("r1-sanctioned");
  if (input.sanctionedJurisdiction) return { decision: "reject", reasonCode: "SanctionedJurisdiction", requireManualReview: true, riskScore: 100, rulesEvaluated };
  if (input.watchlistFlag) { rulesEvaluated.push("r1b-watchlist"); return { decision: "reject", reasonCode: "WatchlistHit", requireManualReview: true, riskScore: 100, rulesEvaluated }; }
  // r2
  rulesEvaluated.push("r2-large-amount");
  if (input.amountMinorUnits >= LARGE_AMOUNT_THRESHOLD_MINOR) return { decision: "escalate", reasonCode: "LargeAmount", requireManualReview: true, riskScore: 70, rulesEvaluated };
  // r3
  rulesEvaluated.push("r3-cover-payment");
  if (input.coverPayment) return { decision: "escalate", reasonCode: "CoverPayment", requireManualReview: true, riskScore: 50, rulesEvaluated };
  if (input.beneficiaryNameMatch) { rulesEvaluated.push("r3b-name-match"); return { decision: "escalate", reasonCode: "BeneficiaryNameMatch", requireManualReview: true, riskScore: 40, rulesEvaluated }; }
  rulesEvaluated.push("r4-ok");
  return { decision: "approve", reasonCode: "OK", requireManualReview: false, riskScore: 0, rulesEvaluated };
}

// --- Monotonic KariKawariFlow state machine ---
export type FlowStatus = "pending" | "screened" | "approved" | "dispatched" | "settled" | "rejected";
export const FLOW_TRANSITIONS: Readonly<Record<FlowStatus, readonly FlowStatus[]>> = {
  pending: ["screened", "rejected"],
  screened: ["approved", "rejected"],
  approved: ["dispatched", "rejected"],
  dispatched: ["settled", "rejected"],
  settled: [],
  rejected: [],
};
export function canTransitionFlow(from: FlowStatus, to: FlowStatus): boolean {
  return (FLOW_TRANSITIONS[from] ?? []).includes(to);
}
export function transitionFlow(from: FlowStatus, to: FlowStatus): FlowStatus {
  if (!canTransitionFlow(from, to)) throw new DomainValidationError("INVALID_FLOW_TRANSITION", `Invalid flow transition ${from} -> ${to}`);
  return to;
}

// --- pacs.002 ACK/NACK reconciliation + KakuninTouhatsu digest binding ---
export type Pacs002Status = "ACK" | "NACK";
export interface Pacs002Input { uetr: string; status: Pacs002Status; reason?: string; originalMessageId?: string }
export interface Pacs002Parsed extends Pacs002Input { kind: "pacs.002.001.10" }
export function buildPacs002(input: Pacs002Input): string {
  assertValidUetr(input.uetr);
  if (input.status !== "ACK" && input.status !== "NACK") throw new DomainValidationError("INVALID_PACS002_STATUS", "status must be ACK or NACK");
  if (input.status === "NACK" && (!input.reason || !input.reason.trim())) throw new DomainValidationError("MISSING_REASON", "NACK requires reason");
  const lines = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<Document xmlns="${PACS002_NS}">`,
    `  <FIToFIPmtStsRpt>`,
    `    <GrpHdr><MsgId>pacs002-${escapeXml(input.uetr)}</MsgId><CreDtTm>${new Date(0).toISOString()}</CreDtTm></GrpHdr>`,
    `    <OrgnlGrpInfAndSts><OrgnlMsgId>${escapeXml(input.originalMessageId ?? input.uetr)}</OrgnlMsgId><OrgnlMsgNmId>pacs.008.001.08</OrgnlMsgNmId><PmtSts>${input.status}</PmtSts></OrgnlGrpInfAndSts>`,
    `    <TxInfAndSts><OrgnlTxId>${escapeXml(input.uetr)}</OrgnlTxId><TxSts>${input.status}</TxSts>${input.reason ? `<AddtlInf>${escapeXml(input.reason)}</AddtlInf>` : ""}</TxInfAndSts>`,
    `  </FIToFIPmtStsRpt>`,
    `</Document>`,
  ];
  return lines.join("\n") + "\n";
}
export function parsePacs002(xml: string): Pacs002Parsed {
  if (typeof xml !== "string" || !xml.trim()) throw new DomainValidationError("XML_EMPTY", "XML empty");
  rejectForbiddenXml(xml);
  if (!xml.includes("pacs.002")) throw new DomainValidationError("XML_KIND_AMBIGUOUS", "pacs.002 namespace required");
  const uetr = assertValidUetr(requireTag(xml, "OrgnlTxId"));
  const statusRaw = requireTag(xml, "TxSts");
  if (statusRaw !== "ACK" && statusRaw !== "NACK") throw new DomainValidationError("INVALID_PACS002_STATUS", `TxSts must be ACK/NACK, got ${statusRaw}`);
  const reasonVals = extractTag(xml, "AddtlInf");
  if (statusRaw === "NACK" && (!reasonVals[0] || !reasonVals[0].trim())) throw new DomainValidationError("MISSING_REASON", "NACK requires AddtlInf reason");
  const origMsg = extractTag(xml, "OrgnlMsgId")[0];
  return { uetr, status: statusRaw, reason: reasonVals[0] || undefined, originalMessageId: origMsg, kind: "pacs.002.001.10" };
}
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  const keys = Object.keys(value as Record<string, unknown>).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson((value as Record<string, unknown>)[k])}`).join(",")}}`;
}
export function sha256Hex(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}
export function computeKakuninTouhatsuDigest(fields: {
  entityId: string; instructionReference: string; issuingBicCode: string; instructionAmountMinorUnits: number; currency: string; issuanceTimestamp: string;
}): string {
  assertValidBic(fields.issuingBicCode, "issuingBicCode");
  assertMinorUnits(fields.instructionAmountMinorUnits, { positive: true });
  assertValidCurrency(fields.currency);
  return sha256Hex(canonicalJson({
    entityId: fields.entityId,
    instructionReference: fields.instructionReference,
    issuingBicCode: fields.issuingBicCode,
    instructionAmountMinorUnits: fields.instructionAmountMinorUnits,
    currency: fields.currency,
    issuanceTimestamp: fields.issuanceTimestamp,
  }));
}
export function verifyKakuninTouhatsuDigest(fields: Parameters<typeof computeKakuninTouhatsuDigest>[0], expectedDigest: string): boolean {
  return computeKakuninTouhatsuDigest(fields) === expectedDigest;
}
