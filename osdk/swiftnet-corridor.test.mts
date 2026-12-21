import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildPacs008, DomainValidationError } from "./domain.mts";
import { openSwiftSqliteStore } from "./sqlite-store.mts";
import {
  SWIFTNET_SERVICES,
  GLOBAL_RAILS,
  LiveSwiftNetGateError,
  LiveSwiftNetAllianceAdapter,
  LocalInterActFileActSandbox,
  buildBusinessApplicationHeader,
  parseBusinessApplicationHeader,
  buildSwiftNetEnvelope,
  parseSwiftNetEnvelope,
  buildPacs004,
  parsePacs004,
  buildPacs009,
  parsePacs009,
  buildCamt054,
  parseCamt054,
  buildGpiStatusEnvelope,
} from "./swiftnet-profile.mts";
import { planPaymentCorridor } from "./corridor-router.mts";

const UETR = "f1e2d3c4-b5a6-4789-8abc-def012345678";
const TS = "2026-12-21T00:00:00.000Z";

describe("AWAI-4641 Track C SWIFTNet profiles and BAH", () => {
  it("exposes five structural SWIFTNet services with no live access claimed", () => {
    assert.deepEqual(SWIFTNET_SERVICES.map((s) => s.id), ["FIN", "FINplus", "InterAct", "FileAct", "SWIFT-gpi-UETR"]);
    for (const s of SWIFTNET_SERVICES) {
      assert.equal(s.liveAccessClaimed, false);
      assert.equal(s.verificationState, "hypothesis");
    }
  });
  it("builds and strictly parses head.001.001.02 BAH", () => {
    const xml = buildBusinessApplicationHeader({ senderBic: "DEUTDEFF", receiverBic: "CHASUS33XXX", messageId: "BAH-1", creationDateTime: TS, service: "FINplus", uetr: UETR });
    const parsed = parseBusinessApplicationHeader(xml);
    assert.equal(parsed.senderBic, "DEUTDEFF");
    assert.equal(parsed.receiverBic, "CHASUS33XXX");
    assert.equal(parsed.service, "FINplus");
    assert.equal(parsed.uetr, UETR);
    assert.equal(parsed.priority, "NORM");
    assert.throws(() => buildBusinessApplicationHeader({ senderBic: "bad", receiverBic: "CHASUS33XXX", messageId: "BAH-1", creationDateTime: TS, service: "FINplus" }), DomainValidationError);
    assert.throws(() => parseBusinessApplicationHeader(xml.replace("<MsgId>BAH-1</MsgId>", "")), DomainValidationError);
  });
  it("rejects DOCTYPE, comments and unknown entities in envelopes", () => {
    const pacs = buildPacs008({ messageId: "MSG-1", creationDateTime: TS, uetr: UETR, debtorBic: "DEUTDEFF", creditorBic: "CHASUS33XXX", amountMinorUnits: 100, currency: "EUR" });
    const env = buildSwiftNetEnvelope({ senderBic: "DEUTDEFF", receiverBic: "CHASUS33XXX", messageId: "BAH-1", creationDateTime: TS, service: "FINplus", uetr: UETR }, pacs);
    assert.throws(() => parseSwiftNetEnvelope(env.replace("<AppHdr>", "<!DOCTYPE x><AppHdr>")), DomainValidationError);
    assert.throws(() => parseSwiftNetEnvelope(env.replace("<AppHdr>", "<!-- c --><AppHdr>")), DomainValidationError);
    assert.throws(() => parseSwiftNetEnvelope(env.replace("DEUTDEFF", "&bogus;DEUTDEFF")), DomainValidationError);
  });
});

