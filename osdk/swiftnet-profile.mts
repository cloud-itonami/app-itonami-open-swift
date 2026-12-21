// SWIFTNet services, head.001.001.02 BAH envelope, global rail registry and
// local InterAct/FileAct sandbox (AWAI-4641 Track C).
//
// Honesty boundary (ADR-0042 / AWAI-4639, ADR-0093, ADR-2608130100): zero live
// SWIFTNet, RMA or Alliance Gateway calls. Every live path fails closed with
// requiresOwner=true. Profiles are structural approximations marked
// verificationState hypothesis. Fees and FX rates are never invented here.

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  DomainValidationError,
  assertMinorUnits,
  assertValidBic,
  assertValidCurrency,
  assertValidUetr,
  buildPacs002,
  decimalStringToMinorUnits,
  escapeXml,
  isValidBic,
  isValidIban,
  minorUnitsToDecimalString,
  normalizeIban,
  parseCreditTransferXml,
  parsePacs002,
  type ParsedCreditTransfer,
} from "./domain.mts";
import type { SwiftSqliteStore } from "./sqlite-store.mts";

export type VerificationState = "observed-primary" | "hypothesis" | "unverified-enforcement";

export interface SwiftNetServiceProfile {
  readonly id: string;
  readonly name: string;
  readonly transportShape: string;
  readonly messageFamilies: readonly string[];
  readonly verificationState: VerificationState;
  readonly liveAccessClaimed: false;
}

export const SWIFTNET_SERVICES: readonly SwiftNetServiceProfile[] = [
  {
    id: "FIN",
    name: "FIN (MT legacy integrated with MX)",
    transportShape: "store-and-forward financial messaging (structural)",
    messageFamilies: ["pacs.008", "pacs.009", "pacs.002", "pacs.004", "camt.054"],
    verificationState: "hypothesis",
    liveAccessClaimed: false,
  },
  {
    id: "FINplus",
    name: "FINplus (CBPR+ ISO 20022)",
    transportShape: "ISO 20022 MX over SWIFTNet (structural)",
    messageFamilies: ["pacs.008.001.08", "pacs.009.001.08", "pacs.002.001.10", "pacs.004.001.09", "camt.054.001.08"],
    verificationState: "hypothesis",
    liveAccessClaimed: false,
  },
  {
    id: "InterAct",
    name: "InterAct (interactive exchange)",
    transportShape: "request/response interactive exchange (structural)",
    messageFamilies: ["head.001.001.02", "pacs.002.001.10"],
    verificationState: "hypothesis",
    liveAccessClaimed: false,
  },
  {
    id: "FileAct",
    name: "FileAct (file transfer)",
    transportShape: "bulk file transfer (structural)",
    messageFamilies: ["head.001.001.02", "pacs.008.001.08", "camt.054.001.08"],
    verificationState: "hypothesis",
    liveAccessClaimed: false,
  },
  {
    id: "SWIFT-gpi-UETR",
    name: "SWIFT gpi UETR status tracking (envelope only)",
    transportShape: "status tracker envelope keyed by UETR (no live gpi API access)",
    messageFamilies: ["pacs.002.001.10"],
    verificationState: "hypothesis",
    liveAccessClaimed: false,
  },
];

export type SwiftNetServiceId = "FIN" | "FINplus" | "InterAct" | "FileAct" | "SWIFT-gpi-UETR";

export function getSwiftNetService(id: string): SwiftNetServiceProfile | null {
  return SWIFTNET_SERVICES.find((s) => s.id === id) ?? null;
}

function rejectForbiddenXml(xml: string): void {
  if (/<!DOCTYPE/i.test(xml)) throw new DomainValidationError("XML_DOCTYPE_FORBIDDEN", "DOCTYPE is forbidden");
  if (/<!--/.test(xml)) throw new DomainValidationError("XML_COMMENT_FORBIDDEN", "XML comments are forbidden");
  const entityRe = /&([A-Za-z][A-Za-z0-9._-]*);/g;
  let m: RegExpExecArray | null;
  const allowed = new Set(["amp", "lt", "gt", "quot", "apos"]);
  while ((m = entityRe.exec(xml)) !== null) {
    if (!allowed.has(m[1])) throw new DomainValidationError("XML_UNKNOWN_ENTITY", "Unknown XML entity &" + m[1] + ";");
  }
  if (/&(?!(amp|lt|gt|quot|apos);)/.test(xml)) throw new DomainValidationError("XML_BARE_AMPERSAND", "Bare ampersand rejected; use &amp;");
}

function decodeXmlText(s: string): string {
  return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, String.fromCharCode(34)).replace(/&apos;/g, String.fromCharCode(39)).replace(/&amp;/g, "&");
}

function extractTagTexts(xml: string, tag: string): string[] {
  const re = new RegExp("<" + tag + "(?:\\s[^>]*)?>([^<]*)</" + tag + ">", "g");
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) out.push(decodeXmlText(m[1]));
  return out;
}

function extractTagWithAttrsLocal(xml: string, tag: string): Array<{ attrs: string; text: string }> {
  const re = new RegExp("<" + tag + "((?:\\s[^>]*)?)>([^<]*)</" + tag + ">", "g");
  const out: Array<{ attrs: string; text: string }> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) out.push({ attrs: m[1], text: decodeXmlText(m[2]) });
  return out;
}

