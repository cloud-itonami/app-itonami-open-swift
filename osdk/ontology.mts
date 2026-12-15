import {
  defineCreateObjectAction,
  defineInterface,
  defineLink,
  defineObject,
  defineSharedPropertyType,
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

export const sptValidationDigest = defineSharedPropertyType({
  apiName: "validationDigest",
  displayName: "Validation Digest",
  type: "string",
  description: "SHA-256 digest binding VALIDATE_ONLY admission to VALIDATE_AND_EXECUTE.",
});
export const sptExecutionMode = defineSharedPropertyType({
  apiName: "executionMode",
  displayName: "Execution Mode",
  type: "string",
  description: "Palantir OSDK governed execution mode.",
});
export const sptEgressPermitted = defineSharedPropertyType({
  apiName: "egressPermitted",
  displayName: "Egress Permitted",
  type: "boolean",
  description: "Green-Cross ADR-2608130100 egress posture (false by default).",
});
export const sptGovernanceStatus = defineSharedPropertyType({
  apiName: "governanceStatus",
  displayName: "Governance Status",
  type: "string",
  description: "Fail-closed OSDK governance state.",
});

export const domainGovernedArtifact = defineInterface({
  apiName: "DomainGovernedArtifact",
  displayName: "DomainGovernedArtifact",
  description: "Common governed interface for cloud-itonami/app-itonami-open-swift under ADR-2608130100 and ADR-0093.",
  properties: {
    validationDigest: sptValidationDigest,
    executionMode: sptExecutionMode,
    egressPermitted: sptEgressPermitted,
    governanceStatus: sptGovernanceStatus,
  },
});

const interfaceMapping = [
  {
    implements: domainGovernedArtifact,
    propertyMapping: [
      { interfaceProperty: "validationDigest", mapsTo: "validationDigest" },
      { interfaceProperty: "executionMode", mapsTo: "executionMode" },
      { interfaceProperty: "egressPermitted", mapsTo: "egressPermitted" },
      { interfaceProperty: "governanceStatus", mapsTo: "governanceStatus" },
    ],
  },
];

export const objKinyuuKikan = defineObject({
  apiName: "KinyuuKikan",
  displayName: "Financial Institution",
  pluralDisplayName: "Financial Institutions",
  description: "A participating financial institution in the interbank messaging network, identified by BIC code.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    bicCode: str(),
    institutionName: str(),
    countryCode: str(),
    registrationTimestamp: ts(),
    isActive: bool(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objKokyakuSokinMessage = defineObject({
  apiName: "KokyakuSokinMessage",
  displayName: "Customer Remittance Message",
  pluralDisplayName: "Customer Remittance Messages",
  description: "An ISO 20022 pacs.008-equivalent customer credit transfer message sent between financial institutions.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    messageId: str(),
    senderBic: str(),
    receiverBic: str(),
    amount: dbl(),
    currencyCode: str(),
    remittanceTimestamp: ts(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objKakuninTouhatsu = defineObject({
  apiName: "KakuninTouhatsu",
  displayName: "Acknowledgement (ACK/NACK)",
  pluralDisplayName: "Acknowledgement (ACK/NACK)s",
  description: "An ACK or NACK response to a customer remittance message, indicating acceptance or rejection.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    ackType: str(),
    reasonCode: str(),
    responseTimestamp: ts(),
    processingDurationMs: int(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objShinsuKettei = defineObject({
  apiName: "ShinsuKettei",
  displayName: "Screening Decision",
  pluralDisplayName: "Screening Decisions",
  description: "A DMN-evaluated screening decision applied to a remittance message for compliance and risk assessment.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    decisionResult: str(),
    riskScore: dbl(),
    screeningTimestamp: ts(),
    dmnVersion: str(),
    isEscalated: bool(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objKariKawariFlow = defineObject({
  apiName: "KariKawariFlow",
  displayName: "Credit Transfer Workflow",
  pluralDisplayName: "Credit Transfer Workflows",
  description: "A BPMN-modeled credit transfer workflow instance tracking the end-to-end lifecycle of a payment.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    workflowState: str(),
    startedTimestamp: ts(),
    completedTimestamp: ts(),
    bpmnProcessId: str(),
    retryCount: int(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objKikanTourokuRequest = defineObject({
  apiName: "KikanTourokuRequest",
  displayName: "Institution Registration Request",
  pluralDisplayName: "Institution Registration Requests",
  description: "A form-based request to register a new financial institution into the BIC directory.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    proposedBic: str(),
    proposedName: str(),
    submittedTimestamp: ts(),
    approvalStatus: str(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const linkSokinMessageOriginatesFrom = defineLink({
  apiName: "sokinMessageOriginatesFrom",
  one: {
    object: objKokyakuSokinMessage,
    metadata: {
      apiName: "originatingInstitution",
      displayName: "originatingInstitution",
      pluralDisplayName: "originatingInstitution",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objKinyuuKikan,
    metadata: {
      apiName: "sentMessages",
      displayName: "sentMessages",
      pluralDisplayName: "sentMessages",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkSokinMessageAcknowledgedBy = defineLink({
  apiName: "sokinMessageAcknowledgedBy",
  one: {
    object: objKokyakuSokinMessage,
    metadata: {
      apiName: "acknowledgement",
      displayName: "acknowledgement",
      pluralDisplayName: "acknowledgement",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objKakuninTouhatsu,
    metadata: {
      apiName: "acknowledgedMessages",
      displayName: "acknowledgedMessages",
      pluralDisplayName: "acknowledgedMessages",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkSokinMessageScreenedVia = defineLink({
  apiName: "sokinMessageScreenedVia",
  one: {
    object: objKokyakuSokinMessage,
    metadata: {
      apiName: "screeningDecision",
      displayName: "screeningDecision",
      pluralDisplayName: "screeningDecision",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objShinsuKettei,
    metadata: {
      apiName: "screenedMessages",
      displayName: "screenedMessages",
      pluralDisplayName: "screenedMessages",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkSokinMessageExecutedIn = defineLink({
  apiName: "sokinMessageExecutedIn",
  one: {
    object: objKokyakuSokinMessage,
    metadata: {
      apiName: "workflowInstance",
      displayName: "workflowInstance",
      pluralDisplayName: "workflowInstance",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objKariKawariFlow,
    metadata: {
      apiName: "executedMessages",
      displayName: "executedMessages",
      pluralDisplayName: "executedMessages",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkRegistrationRequestProposes = defineLink({
  apiName: "registrationRequestProposes",
  one: {
    object: objKikanTourokuRequest,
    metadata: {
      apiName: "proposedInstitution",
      displayName: "proposedInstitution",
      pluralDisplayName: "proposedInstitution",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objKinyuuKikan,
    metadata: {
      apiName: "registrationRequests",
      displayName: "registrationRequests",
      pluralDisplayName: "registrationRequests",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const actionRegisterKinyuuKikan = defineCreateObjectAction({
  objectType: objKinyuuKikan,
  apiName: "register-kinyuu-kikan",
  displayName: "Register Financial Institution",
  description: "Creates a new financial institution record in the BIC directory from an approved registration request.",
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

export const actionSubmitSokinMessage = defineCreateObjectAction({
  objectType: objKokyakuSokinMessage,
  apiName: "submit-sokin-message",
  displayName: "Submit Remittance Message",
  description: "Creates a new customer remittance message and initiates the screening workflow.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    messageId: reqStr(),
    senderBic: reqStr(),
    receiverBic: reqStr(),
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
  description: "Runs the DMN screening decision table against a remittance message and records the outcome.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    decisionResult: reqStr(),
    riskScore: reqDbl(),
    screeningTimestamp: reqTs(),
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
  displayName: "Issue Acknowledgement",
  description: "Generates an ACK or NACK acknowledgement for a processed remittance message.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    ackType: reqStr(),
    reasonCode: reqStr(),
    responseTimestamp: reqTs(),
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
  displayName: "Advance Credit Transfer Workflow",
  description: "Transitions the BPMN workflow instance to the next state in the credit transfer process.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    workflowState: reqStr(),
    startedTimestamp: reqTs(),
    completedTimestamp: reqTs(),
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
  displayName: "Approve Registration Request",
  description: "Approves or rejects a pending institution registration request.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    proposedBic: reqStr(),
    proposedName: reqStr(),
    submittedTimestamp: reqTs(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});
