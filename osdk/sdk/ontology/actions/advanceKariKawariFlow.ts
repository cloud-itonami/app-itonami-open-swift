import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace advanceKariKawariFlow {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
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
    destinationBicCode: {
      displayName: 'DestinationBicCode';
      multiplicity: false;
      nullable: false;
      type: 'string';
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
    flowAmount: {
      displayName: 'FlowAmount';
      multiplicity: false;
      nullable: true;
      type: 'double';
    };
    flowReference: {
      displayName: 'FlowReference';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    flowStatus: {
      displayName: 'FlowStatus';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    governanceStatus: {
      displayName: 'GovernanceStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    initiationTimestamp: {
      displayName: 'InitiationTimestamp';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    ontologyVerificationState: {
      displayName: 'OntologyVerificationState';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    originatingBicCode: {
      displayName: 'OriginatingBicCode';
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
   * Advances the state of a credit transfer flow through its BPMN lifecycle (pending → in-transit → settled).
   */
  export interface Params {
    readonly canonicalTargetId?: ActionParam.PrimitiveType<'string'> | null;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly destinationBicCode: ActionParam.PrimitiveType<'string'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly flowAmount?: ActionParam.PrimitiveType<'double'> | null;

    readonly flowReference: ActionParam.PrimitiveType<'string'>;

    readonly flowStatus?: ActionParam.PrimitiveType<'string'> | null;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly initiationTimestamp?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly ontologyVerificationState?: ActionParam.PrimitiveType<'string'> | null;

    readonly originatingBicCode: ActionParam.PrimitiveType<'string'>;

    readonly repositoryAnchorId?: ActionParam.PrimitiveType<'string'> | null;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Advances the state of a credit transfer flow through its BPMN lifecycle (pending → in-transit → settled).
     */
    applyAction<OP extends ApplyActionOptions>(
      args: advanceKariKawariFlow.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<advanceKariKawariFlow.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Advances the state of a credit transfer flow through its BPMN lifecycle (pending → in-transit → settled).
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} [canonicalTargetId]
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"string">} destinationBicCode
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"double">} [flowAmount]
 * @param {ActionParam.PrimitiveType<"string">} flowReference
 * @param {ActionParam.PrimitiveType<"string">} [flowStatus]
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"timestamp">} [initiationTimestamp]
 * @param {ActionParam.PrimitiveType<"string">} [ontologyVerificationState]
 * @param {ActionParam.PrimitiveType<"string">} originatingBicCode
 * @param {ActionParam.PrimitiveType<"string">} [repositoryAnchorId]
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface advanceKariKawariFlow extends ActionDefinition<advanceKariKawariFlow.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'advanceKariKawariFlow';
    description: 'Advances the state of a credit transfer flow through its BPMN lifecycle (pending → in-transit → settled).';
    displayName: 'Advance Credit Transfer Flow';
    modifiedEntities: {
      KariKawariFlow: {
        created: true;
        modified: false;
      };
    };
    parameters: advanceKariKawariFlow.ParamsDefinition;
    rid: 'ri.action.advance-kari-kawari-flow';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'advance-kari-kawari-flow';

    signatures: advanceKariKawariFlow.Signatures;
  };
  apiName: 'advanceKariKawariFlow';
  type: 'action';
  unsanitizedApiName: 'advance-kari-kawari-flow';
  osdkMetadata: typeof $osdkMetadata;
}

export const advanceKariKawariFlow: advanceKariKawariFlow = {
  apiName: 'advanceKariKawariFlow',
  type: 'action',
  unsanitizedApiName: 'advance-kari-kawari-flow',
  osdkMetadata: $osdkMetadata,
};
