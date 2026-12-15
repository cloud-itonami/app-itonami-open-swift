import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace submitSokinMessage {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    amount: {
      displayName: 'Amount';
      multiplicity: false;
      nullable: true;
      type: 'double';
    };
    createdAt: {
      displayName: 'CreatedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    currencyCode: {
      displayName: 'CurrencyCode';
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
    messageId: {
      displayName: 'MessageId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    receiverBic: {
      displayName: 'ReceiverBic';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    remittanceTimestamp: {
      displayName: 'RemittanceTimestamp';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    senderBic: {
      displayName: 'SenderBic';
      multiplicity: false;
      nullable: false;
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
   * Creates a new customer remittance message and initiates the screening workflow.
   */
  export interface Params {
    readonly amount?: ActionParam.PrimitiveType<'double'> | null;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly currencyCode?: ActionParam.PrimitiveType<'string'> | null;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly messageId: ActionParam.PrimitiveType<'string'>;

    readonly receiverBic: ActionParam.PrimitiveType<'string'>;

    readonly remittanceTimestamp?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly senderBic: ActionParam.PrimitiveType<'string'>;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Creates a new customer remittance message and initiates the screening workflow.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: submitSokinMessage.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<submitSokinMessage.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Creates a new customer remittance message and initiates the screening workflow.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"double">} [amount]
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"string">} [currencyCode]
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"string">} messageId
 * @param {ActionParam.PrimitiveType<"string">} receiverBic
 * @param {ActionParam.PrimitiveType<"timestamp">} [remittanceTimestamp]
 * @param {ActionParam.PrimitiveType<"string">} senderBic
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface submitSokinMessage extends ActionDefinition<submitSokinMessage.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'submitSokinMessage';
    description: 'Creates a new customer remittance message and initiates the screening workflow.';
    displayName: 'Submit Remittance Message';
    modifiedEntities: {
      KokyakuSokinMessage: {
        created: true;
        modified: false;
      };
    };
    parameters: submitSokinMessage.ParamsDefinition;
    rid: 'ri.action.submit-sokin-message';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'submit-sokin-message';

    signatures: submitSokinMessage.Signatures;
  };
  apiName: 'submitSokinMessage';
  type: 'action';
  unsanitizedApiName: 'submit-sokin-message';
  osdkMetadata: typeof $osdkMetadata;
}

export const submitSokinMessage: submitSokinMessage = {
  apiName: 'submitSokinMessage',
  type: 'action',
  unsanitizedApiName: 'submit-sokin-message',
  osdkMetadata: $osdkMetadata,
};