describe("AWAI-4641 pacs.009, pacs.004 and camt.054 structural shapes", () => {
  it("roundtrips pacs.009 FI-to-FI transfer", () => {
    const xml = buildPacs009({ messageId: "FI-1", creationDateTime: TS, uetr: UETR, debtorBic: "DEUTDEFF", creditorBic: "CHASUS33XXX", amountMinorUnits: 999, currency: "USD" });
    const parsed = parsePacs009(xml);
    assert.equal(parsed.amountMinorUnits, 999);
    assert.equal(parsed.uetr, UETR);
    assert.equal(parsed.kind, "pacs.009.001.08");
    assert.throws(() => buildPacs009({ messageId: "FI-1", creationDateTime: TS, uetr: UETR, debtorBic: "DEUTDEFF", creditorBic: "CHASUS33XXX", amountMinorUnits: 12.5, currency: "USD" }), DomainValidationError);
  });
  it("roundtrips pacs.004 payment return", () => {
    const xml = buildPacs004({ messageId: "RET-1", creationDateTime: TS, uetr: UETR, originalMessageId: "MSG-1", returnedAmountMinorUnits: 100, currency: "EUR", returnReasonCode: "AC01" });
    const parsed = parsePacs004(xml);
    assert.equal(parsed.returnedAmountMinorUnits, 100);
    assert.equal(parsed.returnReasonCode, "AC01");
  });
  it("roundtrips camt.054 debit/credit notification with IBAN and account-id forms", () => {
    const byIban = buildCamt054({ messageId: "N1", creationDateTime: TS, uetr: UETR, accountIban: "DE89370400440532013000", amountMinorUnits: 500, currency: "EUR", creditDebitIndicator: "CRDT" });
    const p1 = parseCamt054(byIban);
    assert.equal(p1.accountIban, "DE89370400440532013000");
    assert.equal(p1.creditDebitIndicator, "CRDT");
    const byId = buildCamt054({ messageId: "N2", creationDateTime: TS, accountId: "acct-9", amountMinorUnits: 700, currency: "EUR", creditDebitIndicator: "DBIT" });
    const p2 = parseCamt054(byId);
    assert.equal(p2.accountId, "acct-9");
    assert.equal(p2.creditDebitIndicator, "DBIT");
    assert.throws(() => buildCamt054({ messageId: "N3", creationDateTime: TS, amountMinorUnits: 500, currency: "EUR", creditDebitIndicator: "CRDT" }), DomainValidationError);
  });
  it("gpi envelope carries no live claim", () => {
    const env = buildGpiStatusEnvelope({ uetr: UETR, trackingStatus: "ACSP" });
    assert.equal(env.liveAccessClaimed, false);
    assert.equal(env.requiresOwner, true);
    assert.equal(env.verificationState, "hypothesis");
  });
});

describe("AWAI-4641 global rail registry", () => {
  it("lists all 14 required HVPS/IPS rails as hypothesis with requiresOwner", () => {
    const ids = GLOBAL_RAILS.map((r) => r.id);
    for (const id of ["fedwire", "chips", "fednow", "t2-target2", "sepa-sct-inst", "chaps", "fps", "boj-net", "zenginkyo", "cips", "pix", "upi", "paynow-fast", "npp"]) {
      assert.ok(ids.includes(id), "missing rail " + id);
    }
    assert.equal(GLOBAL_RAILS.length, 14);
    for (const r of GLOBAL_RAILS) { assert.equal(r.verificationState, "hypothesis"); assert.equal(r.requiresOwner, true); }
    const fed = GLOBAL_RAILS.find((r) => r.id === "fedwire");
    assert.equal(fed?.iso20022Ready, true);
    const pix = GLOBAL_RAILS.find((r) => r.id === "pix");
    assert.equal(pix?.iso20022Ready, false);
  });
});

