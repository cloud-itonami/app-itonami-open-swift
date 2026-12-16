export const REPO_FULL_NAME = "cloud-itonami/app-itonami-open-swift" as const;
export const ONTOLOGY_RID = "ri.ontology.main.ontology.cloud-itonami-app-itonami-open-swift-v1" as const;
export const ONTOLOGY_NAMESPACE = "cloud.itonami.openswiftinterbankmessaging" as const;
export const ONTOLOGY_API_NAME = "cloudItonamiAppItonamiOpenSwift" as const;
export const ONTOLOGY_DISPLAY_NAME = "Open-Swift Interbank Payment Messaging" as const;
export const ONTOLOGY_SUMMARY = "Ontology for interbank payment messaging (ISO 20022 / pacs.008 equivalent) covering financial institution registration, customer remittance messages, credit transfer flows, screening decisions, and is" as const;
export const INTERFACE_API_NAME = "gov.DomainGovernedArtifact" as const;
export const CROSS_ONTOLOGY_MODE = true as const;
export const ONTOLOGY_VERIFICATION_STATE = "hypothesis" as const;
export const CANONICAL_PARENT_OBJECT = "oac.SekaiShushuDomain" as const;
export const CANONICAL_PARENT_INTERFACE = "gov.DomainGovernedArtifact" as const;
export const IMPORTED_ONTOLOGY_REFS = ["west-manifest.governance-core (gov.DomainGovernedArtifact, gov.RepositoryAnchor)","itonami.oac.keisan.shushu (oac.SekaiShushuDomain)"] as const;
export const CROSS_ONTOLOGY_LINKS = [
  {
    "apiName": "openSwiftInterbankMessagingToRepositoryAnchor",
    "fromObject": "KinyuuKikan",
    "targetObject": "gov.RepositoryAnchor",
    "targetOntology": "west-manifest.governance-core",
    "foreignKey": "repositoryAnchorId"
  },
  {
    "apiName": "openSwiftInterbankMessagingToCanonicalParent",
    "fromObject": "KinyuuKikan",
    "targetObject": "oac.SekaiShushuDomain",
    "targetOntology": "itonami.oac.keisan.shushu",
    "foreignKey": "canonicalTargetId"
  }
] as const;
export const MD_DOCS_INDEXED = 3 as const;
export const SDK_PACKAGE_NAME = "@itonami/open-swift-interbank-messaging-osdk/1" as const;
export const GREEN_CROSS_ADR = "ADR-2608130100" as const;
export const CREDENTIAL_CARDS_ADR = "ADR-0093" as const;
export const RESERVED_YATAVERSE_PORT = 8788 as const;

export const EXECUTION_MODES = ["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"] as const;
export type ExecutionMode = (typeof EXECUTION_MODES)[number];

export const GOVERNANCE_STATUSES = ["admitted", "passed", "recorded", "blocked"] as const;
export type GovernanceStatus = (typeof GOVERNANCE_STATUSES)[number];

export const OBJECT_TYPE_PRIMARY_KEYS = {
  "KinyuuKikan": "entityId",
  "KikanTourokuRequest": "entityId",
  "KokyakuSokinMessage": "entityId",
  "KariKawariFlow": "entityId",
  "ShinsuKettei": "entityId",
  "KakuninTouhatsu": "entityId"
} as const;
export const ACTION_BINDINGS = {
  "register-kinyuu-kikan": {
    "objectType": "KinyuuKikan",
    "primaryKey": "entityId"
  },
  "approve-touroku-request": {
    "objectType": "KikanTourokuRequest",
    "primaryKey": "entityId"
  },
  "submit-sokin-message": {
    "objectType": "KokyakuSokinMessage",
    "primaryKey": "entityId"
  },
  "evaluate-shinsu-kettei": {
    "objectType": "ShinsuKettei",
    "primaryKey": "entityId"
  },
  "issue-kakunin-touhatsu": {
    "objectType": "KakuninTouhatsu",
    "primaryKey": "entityId"
  },
  "advance-kari-kawari-flow": {
    "objectType": "KariKawariFlow",
    "primaryKey": "entityId"
  }
} as const;
export type ActionApiName = keyof typeof ACTION_BINDINGS;
