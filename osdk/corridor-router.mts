// Deterministic Dijkstra corridor router over the global rail registry
// (AWAI-4641 Track C, app-itonami-open-swift).
//
// Honesty rules: every live hop is requiresOwner=true, fees and FX are
// null/unverified unless caller supplies quotes, no FX is invented.
// Ties break deterministically by rail id and path string.

import { DomainValidationError, assertMinorUnits, assertValidCurrency } from "./domain.mts";
import { GLOBAL_RAILS, type GlobalRailProfile } from "./swiftnet-profile.mts";

export type CorridorHopKind = "domestic-ips" | "domestic-hvps" | "swiftnet-cbpr" | "crypto-fallback";

export interface CallerQuote {
  readonly railId?: string;
  readonly feeMinorUnits?: number;
  readonly feeCurrency?: string;
  readonly fxRate?: string;
}

export interface PlanPaymentCorridorInput {
  readonly fromCountryIso3: string;
  readonly toCountryIso3: string;
  readonly currency: string;
  readonly amountMinorUnits: number;
  readonly preferIso20022?: boolean;
  readonly allowCryptoFallback?: boolean;
  readonly callerQuotes?: readonly CallerQuote[];
}

export interface CorridorHop {
  readonly hopIndex: number;
  readonly fromCountryIso3: string;
  readonly toCountryIso3: string;
  readonly railId: string;
  readonly railKind: string;
  readonly hopKind: CorridorHopKind;
  readonly iso20022Ready: boolean;
  readonly edgeCost: number;
  readonly feeMinorUnits: number | null;
  readonly feeCurrency: string | null;
  readonly fxRate: string | null;
  readonly feeState: "quoted-by-caller" | "unverified";
  readonly requiresOwner: true;
}

export interface PaymentCorridorRoute {
  readonly fromCountryIso3: string;
  readonly toCountryIso3: string;
  readonly currency: string;
  readonly amountMinorUnits: number;
  readonly hops: readonly CorridorHop[];
  readonly totalCost: number;
  readonly totalFeeMinorUnits: number | null;
  readonly allIso20022: boolean;
  readonly requiresOwner: true;
  readonly verificationState: "hypothesis";
  readonly feeState: "quoted-by-caller" | "unverified";
  readonly note: string;
}

function assertCountry(value: unknown, field: string): string {
  if (typeof value !== "string" || !/^[A-Z]{3}$/.test(value)) throw new DomainValidationError("INVALID_COUNTRY", field + " must be ISO 3166-1 alpha-3 uppercase");
  return value;
}

function railsInCountry(countryIso3: string, currency: string): GlobalRailProfile[] {
  return GLOBAL_RAILS.filter((r) => r.countryIso3 === countryIso3 && (r.currencies as readonly string[]).includes(currency)).sort((a, b) => a.id.localeCompare(b.id));
}

function domesticHopKind(rail: GlobalRailProfile): CorridorHopKind {
  return rail.railKind === "IPS" ? "domestic-ips" : "domestic-hvps";
}

function edgeCostFor(rail: GlobalRailProfile | null, preferIso20022: boolean, kind: CorridorHopKind): number {
  if (kind === "crypto-fallback") return 100;
  const isoPenalty = rail && !rail.iso20022Ready && preferIso20022 ? 50 : 0;
  const kindBase = kind === "domestic-ips" ? 1 : kind === "domestic-hvps" ? 2 : 10;
  return kindBase + isoPenalty;
}

interface Edge {
  from: string;
  to: string;
  railId: string;
  railKind: string;
  hopKind: CorridorHopKind;
  iso20022Ready: boolean;
  cost: number;
}

function bestDomesticEdge(countryIso3: string, currency: string, preferIso20022: boolean): Edge | null {
  const rails = railsInCountry(countryIso3, currency);
  if (rails.length === 0) return null;
  let best: Edge | null = null;
  for (const rail of rails) {
    const kind = domesticHopKind(rail);
    const e: Edge = { from: countryIso3, to: countryIso3, railId: rail.id, railKind: rail.railKind, hopKind: kind, iso20022Ready: rail.iso20022Ready, cost: edgeCostFor(rail, preferIso20022, kind) };
    if (best === null || e.cost < best.cost || (e.cost === best.cost && e.railId < best.railId)) best = e;
  }
  return best;
}

function candidateRoutes(input: { fromCountryIso3: string; toCountryIso3: string; currency: string; preferIso20022: boolean; allowCryptoFallback: boolean }): Edge[][] {
  const candidates: Edge[][] = [];
  const fromDom = bestDomesticEdge(input.fromCountryIso3, input.currency, input.preferIso20022);
  const toDom = bestDomesticEdge(input.toCountryIso3, input.currency, input.preferIso20022);
  const cbpr: Edge = { from: input.fromCountryIso3, to: input.toCountryIso3, railId: "swiftnet-cbpr", railKind: "SWIFTNet", hopKind: "swiftnet-cbpr", iso20022Ready: true, cost: edgeCostFor(null, input.preferIso20022, "swiftnet-cbpr") };
  if (input.fromCountryIso3 === input.toCountryIso3) {
    if (fromDom) candidates.push([fromDom]);
    if (input.allowCryptoFallback) candidates.push([{ from: input.fromCountryIso3, to: input.toCountryIso3, railId: "x402-usdc-base", railKind: "CRYPTO", hopKind: "crypto-fallback", iso20022Ready: false, cost: edgeCostFor(null, input.preferIso20022, "crypto-fallback") }]);
    return candidates;
  }
  const direct: Edge[] = [];
  if (fromDom) direct.push(fromDom);
  direct.push(cbpr);
  if (toDom) direct.push(toDom);
  candidates.push(direct);
  if (fromDom && toDom) candidates.push([fromDom, toDom]);
  if (input.allowCryptoFallback) {
    const crypto: Edge = { from: input.fromCountryIso3, to: input.toCountryIso3, railId: "x402-usdc-base", railKind: "CRYPTO", hopKind: "crypto-fallback", iso20022Ready: false, cost: edgeCostFor(null, input.preferIso20022, "crypto-fallback") };
    const via: Edge[] = [];
    if (fromDom) via.push(fromDom);
    via.push(crypto);
    if (toDom) via.push(toDom);
    candidates.push(via);
  }
  return candidates;
}

