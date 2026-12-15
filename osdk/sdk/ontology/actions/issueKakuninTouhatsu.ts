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
    ackType: {
      displayName: 'AckType';
      multiplicity: false;
      nullable: false;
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
    processingDurationMs: {
      displayName: 'ProcessingDurationMs';
      multiplicity: false;
      nullable: true;
      type: 'integer';
    };
    reasonCode: {
      displayName: 'ReasonCode';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    responseTimestamp: {
      displayName: 'ResponseTimestamp';
      multiplicity: false;
      nullable: false;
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
   * Generates an ACK or NACK acknowledgement for a processed remittance message.
   */
  export interface Params {
    readonly ackType: ActionParam.PrimitiveType<'string'>;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly processingDurationMs?: ActionParam.PrimitiveType<'integer'> | null;

    readonly reasonCode: ActionParam.PrimitiveType<'string'>;

    readonly responseTimestamp: ActionParam.PrimitiveType<'timestamp'>;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Generates an ACK or NACK acknowledgement for a processed remittance message.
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
 * Generates an ACK or NACK acknowledgement for a processed remittance message.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} ackType
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"integer">} [processingDurationMs]
 * @param {ActionParam.PrimitiveType<"string">} reasonCode
 * @param {ActionParam.PrimitiveType<"timestamp">} responseTimestamp
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface issueKakuninTouhatsu extends ActionDefinition<issueKakuninTouhatsu.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'issueKakuninTouhatsu';
    description: 'Generates an ACK or NACK acknowledgement for a processed remittance message.';
    displayName: 'Issue Acknowledgement';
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
