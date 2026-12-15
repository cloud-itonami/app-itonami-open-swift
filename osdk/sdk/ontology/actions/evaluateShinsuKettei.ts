import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace evaluateShinsuKettei {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    createdAt: {
      displayName: 'CreatedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    decisionResult: {
      displayName: 'DecisionResult';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    dmnVersion: {
      displayName: 'DmnVersion';
      multiplicity: false;
      nullable: true;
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
    governanceStatus: {
      displayName: 'GovernanceStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    isEscalated: {
      displayName: 'IsEscalated';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    riskScore: {
      displayName: 'RiskScore';
      multiplicity: false;
      nullable: false;
      type: 'double';
    };
    screeningTimestamp: {
      displayName: 'ScreeningTimestamp';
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
   * Runs the DMN screening decision table against a remittance message and records the outcome.
   */
  export interface Params {
    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly decisionResult: ActionParam.PrimitiveType<'string'>;

    readonly dmnVersion?: ActionParam.PrimitiveType<'string'> | null;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly isEscalated?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly riskScore: ActionParam.PrimitiveType<'double'>;

    readonly screeningTimestamp: ActionParam.PrimitiveType<'timestamp'>;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Runs the DMN screening decision table against a remittance message and records the outcome.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: evaluateShinsuKettei.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<evaluateShinsuKettei.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Runs the DMN screening decision table against a remittance message and records the outcome.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"string">} decisionResult
 * @param {ActionParam.PrimitiveType<"string">} [dmnVersion]
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"boolean">} [isEscalated]
 * @param {ActionParam.PrimitiveType<"double">} riskScore
 * @param {ActionParam.PrimitiveType<"timestamp">} screeningTimestamp
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface evaluateShinsuKettei extends ActionDefinition<evaluateShinsuKettei.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'evaluateShinsuKettei';
    description: 'Runs the DMN screening decision table against a remittance message and records the outcome.';
    displayName: 'Evaluate Screening Decision';
    modifiedEntities: {
      ShinsuKettei: {
        created: true;
        modified: false;
      };
    };
    parameters: evaluateShinsuKettei.ParamsDefinition;
    rid: 'ri.action.evaluate-shinsu-kettei';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'evaluate-shinsu-kettei';

    signatures: evaluateShinsuKettei.Signatures;
  };
  apiName: 'evaluateShinsuKettei';
  type: 'action';
  unsanitizedApiName: 'evaluate-shinsu-kettei';
  osdkMetadata: typeof $osdkMetadata;
}

export const evaluateShinsuKettei: evaluateShinsuKettei = {
  apiName: 'evaluateShinsuKettei',
  type: 'action',
  unsanitizedApiName: 'evaluate-shinsu-kettei',
  osdkMetadata: $osdkMetadata,
};
