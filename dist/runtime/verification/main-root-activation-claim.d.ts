import type { Database } from '../../utils/builtin-sqlite.js';
import { type MainRootFamilyPrincipal } from './main-root-family-enrollment-data.js';
export interface MainRootActivationClaim {
    version: 1;
    purpose: 'main-root-family-activation';
    phase: 'claim_committed';
    authorityId: string;
    activationRequestId: string;
    operationId: string;
    pendingOperationId: string;
    profileId: string;
    principal: Readonly<MainRootFamilyPrincipal>;
    sourceEntryId: string;
    projectionHex: string;
}
/** Original journal metadata only. A recorded core/hash/sourceEntryId is NOT a
 * Native approval/Source grant or proof that the caller transaction committed.
 * The fixed root publisher must independently check its private original Entry,
 * final approval and the post-COMMIT signed command before any protected IO. */
export declare function createMainRootActivationClaimJournal(input: {
    database: Database;
    authorityId: string;
    current(): void;
}): Readonly<{
    readMainRootActivationClaims: (raw: Readonly<MainRootFamilyPrincipal>) => readonly Readonly<MainRootActivationClaim>[];
    assertMainRootFamilyUnclaimed(principal: Readonly<MainRootFamilyPrincipal>): void;
    prepareMainRootActivationClaim(raw: unknown): Readonly<MainRootActivationClaim>;
}>;
