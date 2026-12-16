import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace issueKakuninTouhatsu {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    authenticationDigest: {
      displayName: 'AuthenticationDigest';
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
    instructionAmount: {
      displayName: 'InstructionAmount';
      multiplicity: false;
      nullable: false;
      type: 'double';
    };
    instructionReference: {
      displayName: 'InstructionReference';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    isSettled: {
      displayName: 'IsSettled';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    issuanceTimestamp: {
      displayName: 'IssuanceTimestamp';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    issuingBicCode: {
      displayName: 'IssuingBicCode';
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
    repositoryAnchorId: {
      displayName: 'RepositoryAnchorId';
      multiplicity: false;
      nullable: true;
      type: 'string';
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
   * Issues an authenticated payment instruction for a settled credit transfer flow, binding the instruction to the issuing institution.
   */
  export interface Params {
    readonly authenticationDigest?: ActionParam.PrimitiveType<'string'> | null;

    readonly canonicalTargetId?: ActionParam.PrimitiveType<'string'> | null;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly instructionAmount: ActionParam.PrimitiveType<'double'>;

    readonly instructionReference: ActionParam.PrimitiveType<'string'>;

    readonly isSettled?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly issuanceTimestamp?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly issuingBicCode: ActionParam.PrimitiveType<'string'>;

    readonly ontologyVerificationState?: ActionParam.PrimitiveType<'string'> | null;

    readonly repositoryAnchorId?: ActionParam.PrimitiveType<'string'> | null;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Issues an authenticated payment instruction for a settled credit transfer flow, binding the instruction to the issuing institution.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: issueKakuninTouhatsu.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<issueKakuninTouhatsu.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Issues an authenticated payment instruction for a settled credit transfer flow, binding the instruction to the issuing institution.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} [authenticationDigest]
 * @param {ActionParam.PrimitiveType<"string">} [canonicalTargetId]
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"double">} instructionAmount
 * @param {ActionParam.PrimitiveType<"string">} instructionReference
 * @param {ActionParam.PrimitiveType<"boolean">} [isSettled]
 * @param {ActionParam.PrimitiveType<"timestamp">} [issuanceTimestamp]
 * @param {ActionParam.PrimitiveType<"string">} issuingBicCode
 * @param {ActionParam.PrimitiveType<"string">} [ontologyVerificationState]
 * @param {ActionParam.PrimitiveType<"string">} [repositoryAnchorId]
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface issueKakuninTouhatsu extends ActionDefinition<issueKakuninTouhatsu.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'issueKakuninTouhatsu';
    description: 'Issues an authenticated payment instruction for a settled credit transfer flow, binding the instruction to the issuing institution.';
    displayName: 'Issue Authenticated Payment Instruction';
    modifiedEntities: {
      KakuninTouhatsu: {
        created: true;
        modified: false;
      };
    };
    parameters: issueKakuninTouhatsu.ParamsDefinition;
    rid: 'ri.action.issue-kakunin-touhatsu';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'issue-kakunin-touhatsu';

    signatures: issueKakuninTouhatsu.Signatures;
  };
  apiName: 'issueKakuninTouhatsu';
  type: 'action';
  unsanitizedApiName: 'issue-kakunin-touhatsu';
  osdkMetadata: typeof $osdkMetadata;
}

export const issueKakuninTouhatsu: issueKakuninTouhatsu = {
  apiName: 'issueKakuninTouhatsu',
  type: 'action',
  unsanitizedApiName: 'issue-kakunin-touhatsu',
  osdkMetadata: $osdkMetadata,
};