function requireOneTag(xml: string, tag: string): string {
  const vals = extractTagTexts(xml, tag);
  if (vals.length === 0) throw new DomainValidationError("XML_MISSING_TAG", "Missing required element <" + tag + ">");
  if (vals.length > 1) throw new DomainValidationError("XML_DUPLICATE_TAG", "Duplicate element <" + tag + ">");
  return vals[0];
}

function assertTimestamp(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim() || Number.isNaN(Date.parse(value))) {
    throw new DomainValidationError("INVALID_TIMESTAMP", field + " must be an ISO timestamp");
  }
  return value;
}

export const HEAD001_NS = "urn:iso:std:iso:20022:tech:xsd:head.001.001.02" as const;
export const PACS009_NS = "urn:iso:std:iso:20022:tech:xsd:pacs.009.001.08" as const;
export const PACS004_NS = "urn:iso:std:iso:20022:tech:xsd:pacs.004.001.09" as const;
export const CAMT054_NS = "urn:iso:std:iso:20022:tech:xsd:camt.054.001.08" as const;

export type BahPriority = "HIGH" | "NORM" | "LOW";

export interface BusinessApplicationHeaderInput {
  readonly senderBic: string;
  readonly receiverBic: string;
  readonly senderDn?: string;
  readonly receiverDn?: string;
  readonly messageId: string;
  readonly creationDateTime: string;
  readonly service: SwiftNetServiceId;
  readonly uetr?: string;
  readonly priority?: BahPriority;
}

export interface ParsedBusinessApplicationHeader {
  readonly senderBic: string;
  readonly receiverBic: string;
  readonly senderDn?: string;
  readonly receiverDn?: string;
  readonly messageId: string;
  readonly creationDateTime: string;
  readonly service: SwiftNetServiceId;
  readonly uetr?: string;
  readonly priority: BahPriority;
  readonly kind: "head.001.001.02";
}

export function buildBusinessApplicationHeader(input: BusinessApplicationHeaderInput): string {
  assertValidBic(input.senderBic, "senderBic");
  assertValidBic(input.receiverBic, "receiverBic");
  assertShortId(input.messageId, "messageId");
  assertTimestamp(input.creationDateTime, "creationDateTime");
  if (!getSwiftNetService(input.service)) {
    throw new DomainValidationError("UNKNOWN_SWIFT_SERVICE", "Unknown SWIFTNet service: " + String(input.service));
  }
  if (input.uetr !== undefined) assertValidUetr(input.uetr);
  const priority = input.priority ?? "NORM";
  if (priority !== "HIGH" && priority !== "NORM" && priority !== "LOW") {
    throw new DomainValidationError("INVALID_PRIORITY", "priority must be HIGH, NORM or LOW");
  }
  const lines: string[] = ["<AppHdr>"];
  lines.push("  <FrM>" + (input.senderDn ? "<DN>" + escapeXml(input.senderDn) + "</DN>" : "") + "<FinInstnId><BIC>" + escapeXml(input.senderBic) + "</BIC></FinInstnId></FrM>");
  lines.push("  <To>" + (input.receiverDn ? "<DN>" + escapeXml(input.receiverDn) + "</DN>" : "") + "<FinInstnId><BIC>" + escapeXml(input.receiverBic) + "</BIC></FinInstnId></To>");
  lines.push("  <BizSvc>" + escapeXml(input.service) + "</BizSvc>");
  lines.push("  <MsgId>" + escapeXml(input.messageId) + "</MsgId>");
  lines.push("  <CreDtTm>" + escapeXml(input.creationDateTime) + "</CreDtTm>");
  lines.push("  <Prio>" + priority + "</Prio>");
  if (input.uetr !== undefined) lines.push("  <UETR>" + escapeXml(input.uetr) + "</UETR>");
  lines.push("</AppHdr>");
  return lines.join("\n");
}

export function parseBusinessApplicationHeader(xml: string): ParsedBusinessApplicationHeader {
  if (typeof xml !== "string" || !xml.trim()) throw new DomainValidationError("XML_EMPTY", "XML empty");
  rejectForbiddenXml(xml);
  const hdrMatch = /<AppHdr>([\s\S]*?)<\/AppHdr>/.exec(xml);
  if (!hdrMatch) throw new DomainValidationError("XML_MISSING_TAG", "Missing <AppHdr> (head.001.001.02)");
  const hdr = hdrMatch[1];
  const bics = extractTagTexts(hdr, "BIC");
  if (bics.length !== 2) throw new DomainValidationError("XML_MISSING_TAG", "BAH requires exactly sender and receiver BIC");
  for (const b of bics) assertValidBic(b, "BIC");
  const serviceRaw = requireOneTag(hdr, "BizSvc");
  const serviceProfile = getSwiftNetService(serviceRaw);
  if (!serviceProfile) throw new DomainValidationError("UNKNOWN_SWIFT_SERVICE", "Unknown BizSvc: " + serviceRaw);
  const messageId = assertShortId(requireOneTag(hdr, "MsgId"), "MsgId");
  const creationDateTime = assertTimestamp(requireOneTag(hdr, "CreDtTm"), "CreDtTm");
  const prioVals = extractTagTexts(hdr, "Prio");
  if (prioVals.length > 1) throw new DomainValidationError("XML_DUPLICATE_TAG", "Duplicate <Prio>");
  const priorityRaw = prioVals[0] ?? "NORM";
  if (priorityRaw !== "HIGH" && priorityRaw !== "NORM" && priorityRaw !== "LOW") {
    throw new DomainValidationError("INVALID_PRIORITY", "Invalid Prio: " + priorityRaw);
  }
  const uetrVals = extractTagTexts(hdr, "UETR");
  if (uetrVals.length > 1) throw new DomainValidationError("XML_DUPLICATE_TAG", "Duplicate <UETR> in BAH");
  const dns = extractTagTexts(hdr, "DN");
  return {
    senderBic: bics[0],
    receiverBic: bics[1],
    senderDn: dns[0],
    receiverDn: dns[1],
    messageId,
    creationDateTime,
    service: serviceProfile.id as SwiftNetServiceId,
    uetr: uetrVals[0] !== undefined ? assertValidUetr(uetrVals[0]) : undefined,
    priority: priorityRaw,
    kind: "head.001.001.02",
  };
}

