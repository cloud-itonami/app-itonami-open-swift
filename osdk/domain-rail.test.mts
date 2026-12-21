import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, it } from "node:test";
import {
  isValidBic, bicCountry, isValidIban, isValidUetr, assertMinorUnits,
  buildPain001, buildPacs008, parseCreditTransferXml,
  evaluateScreening, transitionFlow, canTransitionFlow,
  buildPacs002, parsePacs002, computeKakuninTouhatsuDigest, verifyKakuninTouhatsuDigest,
  DomainValidationError,
} from "./domain.mts";
import { openSwiftSqliteStore } from "./sqlite-store.mts";
import { getInstitutionByBic, listPendingTransfers, reconcileFlowStatus, verifyAuditChain } from "./queries.mts";
import { LocalFileDropSwiftRailAdapter, LiveSwiftNetRailAdapter, RailGateError } from "./rail-adapter.mts";

const UETR = "f1e2d3c4-b5a6-4789-8abc-def012345678";
const IBAN_DE = "DE89370400440532013000";
const IBAN_GB = "GB29NWBK60161331926819";
const base = {
  messageId: "MSG-001", creationDateTime: "2026-12-21T00:00:00.000Z", uetr: UETR,
  debtorBic: "DEUTDEFF", creditorBic: "CHASUS33", debtorName: "Debtor <Co> & Sons",
  creditorName: "Creditor Bank", debtorAccountIban: IBAN_DE, creditorAccountIban: IBAN_GB,
  amountMinorUnits: 15000, currency: "EUR", endToEndId: "E2E-001",
};

describe("AWAI-4630 SWIFT domain validators", () => {
  it("BIC ISO 9362 8/11", () => {
    assert.equal(isValidBic("DEUTDEFF"), true);
    assert.equal(isValidBic("DEUTDEFFXXX"), true);
    assert.equal(isValidBic("DEUTDEF"), false);
    assert.equal(isValidBic("deutdeff"), false);
    assert.equal(isValidBic("DEUT1234"), false);
    assert.equal(bicCountry("DEUTDEFF"), "DE");
  });
  it("IBAN mod-97", () => {
    assert.equal(isValidIban(IBAN_DE), true);
    assert.equal(isValidIban(IBAN_GB), true);
    assert.equal(isValidIban("DE89370400440532013001"), false);
    assert.equal(isValidIban(""), false);
    assert.equal(isValidIban(123), false);
  });
  it("UETR lowercase UUIDv4", () => {
    assert.equal(isValidUetr(UETR), true);
    assert.equal(isValidUetr(UETR.toUpperCase()), false);
    assert.equal(isValidUetr("f1e2d3c4-b5a6-3789-8abc-def012345678"), false);
    assert.equal(isValidUetr("not-a-uuid"), false);
  });
  it("minor units integer only", () => {
    assert.equal(assertMinorUnits(100), 100);
    assert.throws(() => assertMinorUnits(12.5), DomainValidationError);
    assert.throws(() => assertMinorUnits(-1), DomainValidationError);
    assert.throws(() => assertMinorUnits(Number.NaN), DomainValidationError);
    assert.throws(() => assertMinorUnits(0, { positive: true }), DomainValidationError);
  });
});

describe("AWAI-4630 SWIFT XML build/parse", () => {
  it("pain.001 + pacs.008 roundtrip, escaping", () => {
    const pain = buildPain001(base);
    assert.match(pain, /pain\.001\.001\.09/);
    assert.match(pain, /Debtor &lt;Co&gt; &amp; Sons/);
    const parsedPain = parseCreditTransferXml(pain);
    assert.equal(parsedPain.kind, "pain.001.001.09");
    assert.equal(parsedPain.amountMinorUnits, 15000);
    assert.equal(parsedPain.debtorBic, "DEUTDEFF");
    assert.equal(parsedPain.controlSumMinorUnits, 15000);
    const pacs = buildPacs008(base);
    const parsedPacs = parseCreditTransferXml(pacs);
    assert.equal(parsedPacs.kind, "pacs.008.001.08");
    assert.equal(parsedPacs.uetr, UETR);
    assert.equal(parsedPacs.creditorAccountIban, IBAN_GB);
  });
  it("rejects DOCTYPE, comments, unknown entities, total mismatch, bad BIC/IBAN/UETR", () => {
    const pacs = buildPacs008(base);
    assert.throws(() => parseCreditTransferXml(pacs.replace("<Document", "<!DOCTYPE x><Document")), /DOCTYPE/);
    assert.throws(() => parseCreditTransferXml(pacs.replace("<Document", "<!--c--><Document")), /comment/);
    assert.throws(() => parseCreditTransferXml(pacs.replace("150.00", "151.00")), DomainValidationError);
    assert.throws(() => parseCreditTransferXml(pacs.replace(/DEUTDEFF/g, "BADXX")), DomainValidationError);
    assert.throws(() => parseCreditTransferXml(pacs.replace(IBAN_DE, "DE00370400440532013000")), DomainValidationError);
    assert.throws(() => parseCreditTransferXml(pacs.replace(UETR, UETR.toUpperCase())), DomainValidationError);
    assert.throws(() => parseCreditTransferXml(pacs.replace("&lt;", "&bogus;")), DomainValidationError);
    assert.throws(() => buildPacs008({ ...base, debtorBic: "bad" }), DomainValidationError);
  });
});

