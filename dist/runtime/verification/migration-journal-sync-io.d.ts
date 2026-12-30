import { type SourceSyncSdkKind } from '../task-host/source-sync-custody.js';
/** The existing journal's own synchronous IO consumer. It supplies no file,
 * migration or resource authority. SDK children use the original single walker. */
export declare function createMigrationJournalSyncIo(owner: object, current: () => void, retainDatabase: () => void): Readonly<{
    context: object;
    invoke: (kind: SourceSyncSdkKind, method: Function, args: unknown[], receiver?: unknown) => unknown;
    assertKnown(): void;
    close(): Promise<void>;
}>;