describe("AWAI-4641 corridor router", () => {
  it("plans domestic USD via FedNow and cross-border via CBPR+ with unverified fees", () => {
    const dom = planPaymentCorridor({ fromCountryIso3: "USA", toCountryIso3: "USA", currency: "USD", amountMinorUnits: 500 });
    assert.equal(dom.hops.length, 1);
    assert.equal(dom.hops[0].railId, "fednow");
    assert.equal(dom.feeState, "unverified");
    assert.equal(dom.totalFeeMinorUnits, null);
    assert.equal(dom.requiresOwner, true);
    const cross = planPaymentCorridor({ fromCountryIso3: "USA", toCountryIso3: "DEU", currency: "USD", amountMinorUnits: 10000 });
    assert.ok(cross.hops.some((h) => h.hopKind === "swiftnet-cbpr"));
    assert.equal(cross.allIso20022, true);
    for (const h of cross.hops) { assert.equal(h.requiresOwner, true); assert.equal(h.feeMinorUnits, null); assert.equal(h.fxRate, null); }
  });
  it("is deterministic and honours caller-supplied quotes only", () => {
    const a = planPaymentCorridor({ fromCountryIso3: "GBR", toCountryIso3: "GBR", currency: "GBP", amountMinorUnits: 700 });
    const b = planPaymentCorridor({ fromCountryIso3: "GBR", toCountryIso3: "GBR", currency: "GBP", amountMinorUnits: 700 });
    assert.deepEqual(a, b);
    const quoted = planPaymentCorridor({ fromCountryIso3: "USA", toCountryIso3: "USA", currency: "USD", amountMinorUnits: 500, callerQuotes: [{ railId: "fednow", feeMinorUnits: 25, feeCurrency: "USD" }] });
    assert.equal(quoted.hops[0].feeMinorUnits, 25);
    assert.equal(quoted.hops[0].feeState, "quoted-by-caller");
    assert.equal(quoted.totalFeeMinorUnits, 25);
  });
  it("only uses crypto fallback when explicitly allowed and rejects bad inputs", () => {
    const noCrypto = planPaymentCorridor({ fromCountryIso3: "FRA", toCountryIso3: "DEU", currency: "EUR", amountMinorUnits: 500 });
    assert.ok(!noCrypto.hops.some((h) => h.hopKind === "crypto-fallback"));
    const withCrypto = planPaymentCorridor({ fromCountryIso3: "FRA", toCountryIso3: "DEU", currency: "EUR", amountMinorUnits: 500, allowCryptoFallback: true });
    assert.ok(withCrypto.hops.some((h) => h.hopKind === "swiftnet-cbpr"));
    assert.ok(withCrypto.totalCost < 100);
    assert.throws(() => planPaymentCorridor({ fromCountryIso3: "US", toCountryIso3: "USA", currency: "USD", amountMinorUnits: 500 }), DomainValidationError);
    assert.throws(() => planPaymentCorridor({ fromCountryIso3: "USA", toCountryIso3: "USA", currency: "USD", amountMinorUnits: 12.5 }), DomainValidationError);
    assert.throws(() => planPaymentCorridor({ fromCountryIso3: "USA", toCountryIso3: "USA", currency: "usd", amountMinorUnits: 500 }), DomainValidationError);
  });
});

describe("AWAI-4641 local sandbox and live gate", () => {
  it("roundtrips envelope pacs.008 to pacs.002 ACK plus camt.054 and persists audit chain", () => {
    const store = openSwiftSqliteStore(":memory:");
    try {
      const sb = new LocalInterActFileActSandbox({ store });
      const pacs = buildPacs008({ messageId: "MSG-1", creationDateTime: TS, uetr: UETR, debtorBic: "DEUTDEFF", creditorBic: "CHASUS33XXX", amountMinorUnits: 12345, currency: "EUR", debtorAccountIban: "DE89370400440532013000", creditorAccountIban: "DE89370400440532013000" });
      const env = buildSwiftNetEnvelope({ senderBic: "DEUTDEFF", receiverBic: "CHASUS33XXX", messageId: "BAH-1", creationDateTime: TS, service: "FINplus", uetr: UETR }, pacs);
      const parsedEnv = parseSwiftNetEnvelope(env);
      assert.equal(parsedEnv.payloadKind, "pacs.008.001.08");
      const res = sb.processEnvelope(env);
      assert.equal(res.pacs002Status, "ACK");
      assert.equal(res.uetr, UETR);
      assert.equal(res.requiresOwner, true);
      assert.ok(res.camt054Xml.includes("DE89370400440532013000"));
      assert.ok(res.pacs002EnvelopeXml.includes("pacs.002.001.10"));
      assert.equal(store.verifyAuditChain().ok, true);
      assert.equal(store.listObjects("KariKawariFlow").length, 1);
    } finally { store.close(); }
  });
  it("live Alliance adapter fails closed on every operation", async () => {
    const live = new LiveSwiftNetAllianceAdapter();
    assert.equal(live.requiresOwner, true);
    assert.equal(live.gate, "SWIFTNET-ALLIANCE-RMA-ADR-0042");
    await assert.rejects(() => live.dispatch({}), (e: unknown) => e instanceof LiveSwiftNetGateError && e.requiresOwner === true && e.gate === "SWIFTNET-ALLIANCE-RMA-ADR-0042");
    await assert.rejects(() => live.ingest({}), LiveSwiftNetGateError);
    await assert.rejects(() => live.sendFile({}), LiveSwiftNetGateError);
    await assert.rejects(() => live.getGpiStatus(UETR), LiveSwiftNetGateError);
  });
});