describe("AWAI-4630 SWIFT screening + FSM + pacs.002 + digest", () => {
  it("screening DMN-equivalent FIRST policy", () => {
    assert.deepEqual(evaluateScreening({ sanctionedJurisdiction: true, amountMinorUnits: 1, coverPayment: false }).decision, "reject");
    assert.equal(evaluateScreening({ sanctionedJurisdiction: false, amountMinorUnits: 10_000_000, coverPayment: false }).reasonCode, "LargeAmount");
    assert.equal(evaluateScreening({ sanctionedJurisdiction: false, amountMinorUnits: 100, coverPayment: true }).decision, "escalate");
    assert.equal(evaluateScreening({ sanctionedJurisdiction: false, amountMinorUnits: 100, coverPayment: false }).decision, "approve");
    assert.equal(evaluateScreening({ sanctionedJurisdiction: false, amountMinorUnits: 100, coverPayment: false, watchlistFlag: true }).reasonCode, "WatchlistHit");
  });
  it("monotonic FSM rejects backward/skip", () => {
    assert.equal(transitionFlow("pending", "screened"), "screened");
    assert.equal(canTransitionFlow("pending", "settled"), false);
    assert.throws(() => transitionFlow("settled", "pending"), DomainValidationError);
    assert.throws(() => transitionFlow("pending", "approved"), DomainValidationError);
    assert.throws(() => transitionFlow("rejected", "screened"), DomainValidationError);
  });
  it("pacs.002 ACK/NACK + digest binding", () => {
    const ack = parsePacs002(buildPacs002({ uetr: UETR, status: "ACK" }));
    assert.equal(ack.status, "ACK");
    const nack = parsePacs002(buildPacs002({ uetr: UETR, status: "NACK", reason: "Invalid BIC" }));
    assert.equal(nack.reason, "Invalid BIC");
    assert.throws(() => buildPacs002({ uetr: UETR, status: "NACK" }), /reason/);
    const fields = { entityId: "k1", instructionReference: "MSG-001", issuingBicCode: "DEUTDEFF", instructionAmountMinorUnits: 15000, currency: "EUR", issuanceTimestamp: "2026-12-21T00:00:00.000Z" };
    const digest = computeKakuninTouhatsuDigest(fields);
    assert.match(digest, /^[0-9a-f]{64}$/);
    assert.equal(verifyKakuninTouhatsuDigest(fields, digest), true);
    assert.equal(verifyKakuninTouhatsuDigest({ ...fields, instructionAmountMinorUnits: 1 }, digest), false);
  });
});

describe("AWAI-4630 SWIFT SQLite persistence + tamper + queries", () => {
  it("reload persistence and audit chain tamper detection", () => {
    const dir = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), "swift-db-"));
    const dbPath = join(dir, "swift.sqlite");
    try {
      const s1 = openSwiftSqliteStore(dbPath);
      s1.putObject("KinyuuKikan", "DEUTDEFF", { entityId: "DEUTDEFF", bicCode: "DEUTDEFF", institutionName: "Deutsche Bank" }, "register");
      s1.putObject("KariKawariFlow", "flow-1", { entityId: "flow-1", flowReference: UETR, flowStatus: "pending", uetr: UETR }, "create");
      assert.equal(verifyAuditChain(s1).ok, true);
      s1.close();
      const s2 = openSwiftSqliteStore(dbPath);
      assert.equal(getInstitutionByBic(s2, "DEUTDEFF")?.institutionName, "Deutsche Bank");
      assert.equal(listPendingTransfers(s2).length, 1);
      assert.equal(reconcileFlowStatus(s2, UETR).flow?.entityId, "flow-1");
      assert.equal(verifyAuditChain(s2).ok, true);
      // Tamper one ledger row.
      s2.rawDb().prepare("UPDATE audit_ledger SET payload_json = ? WHERE seq = 1").run(JSON.stringify({ tampered: true }));
      assert.equal(verifyAuditChain(s2).ok, false);
      s2.close();
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});

