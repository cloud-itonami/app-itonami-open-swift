<!-- Auto-generated from osdk/ontology.mts + osdk/ontology.oac.kotoba. Do not hand-edit. -->
# cloud-itonami/app-itonami-open-swift — Palantir OSDK & Kotoba OaC

- **Ontology RID**: `ri.ontology.main.ontology.cloud-itonami-app-itonami-open-swift-v1`
- **Display Name**: Open-Swift Interbank Payment Messaging
- **Verification State**: `hypothesis`
- **Canonical Interface**: `gov.DomainGovernedArtifact` (zero local interface duplication)
- **Canonical Parent Target**: `oac.SekaiShushuDomain`
- **Cross-Ontology Links (2)**: `openSwiftInterbankMessagingToRepositoryAnchor` -> `gov.RepositoryAnchor`, `openSwiftInterbankMessagingToCanonicalParent` -> `oac.SekaiShushuDomain`
- **Indexed Markdown Artifacts**: 3 (`osdk/docs-manifest.oac.kotoba`)

## Local ObjectTypes (6)
- `KinyuuKikan` (PK: `entityId`) — A participating financial institution (bank) in the interbank messaging network, identified by BIC code.
- `KikanTourokuRequest` (PK: `entityId`) — A request to register a new financial institution into the interbank messaging network.
- `KokyakuSokinMessage` (PK: `entityId`) — A customer-initiated remittance message (pacs.008 equivalent) to be transferred between financial institutions.
- `KariKawariFlow` (PK: `entityId`) — A credit transfer flow tracking the lifecycle of a funds movement between institutions, modeled after BPMN credit-transfer process.
- `ShinsuKettei` (PK: `entityId`) — A screening decision record produced by the DMN screening process for remittance messages.
- `KakuninTouhatsu` (PK: `entityId`) — An authenticated and issued payment instruction ready for settlement in the interbank network.


## AWAI-4630 — Real logic, durable store & sandbox rail

- `domain.mts` — BIC (ISO 9362), IBAN (ISO 13616 mod-97), UETR (lowercase UUIDv4), integer minor-unit + ISO 4217 validators; `pain.001.001.09` / `pacs.008.001.08` XML builder and strict parser (escapes XML, rejects DOCTYPE/comments/unknown entities/`CtrlSum` mismatch/bad BIC/IBAN/UETR); deterministic DMN-equivalent screening (`approve`/`escalate`/`reject` over supplied inputs only, mirroring `dmn/screening.dmn` FIRST policy, zero fabricated sanctions claims); monotonic `KariKawariFlow` FSM (`pending -> screened -> approved -> dispatched -> settled`, `rejected` terminal); `pacs.002` ACK/NACK reconciliation and `KakuninTouhatsu` SHA-256 digest binding.
- `sqlite-store.mts` — Node 24 `node:sqlite` (`DatabaseSync`, WAL, `synchronous=FULL`, zero extra deps) durable store for all 6 ObjectTypes plus append-only SHA-256 hash-chained `audit_ledger` (`entry_hash = sha256(prev_hash + canonical_json)`). Supports `:memory:` and file-backed `dbPath` with `BEGIN IMMEDIATE` transactions. `verifyAuditChain()` detects tampering.
- `queries.mts` — read-only Functions `getInstitutionByBic`, `listPendingTransfers`, `reconcileFlowStatus`, `verifyAuditChain`, exported from `runtime.mts`. `@osdk/maker` 0.95 function discovery requires `@foundry/functions-typescript-osdk-discovery`, which is not a dependency of this package, so `defineQuery` is not cleanly supported; these remain honest typed local-inprocess Functions.
- `rail-adapter.mts` — `LocalFileDropSwiftRailAdapter` (sandbox file-drop: writes validated pacs.008 XML to an explicit outbox dir, ingests pacs.002 ACK/NACK from an inbox dir) and `LiveSwiftNetRailAdapter` (strictly fail-closed `RailGateError`, `requiresOwner: true`, gate `ADR-0042-O1-O2-O5`, never touches the network).
- Runtime strictness — `VALIDATE_ONLY -> VALIDATE_AND_EXECUTE` now requires a present matching `validationDigest` in both modes, so validation errors fail closed during `VALIDATE_ONLY`. Pass `{ dbPath }` to `createDomainOsdkRuntime()` to mirror executed records into the durable store.
- Tests — `domain-rail.test.mts` covers validators, XML roundtrip + negative controls, FSM, pacs.002, SQLite reload persistence + tamper detection, sandbox file-drop roundtrip, and live fail-closed refusal. Run with `pnpm run check` on Node 24 (`/opt/homebrew/opt/node@24/bin`).
- Preserved — `kotoba/` (sha256-pinned) and `src/openswift/*.cljk` are untouched.
