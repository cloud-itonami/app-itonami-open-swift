import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace approveTourokuRequest {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    approvalStatus: {
      displayName: 'ApprovalStatus';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    canonicalTargetId: {
      displayName: 'CanonicalTargetId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    createdAt: {
      displayName: 'CreatedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    egressPermitted: {
      displayName: 'EgressPermitted';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    entityId: {
      displayName: 'EntityId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    executionMode: {
      displayName: 'ExecutionMode';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    governanceStatus: {
      displayName: 'GovernanceStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    ontologyVerificationState: {
      displayName: 'OntologyVerificationState';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    proposedBicCode: {
      displayName: 'ProposedBicCode';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    proposedCountryCode: {
      displayName: 'ProposedCountryCode';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    proposedInstitutionName: {
      displayName: 'ProposedInstitutionName';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    repositoryAnchorId: {
      displayName: 'RepositoryAnchorId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    submissionDate: {
      displayName: 'SubmissionDate';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    updatedAt: {
      displayName: 'UpdatedAt';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    validationDigest: {
      displayName: 'ValidationDigest';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
  };

  /**
   * Approves a pending institution registration request, creating the corresponding KinyuuKikan record.
   */
  export interface Params {
    readonly approvalStatus?: ActionParam.PrimitiveType<'string'> | null;

    readonly canonicalTargetId?: ActionParam.PrimitiveType<'string'> | null;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly ontologyVerificationState?: ActionParam.PrimitiveType<'string'> | null;

    readonly proposedBicCode: ActionParam.PrimitiveType<'string'>;

    readonly proposedCountryCode: ActionParam.PrimitiveType<'string'>;

    readonly proposedInstitutionName: ActionParam.PrimitiveType<'string'>;

    readonly repositoryAnchorId?: ActionParam.PrimitiveType<'string'> | null;

    readonly submissionDate?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Approves a pending institution registration request, creating the corresponding KinyuuKikan record.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: approveTourokuRequest.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<approveTourokuRequest.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Approves a pending institution registration request, creating the corresponding KinyuuKikan record.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} [approvalStatus]
 * @param {ActionParam.PrimitiveType<"string">} [canonicalTargetId]
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"string">} [ontologyVerificationState]
 * @param {ActionParam.PrimitiveType<"string">} proposedBicCode
 * @param {ActionParam.PrimitiveType<"string">} proposedCountryCode
 * @param {ActionParam.PrimitiveType<"string">} proposedInstitutionName
 * @param {ActionParam.PrimitiveType<"string">} [repositoryAnchorId]
 * @param {ActionParam.PrimitiveType<"timestamp">} [submissionDate]
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface approveTourokuRequest extends ActionDefinition<approveTourokuRequest.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'approveTourokuRequest';
    description: 'Approves a pending institution registration request, creating the corresponding KinyuuKikan record.';
    displayName: 'Approve Institution Registration Request';
    modifiedEntities: {
      KikanTourokuRequest: {
        created: true;
        modified: false;
      };
    };
    parameters: approveTourokuRequest.ParamsDefinition;
    rid: 'ri.action.approve-touroku-request';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'approve-touroku-request';

    signatures: approveTourokuRequest.Signatures;
  };
  apiName: 'approveTourokuRequest';
  type: 'action';
  unsanitizedApiName: 'approve-touroku-request';
  osdkMetadata: typeof $osdkMetadata;
}

export const approveTourokuRequest: approveTourokuRequest = {
  apiName: 'approveTourokuRequest',
  type: 'action',
  unsanitizedApiName: 'approve-touroku-request',
  osdkMetadata: $osdkMetadata,
};
