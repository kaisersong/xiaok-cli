import { type SessionDeletionJournal } from './file-session-parser.js';
import { type SessionMigrationMarker } from './migration.js';
import type { CompoundDeletionBudget } from './compound-deletion-census.js';
import type { StoredSessionSnapshot } from './store.js';
export declare class FileSessionReader {
    #private;
    constructor(rootDir?: string);
    load(sessionId: string): Promise<StoredSessionSnapshot | null>;
    loadSync(sessionId: string): StoredSessionSnapshot | null;
    readSessionSnapshot(sessionId: string, preserveIntent?: boolean, context?: object): StoredSessionSnapshot | null;
    getFilePath(sessionId: string): string;
    migrationPath(sessionId: string): string;
    readSessionMigration(sessionId: string): SessionMigrationMarker | null;
    deletionDirectory(): string;
    readDeletionJournal(sessionId: string, budget?: CompoundDeletionBudget, context?: object): SessionDeletionJournal | undefined;
    loadSessionAliasSync(holder: {
        holderRoot: string;
        holderId: string;
    }, context?: object): {
        binding: import("./aliases.js").SessionAliasBinding;
        snapshot: StoredSessionSnapshot;
    } | null;
}
export declare function readOriginalSessionReader(reader: unknown, sessionId: string, context: object): StoredSessionSnapshot | null;
export declare function readOriginalSessionReaderAlias(reader: unknown, holder: {
    holderRoot: string;
    holderId: string;
}, context: object): {
    binding: import("./aliases.js").SessionAliasBinding;
    snapshot: StoredSessionSnapshot;
} | null;