describe("AWAI-4630 SWIFT rails", () => {
  it("sandbox file-drop roundtrip + live fail-closed", async () => {
    const root = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), "swift-rail-"));
    try {
      const store = openSwiftSqliteStore(":memory:");
      store.putObject("KariKawariFlow", "flow-1", { entityId: "flow-1", flowReference: UETR, flowStatus: "dispatched", uetr: UETR });
      const outbox = join(root, "outbox"); const inbox = join(root, "inbox");
      const rail = new LocalFileDropSwiftRailAdapter({ outboxDir: outbox, inboxDir: inbox, store });
      const res = await rail.dispatch(base);
      assert.equal(res.rail, "local-file-drop-sandbox");
      assert.equal(existsSync(join(outbox, res.fileName!)), true);
      assert.match(readFileSync(join(outbox, res.fileName!), "utf8"), /pacs\.008/);
      const { writeFileSync, mkdirSync } = await import("node:fs");
      mkdirSync(inbox, { recursive: true });
      writeFileSync(join(inbox, "ack.xml"), buildPacs002({ uetr: UETR, status: "ACK", originalMessageId: "MSG-001" }), "utf8");
      const acks = await rail.ingestAcks();
      assert.equal(acks[0].status, "ACK");
      assert.equal(store.getObject("KariKawariFlow", "flow-1")?.flowStatus, "settled");
      assert.equal(verifyAuditChain(store).ok, true);
      store.close();
      const live = new LiveSwiftNetRailAdapter();
      await assert.rejects(() => live.dispatch(base), (e: unknown) => e instanceof RailGateError && e.requiresOwner === true && e.gate === "ADR-0042-O1-O2-O5");
      await assert.rejects(() => live.ingestAcks(), RailGateError);
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
});

import { createDomainOsdkRuntime, computeValidationDigest } from "./runtime.mts";