function assertShortId(value: unknown, field: string, max = 35): string {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    throw new DomainValidationError("INVALID_ID", field + " required, max " + max + " chars");
  }
  return value;
}

export interface Pacs009Input {
  readonly messageId: string;
  readonly creationDateTime: string;
  readonly uetr: string;
  readonly debtorBic: string;
  readonly creditorBic: string;
  readonly debtorAccountIban?: string;
  readonly creditorAccountIban?: string;
  readonly amountMinorUnits: number;
  readonly currency: string;
}

export interface ParsedPacs009 {
  readonly messageId: string;
  readonly creationDateTime: string;
  readonly uetr: string;
  readonly debtorBic: string;
  readonly creditorBic: string;
  readonly debtorAccountIban?: string;
  readonly creditorAccountIban?: string;
  readonly amountMinorUnits: number;
  readonly currency: string;
  readonly kind: "pacs.009.001.08";
}

function validateTransferParts(parts: { messageId: string; creationDateTime: string; uetr: string; debtorBic: string; creditorBic: string; amountMinorUnits: number; currency: string; debtorAccountIban?: string; creditorAccountIban?: string }): void {
  assertShortId(parts.messageId, "messageId");
  assertTimestamp(parts.creationDateTime, "creationDateTime");
  assertValidUetr(parts.uetr);
  assertValidBic(parts.debtorBic, "debtorBic");
  assertValidBic(parts.creditorBic, "creditorBic");
  assertMinorUnits(parts.amountMinorUnits, { positive: true, field: "amountMinorUnits" });
  assertValidCurrency(parts.currency);
  if (parts.debtorAccountIban !== undefined && !isValidIban(parts.debtorAccountIban)) throw new DomainValidationError("INVALID_IBAN", "debtorAccountIban mod-97 invalid");
  if (parts.creditorAccountIban !== undefined && !isValidIban(parts.creditorAccountIban)) throw new DomainValidationError("INVALID_IBAN", "creditorAccountIban mod-97 invalid");
}

export function buildPacs009(input: Pacs009Input): string {
  validateTransferParts(input);
  const amt = minorUnitsToDecimalString(input.amountMinorUnits);
  const lines: string[] = [];
  lines.push("<" + "?xml version=" + String.fromCharCode(34) + "1.0" + String.fromCharCode(34) + " encoding=" + String.fromCharCode(34) + "UTF-8" + String.fromCharCode(34) + "?>");
  lines.push("<Document xmlns=" + String.fromCharCode(34) + PACS009_NS + String.fromCharCode(34) + ">");
  lines.push("  <FIToFIFinTrf>");
  lines.push("    <GrpHdr><MsgId>" + escapeXml(input.messageId) + "</MsgId><CreDtTm>" + escapeXml(input.creationDateTime) + "</CreDtTm><NbOfTxs>1</NbOfTxs><CtrlSum>" + input.amountMinorUnits + "</CtrlSum></GrpHdr>");
  lines.push("    <CdtTrfTxInf>");
  lines.push("      <UETR>" + escapeXml(input.uetr) + "</UETR>");
  lines.push("      <Amt><InstdAmt Ccy=" + String.fromCharCode(34) + escapeXml(input.currency) + String.fromCharCode(34) + ">" + amt + "</InstdAmt></Amt>");
  if (input.debtorAccountIban) lines.push("      <DbtrAcct><Id><IBAN>" + escapeXml(normalizeIban(input.debtorAccountIban)!) + "</IBAN></Id></DbtrAcct>");
  lines.push("      <Dbtr><FinInstnId><BIC>" + escapeXml(input.debtorBic) + "</BIC></FinInstnId></Dbtr>");
  if (input.creditorAccountIban) lines.push("      <CdtrAcct><Id><IBAN>" + escapeXml(normalizeIban(input.creditorAccountIban)!) + "</IBAN></Id></CdtrAcct>");
  lines.push("      <Cdtr><FinInstnId><BIC>" + escapeXml(input.creditorBic) + "</BIC></FinInstnId></Cdtr>");
  lines.push("    </CdtTrfTxInf>");
  lines.push("  </FIToFIFinTrf>");
  lines.push("</Document>");
  return lines.join("\n") + "\n";
}

