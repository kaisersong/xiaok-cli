import Database from './builtin-sqlite.js';
export declare function isSqliteParsingCopyCleanupUnknown(error: unknown): boolean;
/** Disposable parser input, never a source identity, installed authority or real user database. */
export declare function openSqliteParsingCopy(bytes: Buffer, readonly: boolean): {
    database: Database;
    close(): void;
};
