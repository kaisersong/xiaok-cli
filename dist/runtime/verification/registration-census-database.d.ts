import type { IntentContractEnrollment } from './intent-contract-enrollment.js';
import type { Database } from '../../utils/builtin-sqlite.js';
import type { VerificationOwner } from './proof-authority.js';
import { REGISTRATION_TABLE_KEYS } from './registration-table-keys.js';
export { REGISTRATION_TABLE_KEYS } from './registration-table-keys.js';
/** Per-call full SQL census only. No row/permission/clock/current result crosses a checkpoint. */
export declare function createRegistrationCensusDatabase(db: Database): Readonly<{
    begin: () => {
        evidence: {
            master: Record<string, any>[];
            columns: Record<string, Record<string, any>[]>;
        };
        has: (table: string) => boolean;
        records: (sql: string, args?: unknown[]) => Record<string, any>[];
        groups(table: keyof typeof REGISTRATION_TABLE_KEYS, lookups: readonly string[]): Map<string, Record<string, any>[]>;
        finish(): void;
    };
    collectFixedRegistrationData: (raw: VerificationOwner) => {
        vector: Record<string, any>[];
        evidence: unknown;
    } | undefined;
    collectGenericRegistrationData: (owner: VerificationOwner, activation?: {
        owner: VerificationOwner;
        invocations: readonly unknown[];
    }, originalIntent?: IntentContractEnrollment) => {
        vector: Record<string, any>[];
        evidence: unknown;
    };
    collectIntentRegistrationData: (raw: VerificationOwner) => {
        vector: Record<string, any>[];
        evidence: unknown;
    } | undefined;
}> | undefined;