function routeCost(edges: readonly Edge[]): number { return edges.reduce((s, e) => s + e.cost, 0); }
function routeKey(edges: readonly Edge[]): string { return edges.map((e) => e.from + "->" + e.to + ":" + e.railId).join(";"); }

function planWithDijkstra(input: PlanPaymentCorridorInput): Edge[] {
  const fromCountryIso3 = assertCountry(input.fromCountryIso3, "fromCountryIso3");
  const toCountryIso3 = assertCountry(input.toCountryIso3, "toCountryIso3");
  assertValidCurrency(input.currency);
  assertMinorUnits(input.amountMinorUnits, { positive: true, field: "amountMinorUnits" });
  const preferIso20022 = input.preferIso20022 ?? false;
  const allowCryptoFallback = input.allowCryptoFallback ?? false;
  const candidates = candidateRoutes({ fromCountryIso3, toCountryIso3, currency: input.currency, preferIso20022, allowCryptoFallback });
  if (candidates.length === 0) throw new DomainValidationError("NO_CORRIDOR_ROUTE", "No corridor route for " + fromCountryIso3 + "->" + toCountryIso3 + " in " + input.currency + " (structural registry only; live rails require owner gate)");
  candidates.sort((a, b) => { const dc = routeCost(a) - routeCost(b); if (dc !== 0) return dc; return routeKey(a).localeCompare(routeKey(b)); });
  return candidates[0];
}

function quoteForRail(quotes: readonly CallerQuote[], railId: string): CallerQuote | undefined {
  return quotes.find((q) => q.railId === railId);
}

function validatedQuote(q: CallerQuote | undefined, currency: string): { feeMinorUnits: number | null; feeCurrency: string | null; fxRate: string | null } {
  if (!q) return { feeMinorUnits: null, feeCurrency: null, fxRate: null };
  let fee = q.feeMinorUnits ?? null;
  if (fee !== null) { assertMinorUnits(fee, { field: "callerQuotes.feeMinorUnits" }); }
  let feeCcy = q.feeCurrency ?? null;
  if (feeCcy !== null) assertValidCurrency(feeCcy);
  if (fee !== null && feeCcy === null) feeCcy = currency;
  let fx = q.fxRate ?? null;
  if (fx !== null && (typeof fx !== "string" || !fx.trim())) throw new DomainValidationError("INVALID_FX_RATE", "caller fxRate must be a non-empty string");
  return { feeMinorUnits: fee, feeCurrency: feeCcy, fxRate: fx };
}

export function planPaymentCorridor(input: PlanPaymentCorridorInput): PaymentCorridorRoute {
  if (!input || typeof input !== "object") throw new DomainValidationError("INVALID_INPUT", "planPaymentCorridor input required");
  const edges = planWithDijkstra(input);
  const quotes = input.callerQuotes ?? [];
  if (!Array.isArray(quotes)) throw new DomainValidationError("INVALID_QUOTES", "callerQuotes must be an array when supplied");
  const hops: CorridorHop[] = edges.map((e, idx) => {
    const q = validatedQuote(quoteForRail(quotes, e.railId), input.currency);
    const hasQuote = q.feeMinorUnits !== null || q.fxRate !== null;
    return { hopIndex: idx, fromCountryIso3: e.from, toCountryIso3: e.to, railId: e.railId, railKind: e.railKind, hopKind: e.hopKind, iso20022Ready: e.iso20022Ready, edgeCost: e.cost, feeMinorUnits: q.feeMinorUnits, feeCurrency: q.feeCurrency, fxRate: q.fxRate, feeState: hasQuote ? "quoted-by-caller" : "unverified", requiresOwner: true };
  });
  const anyFee = hops.some((h) => h.feeMinorUnits !== null);
  const everyFee = hops.length > 0 && hops.every((h) => h.feeMinorUnits !== null);
  const totalFee = everyFee ? hops.reduce((s, h) => s + (h.feeMinorUnits ?? 0), 0) : null;
  const anyQuote = hops.some((h) => h.feeState === "quoted-by-caller");
  void anyFee;
  return { fromCountryIso3: input.fromCountryIso3, toCountryIso3: input.toCountryIso3, currency: input.currency, amountMinorUnits: input.amountMinorUnits, hops, totalCost: routeCost(edges), totalFeeMinorUnits: totalFee, allIso20022: hops.every((h) => h.iso20022Ready), requiresOwner: true, verificationState: "hypothesis", feeState: anyQuote && everyFee ? "quoted-by-caller" : "unverified", note: "Structural corridor plan over the hypothesis rail registry. Every live hop requiresOwner=true. Fees/FX are unverified unless callerQuotes supply them; no FX conversion is invented." };
}
