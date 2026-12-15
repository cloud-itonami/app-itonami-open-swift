export const REPO_FULL_NAME = "cloud-itonami/app-itonami-open-swift" as const;
export const ONTOLOGY_RID = "ri.ontology.main.ontology.cloud-itonami-app-itonami-open-swift-v1" as const;
export const ONTOLOGY_NAMESPACE = "cloud.itonami.openswiftinterbankmessaging" as const;
export const ONTOLOGY_API_NAME = "cloudItonamiAppItonamiOpenSwift" as const;
export const ONTOLOGY_DISPLAY_NAME = "Open-Swift Interbank Payment Messaging Ontology" as const;
export const ONTOLOGY_SUMMARY = "Ontology for interbank payment messaging covering financial institutions, customer remittance messages, ACK/NACK acknowledgements, screening decisions, and credit transfer workflows modeled after ISO" as const;
export const INTERFACE_API_NAME = "DomainGovernedArtifact" as const;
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
  "KokyakuSokinMessage": "entityId",
  "KakuninTouhatsu": "entityId",
  "ShinsuKettei": "entityId",
  "KariKawariFlow": "entityId",
  "KikanTourokuRequest": "entityId"
} as const;
export const ACTION_BINDINGS = {
  "register-kinyuu-kikan": {
    "objectType": "KinyuuKikan",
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
  },
  "approve-touroku-request": {
    "objectType": "KikanTourokuRequest",
    "primaryKey": "entityId"
  }
} as const;
export type ActionApiName = keyof typeof ACTION_BINDINGS;