export function parsePacs009(xml: string): ParsedPacs009 {
  if (typeof xml !== "string" || !xml.trim()) throw new DomainValidationError("XML_EMPTY", "XML empty");
  rejectForbiddenXml(xml);
  if (!xml.includes("pacs.009.001.08")) throw new DomainValidationError("XML_KIND_AMBIGUOUS", "pacs.009.001.08 namespace required");
  const messageId = requireOneTag(xml, "MsgId");
  const creationDateTime = assertTimestamp(requireOneTag(xml, "CreDtTm"), "CreDtTm");
  const uetr = assertValidUetr(requireOneTag(xml, "UETR"));
  const bics = extractTagTexts(xml, "BIC");
  if (bics.length < 2) throw new DomainValidationError("XML_MISSING_TAG", "pacs.009 requires debtor and creditor BIC");
  for (const b of bics) assertValidBic(b, "BIC");
  const instd = extractTagWithAttrsLocal(xml, "InstdAmt");
  if (instd.length !== 1) throw new DomainValidationError("XML_MISSING_TAG", "Exactly one <InstdAmt> required");
  const ccyMatch = /Ccy="([^"]+)"/.exec(instd[0].attrs);
  if (!ccyMatch) throw new DomainValidationError("INVALID_CURRENCY", "InstdAmt missing Ccy attribute");
  const currency = assertValidCurrency(decodeXmlText(ccyMatch[1]));
  const amountMinorUnits = decimalStringToMinorUnits(instd[0].text);
  assertMinorUnits(amountMinorUnits, { positive: true });
  const ibanVals = extractTagTexts(xml, "IBAN");
  for (const ib of ibanVals) { if (!isValidIban(ib)) throw new DomainValidationError("INVALID_IBAN", "Invalid IBAN in XML: " + ib); }
  const ctrlVals = extractTagTexts(xml, "CtrlSum");
  if (ctrlVals.length !== 1 || Number(ctrlVals[0]) !== amountMinorUnits) throw new DomainValidationError("TOTAL_MISMATCH", "CtrlSum must equal InstdAmt minor units");
  return { messageId, creationDateTime, uetr, debtorBic: bics[0], creditorBic: bics[bics.length - 1], debtorAccountIban: ibanVals[0] ? normalizeIban(ibanVals[0]) ?? undefined : undefined, creditorAccountIban: ibanVals[1] ? normalizeIban(ibanVals[1]) ?? undefined : undefined, amountMinorUnits, currency, kind: "pacs.009.001.08" };
}

export interface Pacs004Input {
  readonly messageId: string;
  readonly creationDateTime: string;
  readonly uetr: string;
  readonly originalMessageId: string;
  readonly returnedAmountMinorUnits: number;
  readonly currency: string;
  readonly returnReasonCode?: string;
}

export interface ParsedPacs004 {
  readonly messageId: string;
  readonly creationDateTime: string;
  readonly uetr: string;
  readonly originalMessageId: string;
  readonly returnedAmountMinorUnits: number;
  readonly currency: string;
  readonly returnReasonCode?: string;
  readonly kind: "pacs.004.001.09";
}

export function buildPacs004(input: Pacs004Input): string {
  assertShortId(input.messageId, "messageId");
  assertShortId(input.originalMessageId, "originalMessageId");
  assertTimestamp(input.creationDateTime, "creationDateTime");
  assertValidUetr(input.uetr);
  assertMinorUnits(input.returnedAmountMinorUnits, { positive: true, field: "returnedAmountMinorUnits" });
  assertValidCurrency(input.currency);
  if (input.returnReasonCode !== undefined && !/^[A-Z0-9]{4}$/.test(input.returnReasonCode)) throw new DomainValidationError("INVALID_RETURN_REASON", "returnReasonCode must be 4 uppercase alphanumeric characters");
  const amt = minorUnitsToDecimalString(input.returnedAmountMinorUnits);
  const Q = String.fromCharCode(34);
  const lines: string[] = [];
  lines.push("<" + "?xml version=" + Q + "1.0" + Q + " encoding=" + Q + "UTF-8" + Q + "?>");
  lines.push("<Document xmlns=" + Q + PACS004_NS + Q + ">");
  lines.push("  <PmtRtrnl>");
  lines.push("    <GrpHdr><MsgId>" + escapeXml(input.messageId) + "</MsgId><CreDtTm>" + escapeXml(input.creationDateTime) + "</CreDtTm></GrpHdr>");
  lines.push("    <TxInf>");
  lines.push("      <OrgnlGrpInfAndSts><OrgnlMsgId>" + escapeXml(input.originalMessageId) + "</OrgnlMsgId><OrgnlMsgNmId>pacs.008.001.08</OrgnlMsgNmId></OrgnlGrpInfAndSts>");
  lines.push("      <UETR>" + escapeXml(input.uetr) + "</UETR>");
  lines.push("      <RtrdAmt><Amt Ccy=" + Q + escapeXml(input.currency) + Q + ">" + amt + "</Amt></RtrdAmt>");
  if (input.returnReasonCode) lines.push("      <RtrnRsn><Cd>" + escapeXml(input.returnReasonCode) + "</Cd></RtrnRsn>");
  lines.push("    </TxInf>", "  </PmtRtrnl>", "</Document>");
  return lines.join("\n") + "\n";
}

export function parsePacs004(xml: string): ParsedPacs004 {
  if (typeof xml !== "string" || !xml.trim()) throw new DomainValidationError("XML_EMPTY", "XML empty");
  rejectForbiddenXml(xml);
  if (!xml.includes("pacs.004.001.09")) throw new DomainValidationError("XML_KIND_AMBIGUOUS", "pacs.004.001.09 namespace required");
  const messageId = requireOneTag(xml, "MsgId");
  const creationDateTime = assertTimestamp(requireOneTag(xml, "CreDtTm"), "CreDtTm");
  const uetr = assertValidUetr(requireOneTag(xml, "UETR"));
  const originalMessageId = assertShortId(requireOneTag(xml, "OrgnlMsgId"), "OrgnlMsgId");
  const amtVals = extractTagWithAttrsLocal(xml, "Amt");
  if (amtVals.length !== 1) throw new DomainValidationError("XML_MISSING_TAG", "Exactly one returned <Amt> required");
  const ccyMatch = /Ccy="([^"]+)"/.exec(amtVals[0].attrs);
  if (!ccyMatch) throw new DomainValidationError("INVALID_CURRENCY", "Amt missing Ccy attribute");
  const currency = assertValidCurrency(decodeXmlText(ccyMatch[1]));
  const returnedAmountMinorUnits = decimalStringToMinorUnits(amtVals[0].text);
  assertMinorUnits(returnedAmountMinorUnits, { positive: true });
  const reasonVals = extractTagTexts(xml, "Cd");
  return { messageId, creationDateTime, uetr, originalMessageId, returnedAmountMinorUnits, currency, returnReasonCode: reasonVals[0], kind: "pacs.004.001.09" };
}

