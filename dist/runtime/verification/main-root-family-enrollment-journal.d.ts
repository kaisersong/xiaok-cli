import type { Database } from '../../utils/builtin-sqlite.js';
import { type MainRootFamilyEnrollmentRecord, type MainRootFamilyPrincipal } from './main-root-family-enrollment-data.js';
/** Fixed sibling of the original migration journal. Its filesystem operations
 * are that journal's captured private operations, not RPC or caller-selected IO.
 * Pending projections never grant Root/family IO or fence ordinary writers. */
export declare function createMainRootFamilyJournal(input: {
    root: string;
    database: Database;
    authorityId: string;
    current(): void;
    directory(path: string): void;
    read(path: string): string | undefined;
    assertUnclaimed(principal: Readonly<MainRootFamilyPrincipal>): void;
    atomic(path: string, contents: string): void;
    sync(): void;
    exclusive<T>(work: () => T): T;
}): Readonly<{
    readMainRootFamilyIntents: (principal: Readonly<MainRootFamilyPrincipal>) => readonly Readonly<MainRootFamilyEnrollmentRecord>[];
    prepareMainRootFamilyIntent(raw: MainRootFamilyEnrollmentRecord): void;
    replaceMainRootFamilyIntent(before: MainRootFamilyEnrollmentRecord, after: MainRootFamilyEnrollmentRecord): void;
    publishMainRootFamilyPending(raw: MainRootFamilyEnrollmentRecord): Readonly<MainRootFamilyEnrollmentRecord>;
    acknowledgeMainRootFamilyPending(raw: MainRootFamilyEnrollmentRecord): void;
}>;