describe("AWAI-4630 review: runtime domain wiring + durable read source", () => {
  const UETR2 = "f1e2d3c4-b5a6-4789-8abc-def012345678";
  function payload(action: string, extra: Record<string, unknown>): Record<string, unknown> {
    const base: Record<string, unknown> = { entityId: `rt-${action}-${Math.random().toString(36).slice(2, 8)}`, egressPermitted: false, executionMode: "VALIDATE_ONLY", governanceStatus: "admitted", createdAt: "2026-12-21T00:00:00.000Z", ...extra };
    base.validationDigest = computeValidationDigest(base);
    return base;
  }
  it("VALIDATE_ONLY computes digest without pre-supply; EXECUTE requires it", () => {
    const rt = createDomainOsdkRuntime();
    const noDigest: Record<string, unknown> = { entityId: "rt-discovery-1", bicCode: "DEUTDEFF", institutionName: "Deutsche Bank", countryCode: "DE", egressPermitted: false, executionMode: "VALIDATE_ONLY", governanceStatus: "admitted", createdAt: "2026-12-21T00:00:00.000Z" };
    const dry = rt.executeAction("register-kinyuu-kikan", "VALIDATE_ONLY", noDigest);
    assert.equal(dry.ok, true);
    assert.match(dry.receipt!.validationDigest, /^[0-9a-f]{64}$/);
    const execNoDigest = rt.executeAction("register-kinyuu-kikan", "VALIDATE_AND_EXECUTE", { ...noDigest, entityId: "rt-discovery-2" });
    assert.equal(execNoDigest.ok, false);
    const withDigest: Record<string, unknown> = { ...noDigest, entityId: "rt-discovery-3" };
    withDigest.validationDigest = computeValidationDigest(withDigest);
    assert.equal(rt.executeAction("register-kinyuu-kikan", "VALIDATE_AND_EXECUTE", withDigest).ok, true);
  });
  it("rejects invalid domain input in both modes fail-closed", () => {
    const rt = createDomainOsdkRuntime();
    assert.equal(rt.executeAction("register-kinyuu-kikan", "VALIDATE_ONLY", payload("register-kinyuu-kikan", { bicCode: "BAD", countryCode: "DE" })).ok, false);
    assert.equal(rt.executeAction("register-kinyuu-kikan", "VALIDATE_ONLY", payload("register-kinyuu-kikan", { bicCode: "DEUTDEFF", countryCode: "FR" })).ok, false);
    assert.equal(rt.executeAction("submit-sokin-message", "VALIDATE_ONLY", payload("submit-sokin-message", { messageId: "m1", senderBicCode: "DEUTDEFF", receiverBicCode: "CHASUS33", uetr: "bad", transferAmount: 100, currencyCode: "EUR" })).ok, false);
    assert.equal(rt.executeAction("submit-sokin-message", "VALIDATE_ONLY", payload("submit-sokin-message", { messageId: "m2", senderBicCode: "DEUTDEFF", receiverBicCode: "CHASUS33", uetr: UETR2, amountMinorUnits: 12.5, currencyCode: "EUR" })).ok, false);
    assert.equal(rt.executeAction("submit-sokin-message", "VALIDATE_AND_EXECUTE", payload("submit-sokin-message", { messageId: "m3", senderBicCode: "DEUTDEFF", receiverBicCode: "CHASUS33", uetr: UETR2, amountMinorUnits: 100, currencyCode: "eur" })).ok, false);
    // Screening mismatch: sanctioned input computed reject vs declared approve
    assert.equal(rt.executeAction("evaluate-shinsu-kettei", "VALIDATE_ONLY", payload("evaluate-shinsu-kettei", { screenedMessageId: "m1", decisionOutcome: "approve", sanctionedJurisdiction: true, coverPayment: false, amountMinorUnits: 100 })).ok, false);
    assert.equal(rt.executeAction("evaluate-shinsu-kettei", "VALIDATE_ONLY", payload("evaluate-shinsu-kettei", { screenedMessageId: "m1", decisionOutcome: "approve", sanctionedJurisdiction: false, coverPayment: false, amountMinorUnits: 100 })).ok, true);
  });
  it("FSM: advance against stored flow rejects backward/skip", () => {
    const rt = createDomainOsdkRuntime();
    const create = payload("advance-kari-kawari-flow", { flowReference: "F1", flowStatus: "pending", originatingBicCode: "DEUTDEFF", destinationBicCode: "CHASUS33" });
    assert.equal(rt.executeAction("advance-kari-kawari-flow", "VALIDATE_AND_EXECUTE", create).ok, true);
    const skip = payload("advance-kari-kawari-flow", { entityId: create.entityId, flowReference: "F1", flowStatus: "settled", originatingBicCode: "DEUTDEFF", destinationBicCode: "CHASUS33" });
    // duplicate PK also fails; use VALIDATE_ONLY to isolate FSM check
    assert.equal(rt.executeAction("advance-kari-kawari-flow", "VALIDATE_ONLY", skip).ok, false);
    const good = payload("advance-kari-kawari-flow", { entityId: `flow-next-${Math.random()}`, flowReference: "F1", flowStatus: "screened", originatingBicCode: "DEUTDEFF", destinationBicCode: "CHASUS33" });
    assert.equal(rt.executeAction("advance-kari-kawari-flow", "VALIDATE_ONLY", good).ok, true);
  });
  it("reopen -> listObjects returns persisted records; duplicate PK rejected", () => {
    const dir = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), "swift-rt-"));
    const dbPath = join(dir, "rt.sqlite");
    try {
      const rt1 = createDomainOsdkRuntime({ dbPath });
      const p1 = payload("register-kinyuu-kikan", { entityId: "DEUTDEFF", bicCode: "DEUTDEFF", institutionName: "Deutsche Bank", countryCode: "DE" });
      assert.equal(rt1.executeAction("register-kinyuu-kikan", "VALIDATE_AND_EXECUTE", p1).ok, true);
      rt1.closeDurableStore();
      const rt2 = createDomainOsdkRuntime({ dbPath });
      assert.equal(rt2.listObjects("KinyuuKikan").length, 1);
      assert.equal(rt2.listObjects("KinyuuKikan")[0].bicCode, "DEUTDEFF");
      assert.equal(rt2.executeAction("register-kinyuu-kikan", "VALIDATE_AND_EXECUTE", p1).ok, false);
      rt2.closeDurableStore();
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
