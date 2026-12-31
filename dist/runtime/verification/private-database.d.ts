import type { Database } from '../../utils/builtin-sqlite.js';
/** Only the actual no-verbose private opener mints this code/data-access context. No authority is supplied. */
export declare function readPrivateDatabaseNativeAccess(db: Database): Readonly<{
    receiver: object;
    prepare: Function;
    open: Function;
    inTransaction: Function;
    statement: Readonly<Record<string, Function>>;
    databasePrototype: object;
    statementPrototype: object;
    prototypes: readonly {
        target: object;
        prototype: object | null;
    }[];
    fingerprints: readonly Readonly<{
        target: object;
        key: PropertyKey;
        descriptor: PropertyDescriptor | undefined;
    }>[];
}> | undefined;
/** Bounded private storage, not evidence that its enclosing OS identity is qualified. */
export declare function openPrivateVerificationDatabase(inputRoot: string): Database;
