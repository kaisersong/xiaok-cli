import { DatabaseSync } from 'node:sqlite';
type RetainedConstruction = Readonly<{
    data?: DatabaseSync;
    owner?: DatabaseSync;
}>;
export declare function activitySqliteNeedsOfflineCopy(node: string): boolean;
export declare const activityReadonlyNeedsSnapshot: boolean;
/**
 * Compatibility for the existing single-writer ActivityStore only. Its writer
 * never writes pages to the empty DELETE owner database and holds EXCLUSIVE
 * before opening the data database. This does not certify older/external writers
 * or filesystem replacement against the same user.
 *
 * Never raw-open/close the owner: a separate POSIX close can cancel SQLite's
 * locks held by another connection in this same process. SQLite manages all
 * owner handles. The source FD is born only after the actual SHARED read lock.
 */
export declare function createActivityReadonlySnapshot(file: string, maximumBytes: number, retained: Set<RetainedConstruction>, reportCleanup: () => void): Readonly<{
    db: DatabaseSync;
    close(): void;
}>;
export {};