export interface Camt054Input {
  readonly messageId: string;
  readonly creationDateTime: string;
  readonly uetr?: string;
  readonly accountIban?: string;
  readonly accountId?: string;
  readonly amountMinorUnits: number;
  readonly currency: string;
  readonly creditDebitIndicator: "CRDT" | "DBIT";
}

export interface ParsedCamt054 {
  readonly messageId: string;
  readonly creationDateTime: string;
  readonly uetr?: string;
  readonly accountIban?: string;
  readonly accountId?: string;
  readonly amountMinorUnits: number;
  readonly currency: string;
  readonly creditDebitIndicator: "CRDT" | "DBIT";
  readonly kind: "camt.054.001.08";
}

export function buildCamt054(input: Camt054Input): string {
  assertShortId(input.messageId, "messageId");
  assertTimestamp(input.creationDateTime, "creationDateTime");
  if (input.uetr !== undefined) assertValidUetr(input.uetr);
  if (input.accountIban !== undefined && !isValidIban(input.accountIban)) throw new DomainValidationError("INVALID_IBAN", "accountIban mod-97 invalid");
  if (input.accountIban === undefined && (input.accountId === undefined || !input.accountId.trim())) throw new DomainValidationError("MISSING_ACCOUNT", "accountIban or accountId required");
  assertMinorUnits(input.amountMinorUnits, { positive: true, field: "amountMinorUnits" });
  assertValidCurrency(input.currency);
  if (input.creditDebitIndicator !== "CRDT" && input.creditDebitIndicator !== "DBIT") throw new DomainValidationError("INVALID_CREDIT_DEBIT", "creditDebitIndicator must be CRDT or DBIT");
  const amt = minorUnitsToDecimalString(input.amountMinorUnits);
  const Q = String.fromCharCode(34);
  const acctInner = input.accountIban ? "<IBAN>" + escapeXml(normalizeIban(input.accountIban)!) + "</IBAN>" : "<Othr><Id>" + escapeXml(input.accountId!) + "</Id></Othr>";
  const lines: string[] = [];
  lines.push("<" + "?xml version=" + Q + "1.0" + Q + " encoding=" + Q + "UTF-8" + Q + "?>");
  lines.push("<Document xmlns=" + Q + CAMT054_NS + Q + ">");
  lines.push("  <BkToCstmrDbtCdtNtfctn>");
  lines.push("    <GrpHdr><MsgId>" + escapeXml(input.messageId) + "</MsgId><CreDtTm>" + escapeXml(input.creationDateTime) + "</CreDtTm></GrpHdr>");
  lines.push("    <Ntfctn>");
  lines.push("      <Acct><Id>" + acctInner + "</Id></Acct>");
  lines.push("      <Ntry>");
  lines.push("        <Amt Ccy=" + Q + escapeXml(input.currency) + Q + ">" + amt + "</Amt>");
  lines.push("        <CdtDbtInd>" + input.creditDebitIndicator + "</CdtDbtInd>");
  if (input.uetr) lines.push("        <NtryRef>" + escapeXml(input.uetr) + "</NtryRef>");
  lines.push("      </Ntry>", "    </Ntfctn>", "  </BkToCstmrDbtCdtNtfctn>", "</Document>");
  return lines.join("\n") + "\n";
}

export function parseCamt054(xml: string): ParsedCamt054 {
  if (typeof xml !== "string" || !xml.trim()) throw new DomainValidationError("XML_EMPTY", "XML empty");
  rejectForbiddenXml(xml);
  if (!xml.includes("camt.054.001.08")) throw new DomainValidationError("XML_KIND_AMBIGUOUS", "camt.054.001.08 namespace required");
  const messageId = requireOneTag(xml, "MsgId");
  const creationDateTime = assertTimestamp(requireOneTag(xml, "CreDtTm"), "CreDtTm");
  const amtVals = extractTagWithAttrsLocal(xml, "Amt");
  if (amtVals.length !== 1) throw new DomainValidationError("XML_MISSING_TAG", "Exactly one entry <Amt> required");
  const ccyMatch = /Ccy="([^"]+)"/.exec(amtVals[0].attrs);
  if (!ccyMatch) throw new DomainValidationError("INVALID_CURRENCY", "Amt missing Ccy attribute");
  const currency = assertValidCurrency(decodeXmlText(ccyMatch[1]));
  const amountMinorUnits = decimalStringToMinorUnits(amtVals[0].text);
  assertMinorUnits(amountMinorUnits, { positive: true });
  const ind = requireOneTag(xml, "CdtDbtInd");
  if (ind !== "CRDT" && ind !== "DBIT") throw new DomainValidationError("INVALID_CREDIT_DEBIT", "Invalid CdtDbtInd: " + ind);
  const ibanVals = extractTagTexts(xml, "IBAN");
  let accountIban: string | undefined;
  let accountId: string | undefined;
  if (ibanVals.length > 0) {
    if (!isValidIban(ibanVals[0])) throw new DomainValidationError("INVALID_IBAN", "Invalid IBAN in camt.054");
    accountIban = normalizeIban(ibanVals[0]) ?? undefined;
  } else {
    accountId = requireOneTag(xml, "Id");
  }
  const uetrVals = extractTagTexts(xml, "NtryRef");
  if (uetrVals.length > 1) throw new DomainValidationError("XML_DUPLICATE_TAG", "Duplicate <NtryRef>");
  return { messageId, creationDateTime, uetr: uetrVals[0] ? assertValidUetr(uetrVals[0]) : undefined, accountIban, accountId, amountMinorUnits, currency, creditDebitIndicator: ind, kind: "camt.054.001.08" };
}

