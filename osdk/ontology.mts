import {
  type InterfaceType,
  type ObjectType,
  OntologyEntityTypeEnum,
  defineCreateObjectAction,
  defineLink,
  defineObject,
  importOntologyEntity,
  importSharedPropertyType,
} from "@osdk/maker";

const str = () => ({ type: "string" as const });
const int = () => ({ type: "integer" as const });
const dbl = () => ({ type: "double" as const });
const bool = () => ({ type: "boolean" as const });
const ts = () => ({ type: "timestamp" as const });

const oneOf = (values: readonly string[]) => ({
  type: "oneOf" as const,
  oneOf: values.map((value) => ({
    label: value,
    value: { type: "string" as const, string: value },
  })),
});

const reqStr = () => ({ customParameterType: "string" as const, required: true });
const reqInt = () => ({ customParameterType: "integer" as const, required: true });
const reqDbl = () => ({ customParameterType: "double" as const, required: true });
const reqBool = () => ({ customParameterType: "boolean" as const, required: true });
const reqTs = () => ({ customParameterType: "timestamp" as const, required: true });
const reqChoice = (values: readonly string[]) => ({
  customParameterType: "string" as const,
  required: true,
  allowedValues: oneOf(values),
});

// Canonical SharedPropertyTypes imported from com-junkawasaki/west-manifest governance-core (zero local duplication)
export const sptValidationDigest = importSharedPropertyType({
  apiName: "validationDigest",
  packageName: "gov",
  typeHint: "string",
});
export const sptExecutionMode = importSharedPropertyType({
  apiName: "executionMode",
  packageName: "gov",
  typeHint: "string",
});
export const sptEgressPermitted = importSharedPropertyType({
  apiName: "egressPermitted",
  packageName: "gov",
  typeHint: "boolean",
});
export const sptGovernanceStatus = importSharedPropertyType({
  apiName: "governanceStatus",
  packageName: "gov",
  typeHint: "string",
});

// Canonical InterfaceType imported from west-manifest.governance-core
export const extDomainGovernedArtifact = {
  __type: OntologyEntityTypeEnum.INTERFACE_TYPE,
  apiName: "gov.DomainGovernedArtifact",
  displayMetadata: {
    displayName: "DomainGovernedArtifact",
    description: "Canonical governed artifact interface imported from west-manifest governance-core.",
  },
  status: { type: "active" as const },
  extendsInterfaces: [],
  links: [],
  propertiesV2: {
    "gov.validationDigest": { required: true, sharedPropertyType: sptValidationDigest },
    "gov.executionMode": { required: true, sharedPropertyType: sptExecutionMode },
    "gov.egressPermitted": { required: true, sharedPropertyType: sptEgressPermitted },
    "gov.governanceStatus": { required: true, sharedPropertyType: sptGovernanceStatus },
  },
  propertiesV3: {
    "gov.validationDigest": { required: true, sharedPropertyType: sptValidationDigest },
    "gov.executionMode": { required: true, sharedPropertyType: sptExecutionMode },
    "gov.egressPermitted": { required: true, sharedPropertyType: sptEgressPermitted },
    "gov.governanceStatus": { required: true, sharedPropertyType: sptGovernanceStatus },
  },
} as const;
importOntologyEntity(extDomainGovernedArtifact as unknown as Parameters<typeof importOntologyEntity>[0]);

// Canonical parent ObjectTypes imported for cross-ontology defineLink
export const extRepositoryAnchor = {
  __type: OntologyEntityTypeEnum.OBJECT_TYPE,
  apiName: "gov.RepositoryAnchor",
  displayName: "Repository Anchor",
  pluralDisplayName: "Repository Anchors",
  primaryKeyPropertyApiName: "repoId",
  titlePropertyApiName: "repoId",
  properties: [
    { apiName: "repoId", type: "string", displayName: "Repository ID" },
    { apiName: "org", type: "string", displayName: "Owned Organization" },
    { apiName: "verificationState", type: "string", displayName: "Verification State" },
  ],
} as const;
importOntologyEntity(extRepositoryAnchor as unknown as Parameters<typeof importOntologyEntity>[0]);

export const extCanonicalParent = {
  __type: OntologyEntityTypeEnum.OBJECT_TYPE,
  apiName: "oac.SekaiShushuDomain",
  displayName: "Sekai Shushu Domain",
  pluralDisplayName: "Sekai Shushu Domains",
  primaryKeyPropertyApiName: "domainId",
  titlePropertyApiName: "domainId",
  properties: [
    { apiName: "domainId", type: "string", displayName: "Canonical Parent ID" },
    { apiName: "canonicalCode", type: "string", displayName: "Canonical Code" },
  ],
} as const;
importOntologyEntity(extCanonicalParent as unknown as Parameters<typeof importOntologyEntity>[0]);

