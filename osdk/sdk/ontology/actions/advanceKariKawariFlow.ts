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
    bpmnProcessId: {
      displayName: 'BpmnProcessId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    completedTimestamp: {
      displayName: 'CompletedTimestamp';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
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
    retryCount: {
      displayName: 'RetryCount';
      multiplicity: false;
      nullable: true;
      type: 'integer';
    };
    startedTimestamp: {
      displayName: 'StartedTimestamp';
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
    workflowState: {
      displayName: 'WorkflowState';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
  };

  /**
   * Transitions the BPMN workflow instance to the next state in the credit transfer process.
   */
  export interface Params {
    readonly bpmnProcessId?: ActionParam.PrimitiveType<'string'> | null;

    readonly completedTimestamp: ActionParam.PrimitiveType<'timestamp'>;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly retryCount?: ActionParam.PrimitiveType<'integer'> | null;

    readonly startedTimestamp: ActionParam.PrimitiveType<'timestamp'>;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;

    readonly workflowState: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Transitions the BPMN workflow instance to the next state in the credit transfer process.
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
 * Transitions the BPMN workflow instance to the next state in the credit transfer process.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} [bpmnProcessId]
 * @param {ActionParam.PrimitiveType<"timestamp">} completedTimestamp
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"integer">} [retryCount]
 * @param {ActionParam.PrimitiveType<"timestamp">} startedTimestamp
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 * @param {ActionParam.PrimitiveType<"string">} workflowState
 */
export interface advanceKariKawariFlow extends ActionDefinition<advanceKariKawariFlow.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'advanceKariKawariFlow';
    description: 'Transitions the BPMN workflow instance to the next state in the credit transfer process.';
    displayName: 'Advance Credit Transfer Workflow';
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