export type EnvelopePayloadKind = "pacs.008.001.08" | "pacs.009.001.08" | "pacs.002.001.10" | "pacs.004.001.09" | "camt.054.001.08";

const PAYLOAD_KINDS: readonly EnvelopePayloadKind[] = ["pacs.008.001.08", "pacs.009.001.08", "pacs.002.001.10", "pacs.004.001.09", "camt.054.001.08"];

export function detectEnvelopePayloadKind(xml: string): EnvelopePayloadKind {
  const docMatch = /<Document[^>]*xmlns="([^"]+)"/.exec(xml);
  const scope = docMatch ? docMatch[1] : xml;
  const hits = PAYLOAD_KINDS.filter((k) => scope.includes(k));
  if (hits.length !== 1) throw new DomainValidationError("XML_KIND_AMBIGUOUS", "Envelope payload must carry exactly one known ISO 20022 namespace");
  return hits[0];
}

export function buildSwiftNetEnvelope(header: BusinessApplicationHeaderInput, payloadXml: string): string {
  if (typeof payloadXml !== "string" || !payloadXml.trim()) throw new DomainValidationError("XML_EMPTY", "payload XML required");
  rejectForbiddenXml(payloadXml);
  detectEnvelopePayloadKind(payloadXml);
  const bah = buildBusinessApplicationHeader(header);
  const payloadBody = payloadXml.replace(/^<\?xml[^>]*\?>\s*/, "");
  const Q = String.fromCharCode(34);
  const open = "<?xml version=" + Q + "1.0" + Q + " encoding=" + Q + "UTF-8" + Q + "?>";
  return [open, "<Document xmlns=" + Q + HEAD001_NS + Q + ">", bah, payloadBody.trim(), "</Document>"].join("\n") + "\n";
}

export interface ParsedSwiftNetEnvelope {
  readonly header: ParsedBusinessApplicationHeader;
  readonly payloadKind: EnvelopePayloadKind;
  readonly payloadXml: string;
  readonly parsedPayload: unknown;
}

export function parseSwiftNetEnvelope(xml: string): ParsedSwiftNetEnvelope {
  if (typeof xml !== "string" || !xml.trim()) throw new DomainValidationError("XML_EMPTY", "XML empty");
  rejectForbiddenXml(xml);
  const header = parseBusinessApplicationHeader(xml);
  const afterHdr = xml.slice(xml.indexOf("</AppHdr>") + "</AppHdr>".length);
  const payloadBody = afterHdr.replace(/<\/Document>\s*$/, "").trim();
  if (!payloadBody.startsWith("<Document")) throw new DomainValidationError("XML_MISSING_TAG", "Envelope payload <Document> required after <AppHdr>");
  const payloadKind = detectEnvelopePayloadKind(payloadBody);
  const Q = String.fromCharCode(34);
  const payloadXml = "<?xml version=" + Q + "1.0" + Q + " encoding=" + Q + "UTF-8" + Q + "?>\n" + payloadBody + "\n";
  let parsedPayload: unknown;
  switch (payloadKind) {
    case "pacs.008.001.08": parsedPayload = parseCreditTransferXml(payloadXml); break;
    case "pacs.009.001.08": parsedPayload = parsePacs009(payloadXml); break;
    case "pacs.002.001.10": parsedPayload = parsePacs002(payloadXml); break;
    case "pacs.004.001.09": parsedPayload = parsePacs004(payloadXml); break;
    case "camt.054.001.08": parsedPayload = parseCamt054(payloadXml); break;
  }
  return { header, payloadKind, payloadXml, parsedPayload };
}

export interface GpiStatusTrackerEnvelope {
  readonly uetr: string;
  readonly trackingStatus: string;
  readonly verificationState: VerificationState;
  readonly requiresOwner: true;
  readonly liveAccessClaimed: false;
  readonly note: string;
}

export function buildGpiStatusEnvelope(input: { uetr: string; trackingStatus: string }): GpiStatusTrackerEnvelope {
  assertValidUetr(input.uetr);
  if (typeof input.trackingStatus !== "string" || !input.trackingStatus.trim()) throw new DomainValidationError("MISSING_TRACKING_STATUS", "trackingStatus required");
  return { uetr: input.uetr, trackingStatus: input.trackingStatus, verificationState: "hypothesis", requiresOwner: true, liveAccessClaimed: false, note: "Structural envelope only. No live SWIFT gpi API access is claimed or attempted." };
}

export type GlobalRailKind = "HVPS" | "IPS" | "RTGS";

