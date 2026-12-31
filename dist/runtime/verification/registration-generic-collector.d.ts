import type { Database } from '../../utils/builtin-sqlite.js';
import type { VerificationOwner } from './proof-authority.js';
import { type IntentContractEnrollment } from './intent-contract-enrollment.js';
import { REGISTRATION_TABLE_KEYS } from './registration-table-keys.js';
interface RegistrationCensusRead {
    readonly evidence: unknown;
    records(sql: string, args?: unknown[]): Record<string, any>[];
    groups(table: keyof typeof REGISTRATION_TABLE_KEYS, keys: readonly string[]): Map<string, Record<string, any>[]>;
    finish(): void;
}
export declare function registrationRows<T extends Record<string, any>>(rows: readonly T[]): T[];
export declare function registrationVector(nodes: readonly Record<string, any>[]): Record<string, any>[];
export declare function privatePrimitiveVector(keys: string[], pending: string[], identities: Map<string, VerificationOwner>, profiles: Map<string, Record<string, unknown>[]>, logical: Map<string, string[]>, dependencies: Map<string, Record<string, unknown>[]>, grouped: Map<keyof typeof REGISTRATION_TABLE_KEYS, Map<string, Record<string, unknown>[]>>, storage: Record<string, unknown>[]): Record<string, unknown>[] | undefined;
export declare function readGenericRegistrationData(db: Database, census: RegistrationCensusRead, owner: VerificationOwner, activation?: {
    owner: VerificationOwner;
    invocations: readonly unknown[];
}, originalIntent?: IntentContractEnrollment): {
    vector: Record<string, any>[];
    evidence: unknown;
};
export {};
