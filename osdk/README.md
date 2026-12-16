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