const interfaceMapping = [
  {
    implements: extDomainGovernedArtifact as unknown as InterfaceType,
    propertyMapping: [
      { interfaceProperty: "gov.validationDigest", mapsTo: "validationDigest" },
      { interfaceProperty: "gov.executionMode", mapsTo: "executionMode" },
      { interfaceProperty: "gov.egressPermitted", mapsTo: "egressPermitted" },
      { interfaceProperty: "gov.governanceStatus", mapsTo: "governanceStatus" },
    ],
  },
];

export const objKinyuuKikan = defineObject({
  apiName: "KinyuuKikan",
  displayName: "Financial Institution",
  pluralDisplayName: "Financial Institutions",
  description: "A participating financial institution (bank) in the interbank messaging network, identified by BIC code.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    bicCode: str(),
    institutionName: str(),
    countryCode: str(),
    registrationDate: ts(),
    isActive: bool(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objKikanTourokuRequest = defineObject({
  apiName: "KikanTourokuRequest",
  displayName: "Institution Registration Request",
  pluralDisplayName: "Institution Registration Requests",
  description: "A request to register a new financial institution into the interbank messaging network.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    proposedBicCode: str(),
    proposedInstitutionName: str(),
    proposedCountryCode: str(),
    submissionDate: ts(),
    approvalStatus: str(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objKokyakuSokinMessage = defineObject({
  apiName: "KokyakuSokinMessage",
  displayName: "Customer Remittance Message",
  pluralDisplayName: "Customer Remittance Messages",
  description: "A customer-initiated remittance message (pacs.008 equivalent) to be transferred between financial institutions.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    messageId: str(),
    senderBicCode: str(),
    receiverBicCode: str(),
    transferAmount: dbl(),
    currencyCode: str(),
    submissionTimestamp: ts(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objKariKawariFlow = defineObject({
  apiName: "KariKawariFlow",
  displayName: "Credit Transfer Flow",
  pluralDisplayName: "Credit Transfer Flows",
  description: "A credit transfer flow tracking the lifecycle of a funds movement between institutions, modeled after BPMN credit-transfer process.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    flowReference: str(),
    originatingBicCode: str(),
    destinationBicCode: str(),
    flowAmount: dbl(),
    flowStatus: str(),
    initiationTimestamp: ts(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objShinsuKettei = defineObject({
  apiName: "ShinsuKettei",
  displayName: "Screening Decision",
  pluralDisplayName: "Screening Decisions",
  description: "A screening decision record produced by the DMN screening process for remittance messages.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    screenedMessageId: str(),
    decisionOutcome: str(),
    riskScore: dbl(),
    decisionTimestamp: ts(),
    isEscalated: bool(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objKakuninTouhatsu = defineObject({
  apiName: "KakuninTouhatsu",
  displayName: "Authenticated Payment Instruction",
  pluralDisplayName: "Authenticated Payment Instructions",
  description: "An authenticated and issued payment instruction ready for settlement in the interbank network.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    instructionReference: str(),
    issuingBicCode: str(),
    instructionAmount: dbl(),
    issuanceTimestamp: ts(),
    authenticationDigest: str(),
    isSettled: bool(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const linkInstitutionRegistrationRequest = defineLink({
  apiName: "institutionRegistrationRequest",
  one: {
    object: objKinyuuKikan,
    metadata: {
      apiName: "registrationRequests",
      displayName: "registrationRequests",
      pluralDisplayName: "registrationRequests",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objKikanTourokuRequest,
    metadata: {
      apiName: "registeredInstitution",
      displayName: "registeredInstitution",
      pluralDisplayName: "registeredInstitution",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkRemittanceMessageFlow = defineLink({
  apiName: "remittanceMessageFlow",
  one: {
    object: objKokyakuSokinMessage,
    metadata: {
      apiName: "creditTransferFlows",
      displayName: "creditTransferFlows",
      pluralDisplayName: "creditTransferFlows",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objKariKawariFlow,
    metadata: {
      apiName: "originatingMessage",
      displayName: "originatingMessage",
      pluralDisplayName: "originatingMessage",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkScreeningDecisionForMessage = defineLink({
  apiName: "screeningDecisionForMessage",
  one: {
    object: objKokyakuSokinMessage,
    metadata: {
      apiName: "screeningDecisions",
      displayName: "screeningDecisions",
      pluralDisplayName: "screeningDecisions",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objShinsuKettei,
    metadata: {
      apiName: "screenedMessage",
      displayName: "screenedMessage",
      pluralDisplayName: "screenedMessage",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkFlowSettlementInstruction = defineLink({
  apiName: "flowSettlementInstruction",
  one: {
    object: objKariKawariFlow,
    metadata: {
      apiName: "paymentInstructions",
      displayName: "paymentInstructions",
      pluralDisplayName: "paymentInstructions",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objKakuninTouhatsu,
    metadata: {
      apiName: "settledFlow",
      displayName: "settledFlow",
      pluralDisplayName: "settledFlow",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkIssuingInstitution = defineLink({
  apiName: "issuingInstitution",
  one: {
    object: objKakuninTouhatsu,
    metadata: {
      apiName: "issuedInstructions",
      displayName: "issuedInstructions",
      pluralDisplayName: "issuedInstructions",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objKinyuuKikan,
    metadata: {
      apiName: "issuingInstitution",
      displayName: "issuingInstitution",
      pluralDisplayName: "issuingInstitution",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkToRepositoryAnchor = defineLink({
  apiName: "openSwiftInterbankMessagingToRepositoryAnchor",
  one: {
    object: extRepositoryAnchor as unknown as ObjectType,
    metadata: {
      apiName: "openSwiftInterbankMessagingGovernedRecords",
      displayName: "openSwiftInterbankMessagingGovernedRecords",
      pluralDisplayName: "openSwiftInterbankMessagingGovernedRecords",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objKinyuuKikan,
    metadata: {
      apiName: "repositoryAnchor",
      displayName: "repositoryAnchor",
      pluralDisplayName: "repositoryAnchor",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "repositoryAnchorId",
});

export const linkToCanonicalParent = defineLink({
  apiName: "openSwiftInterbankMessagingToCanonicalParent",
  one: {
    object: extCanonicalParent as unknown as ObjectType,
    metadata: {
      apiName: "openSwiftInterbankMessagingDomainItems",
      displayName: "openSwiftInterbankMessagingDomainItems",
      pluralDisplayName: "openSwiftInterbankMessagingDomainItems",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objKinyuuKikan,
    metadata: {
      apiName: "canonicalDomain",
      displayName: "canonicalDomain",
      pluralDisplayName: "canonicalDomain",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "canonicalTargetId",
});

export const actionRegisterKinyuuKikan = defineCreateObjectAction({
  objectType: objKinyuuKikan,
  apiName: "register-kinyuu-kikan",
  displayName: "Register Financial Institution",
  description: "Registers a new financial institution into the interbank messaging network with BIC validation and egress posture assignment.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    bicCode: reqStr(),
    institutionName: reqStr(),
    countryCode: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionApproveTourokuRequest = defineCreateObjectAction({
  objectType: objKikanTourokuRequest,
  apiName: "approve-touroku-request",
  displayName: "Approve Institution Registration Request",
  description: "Approves a pending institution registration request, creating the corresponding KinyuuKikan record.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    proposedBicCode: reqStr(),
    proposedInstitutionName: reqStr(),
    proposedCountryCode: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionSubmitSokinMessage = defineCreateObjectAction({
  objectType: objKokyakuSokinMessage,
  apiName: "submit-sokin-message",
  displayName: "Submit Remittance Message",
  description: "Submits a customer-initiated remittance message (pacs.008 equivalent) into the interbank messaging pipeline.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    messageId: reqStr(),
    senderBicCode: reqStr(),
    receiverBicCode: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionEvaluateShinsuKettei = defineCreateObjectAction({
  objectType: objShinsuKettei,
  apiName: "evaluate-shinsu-kettei",
  displayName: "Evaluate Screening Decision",
  description: "Executes the DMN screening model against a remittance message and produces a screening decision record.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    screenedMessageId: reqStr(),
    decisionOutcome: reqStr(),
    riskScore: reqDbl(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionIssueKakuninTouhatsu = defineCreateObjectAction({
  objectType: objKakuninTouhatsu,
  apiName: "issue-kakunin-touhatsu",
  displayName: "Issue Authenticated Payment Instruction",
  description: "Issues an authenticated payment instruction for a settled credit transfer flow, binding the instruction to the issuing institution.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    instructionReference: reqStr(),
    issuingBicCode: reqStr(),
    instructionAmount: reqDbl(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionAdvanceKariKawariFlow = defineCreateObjectAction({
  objectType: objKariKawariFlow,
  apiName: "advance-kari-kawari-flow",
  displayName: "Advance Credit Transfer Flow",
  description: "Advances the state of a credit transfer flow through its BPMN lifecycle (pending → in-transit → settled).",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    flowReference: reqStr(),
    originatingBicCode: reqStr(),
    destinationBicCode: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});