export interface GlobalRailProfile {
  readonly id: string;
  readonly name: string;
  readonly countryIso3: string;
  readonly currencies: readonly string[];
  readonly iso20022Ready: boolean;
  readonly railKind: GlobalRailKind;
  readonly settlementModel: string;
  readonly verificationState: VerificationState;
  readonly requiresOwner: true;
}

export const GLOBAL_RAILS: readonly GlobalRailProfile[] = [
  { id: "fedwire", name: "Fedwire Funds Service", countryIso3: "USA", currencies: ["USD"], iso20022Ready: true, railKind: "HVPS", settlementModel: "RTGS (structural)", verificationState: "hypothesis", requiresOwner: true },
  { id: "chips", name: "CHIPS", countryIso3: "USA", currencies: ["USD"], iso20022Ready: true, railKind: "HVPS", settlementModel: "private clearing with final settlement (structural)", verificationState: "hypothesis", requiresOwner: true },
  { id: "fednow", name: "FedNow Service", countryIso3: "USA", currencies: ["USD"], iso20022Ready: true, railKind: "IPS", settlementModel: "instant gross settlement (structural)", verificationState: "hypothesis", requiresOwner: true },
  { id: "t2-target2", name: "T2 (TARGET2 successor)", countryIso3: "DEU", currencies: ["EUR"], iso20022Ready: true, railKind: "HVPS", settlementModel: "RTGS in central bank money, euro area (structural)", verificationState: "hypothesis", requiresOwner: true },
  { id: "sepa-sct-inst", name: "SEPA SCT Inst", countryIso3: "DEU", currencies: ["EUR"], iso20022Ready: true, railKind: "IPS", settlementModel: "instant credit transfer, SEPA area (structural)", verificationState: "hypothesis", requiresOwner: true },
  { id: "chaps", name: "CHAPS", countryIso3: "GBR", currencies: ["GBP"], iso20022Ready: true, railKind: "HVPS", settlementModel: "RTGS (structural)", verificationState: "hypothesis", requiresOwner: true },
  { id: "fps", name: "Faster Payments Service", countryIso3: "GBR", currencies: ["GBP"], iso20022Ready: true, railKind: "IPS", settlementModel: "near-instant account-to-account (structural)", verificationState: "hypothesis", requiresOwner: true },
  { id: "boj-net", name: "BOJ-NET", countryIso3: "JPN", currencies: ["JPY"], iso20022Ready: true, railKind: "HVPS", settlementModel: "RTGS at Bank of Japan (structural)", verificationState: "hypothesis", requiresOwner: true },
  { id: "zenginkyo", name: "Zengin System (Domestic Funds Transfer)", countryIso3: "JPN", currencies: ["JPY"], iso20022Ready: false, railKind: "IPS", settlementModel: "deferred net settlement windows (structural)", verificationState: "hypothesis", requiresOwner: true },
  { id: "cips", name: "CIPS", countryIso3: "CHN", currencies: ["CNY"], iso20022Ready: true, railKind: "HVPS", settlementModel: "RTGS offshore/onshore CNY (structural)", verificationState: "hypothesis", requiresOwner: true },
  { id: "pix", name: "Pix", countryIso3: "BRA", currencies: ["BRL"], iso20022Ready: false, railKind: "IPS", settlementModel: "instant central-bank settlement (structural)", verificationState: "hypothesis", requiresOwner: true },
  { id: "upi", name: "UPI", countryIso3: "IND", currencies: ["INR"], iso20022Ready: false, railKind: "IPS", settlementModel: "instant retail switch (structural)", verificationState: "hypothesis", requiresOwner: true },
  { id: "paynow-fast", name: "PayNow / FAST", countryIso3: "SGP", currencies: ["SGD"], iso20022Ready: false, railKind: "IPS", settlementModel: "instant retail transfer (structural)", verificationState: "hypothesis", requiresOwner: true },
  { id: "npp", name: "New Payments Platform (NPP)", countryIso3: "AUS", currencies: ["AUD"], iso20022Ready: false, railKind: "IPS", settlementModel: "instant NPP clearing (structural)", verificationState: "hypothesis", requiresOwner: true },
];

export function getGlobalRail(id: string): GlobalRailProfile | null {
  return GLOBAL_RAILS.find((r) => r.id === id) ?? null;
}

export function listGlobalRails(): readonly GlobalRailProfile[] {
  return GLOBAL_RAILS;
}

export const SWIFTNET_LIVE_GATE = "SWIFTNET-ALLIANCE-RMA-ADR-0042" as const;

export class LiveSwiftNetGateError extends Error {
  readonly requiresOwner = true as const;
  readonly gate = SWIFTNET_LIVE_GATE;
  constructor(message: string) { super(message); this.name = "LiveSwiftNetGateError"; }
}

export class LiveSwiftNetAllianceAdapter {
  readonly railName = "live-swiftnet-alliance" as const;
  readonly requiresOwner = true as const;
  readonly gate = SWIFTNET_LIVE_GATE;
  readonly verificationState = "hypothesis" as const;
  private refuse(operation: string): never {
    throw new LiveSwiftNetGateError("Live SWIFTNet " + operation + " refused fail-closed (" + SWIFTNET_LIVE_GATE + "): requiresOwner=true; ADR-0042 / AWAI-4639 regulatory matrix; zero Alliance/RMA network call attempted");
  }
  async dispatch(_input: unknown): Promise<never> { return this.refuse("dispatch"); }
  async ingest(_input: unknown): Promise<never> { return this.refuse("ingest"); }
  async sendFile(_input: unknown): Promise<never> { return this.refuse("file transfer"); }
  async getGpiStatus(_uetr: string): Promise<never> { return this.refuse("gpi status lookup"); }
}

