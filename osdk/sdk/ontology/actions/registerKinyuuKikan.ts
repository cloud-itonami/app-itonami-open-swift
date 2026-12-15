import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace registerKinyuuKikan {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    bicCode: {
      displayName: 'BicCode';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    countryCode: {
      displayName: 'CountryCode';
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
    institutionName: {
      displayName: 'InstitutionName';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    isActive: {
      displayName: 'IsActive';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    registrationTimestamp: {
      displayName: 'RegistrationTimestamp';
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
   * Creates a new financial institution record in the BIC directory from an approved registration request.
   */
  export interface Params {
    readonly bicCode: ActionParam.PrimitiveType<'string'>;

    readonly countryCode: ActionParam.PrimitiveType<'string'>;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly institutionName: ActionParam.PrimitiveType<'string'>;

    readonly isActive?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly registrationTimestamp?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Creates a new financial institution record in the BIC directory from an approved registration request.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: registerKinyuuKikan.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<registerKinyuuKikan.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Creates a new financial institution record in the BIC directory from an approved registration request.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} bicCode
 * @param {ActionParam.PrimitiveType<"string">} countryCode
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"string">} institutionName
 * @param {ActionParam.PrimitiveType<"boolean">} [isActive]
 * @param {ActionParam.PrimitiveType<"timestamp">} [registrationTimestamp]
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface registerKinyuuKikan extends ActionDefinition<registerKinyuuKikan.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'registerKinyuuKikan';
    description: 'Creates a new financial institution record in the BIC directory from an approved registration request.';
    displayName: 'Register Financial Institution';
    modifiedEntities: {
      KinyuuKikan: {
        created: true;
        modified: false;
      };
    };
    parameters: registerKinyuuKikan.ParamsDefinition;
    rid: 'ri.action.register-kinyuu-kikan';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'register-kinyuu-kikan';

    signatures: registerKinyuuKikan.Signatures;
  };
  apiName: 'registerKinyuuKikan';
  type: 'action';
  unsanitizedApiName: 'register-kinyuu-kikan';
  osdkMetadata: typeof $osdkMetadata;
}

export const registerKinyuuKikan: registerKinyuuKikan = {
  apiName: 'registerKinyuuKikan',
  type: 'action',
  unsanitizedApiName: 'register-kinyuu-kikan',
  osdkMetadata: $osdkMetadata,
};