export interface SandboxRoundtripResult {
  readonly uetr: string;
  readonly messageId: string;
  readonly debtorBic: string;
  readonly creditorBic: string;
  readonly amountMinorUnits: number;
  readonly currency: string;
  readonly header: ParsedBusinessApplicationHeader | null;
  readonly pacs002Xml: string;
  readonly camt054Xml: string;
  readonly pacs002EnvelopeXml: string;
  readonly pacs002Status: "ACK";
  readonly reconciliationRecordId: string;
  readonly requiresOwner: true;
  readonly verificationState: VerificationState;
}

export interface LocalInterActFileActSandboxOptions {
  readonly store: SwiftSqliteStore;
  readonly outboxDir?: string;
}

export class LocalInterActFileActSandbox {
  readonly railName = "local-interact-fileact-sandbox" as const;
  private readonly store: SwiftSqliteStore;
  private readonly outboxDir?: string;
  constructor(opts: LocalInterActFileActSandboxOptions) {
    if (!opts.store) throw new DomainValidationError("MISSING_STORE", "LocalInterActFileActSandbox requires a SwiftSqliteStore");
    this.store = opts.store;
    this.outboxDir = opts.outboxDir;
  }
  processEnvelope(xml: string): SandboxRoundtripResult {
    if (typeof xml !== "string" || !xml.trim()) throw new DomainValidationError("XML_EMPTY", "XML empty");
    rejectForbiddenXml(xml);
    let header: ParsedBusinessApplicationHeader | null = null;
    let transfer: ParsedCreditTransfer;
    if (xml.includes("<AppHdr>")) {
      const envelope = parseSwiftNetEnvelope(xml);
      if (envelope.payloadKind !== "pacs.008.001.08") throw new DomainValidationError("UNSUPPORTED_PAYLOAD", "Sandbox expects pacs.008 payload, got " + envelope.payloadKind);
      header = envelope.header;
      transfer = envelope.parsedPayload as ParsedCreditTransfer;
    } else {
      transfer = parseCreditTransferXml(xml);
      if (transfer.kind !== "pacs.008.001.08") throw new DomainValidationError("UNSUPPORTED_PAYLOAD", "Sandbox expects pacs.008 payload");
    }
    const pacs002Xml = buildPacs002({ uetr: transfer.uetr, status: "ACK", originalMessageId: transfer.messageId });
    parsePacs002(pacs002Xml);
    const camtAccount = transfer.creditorAccountIban ? { accountIban: transfer.creditorAccountIban } : { accountId: "sandbox-acct-" + transfer.creditorBic };
    const camt054Xml = buildCamt054({ messageId: "camt054-" + transfer.messageId, creationDateTime: transfer.creationDateTime, uetr: transfer.uetr, ...camtAccount, amountMinorUnits: transfer.amountMinorUnits, currency: transfer.currency, creditDebitIndicator: "CRDT" });
    parseCamt054(camt054Xml);
    const pacs002EnvelopeXml = buildSwiftNetEnvelope({ senderBic: transfer.creditorBic, receiverBic: transfer.debtorBic, messageId: "pacs002-" + transfer.messageId, creationDateTime: transfer.creationDateTime, service: header?.service ?? "FIN", uetr: transfer.uetr, priority: header?.priority ?? "NORM" }, pacs002Xml);
    this.store.putObject("KokyakuSokinMessage", transfer.uetr, { entityId: transfer.uetr, messageId: transfer.messageId, uetr: transfer.uetr, senderBicCode: transfer.debtorBic, receiverBicCode: transfer.creditorBic, amountMinorUnits: transfer.amountMinorUnits, currencyCode: transfer.currency, status: "settled", source: "local-interact-fileact-sandbox" }, "swiftnet-sandbox-receive");
    this.store.putObject("KariKawariFlow", transfer.uetr, { entityId: transfer.uetr, flowReference: transfer.messageId, originatingBicCode: transfer.debtorBic, destinationBicCode: transfer.creditorBic, flowAmountMinorUnits: transfer.amountMinorUnits, currencyCode: transfer.currency, flowStatus: "settled", pacs002Status: "ACK", source: "local-interact-fileact-sandbox" }, "swiftnet-sandbox-settle");
    return { uetr: transfer.uetr, messageId: transfer.messageId, debtorBic: transfer.debtorBic, creditorBic: transfer.creditorBic, amountMinorUnits: transfer.amountMinorUnits, currency: transfer.currency, header, pacs002Xml, camt054Xml, pacs002EnvelopeXml, pacs002Status: "ACK", reconciliationRecordId: transfer.uetr, requiresOwner: true, verificationState: "hypothesis" };
  }
  async processFileDrop(xml: string, opts: { outboxDir?: string } = {}): Promise<SandboxRoundtripResult & { readonly fileNames: readonly string[] }> {
    const result = this.processEnvelope(xml);
    const dir = opts.outboxDir ?? this.outboxDir;
    const fileNames: string[] = [];
    if (dir) {
      await mkdir(dir, { recursive: true });
      const pacs002Name = result.messageId + ".pacs.002.xml";
      const camtName = result.messageId + ".camt.054.xml";
      await writeFile(join(dir, pacs002Name), result.pacs002Xml, "utf8");
      await writeFile(join(dir, camtName), result.camt054Xml, "utf8");
      fileNames.push(pacs002Name, camtName);
    }
    return { ...result, fileNames };
  }
}

export function isValidBicExport(value: unknown): boolean {
  return isValidBic(value);
}
