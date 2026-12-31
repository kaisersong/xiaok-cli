import type { Database } from '../../utils/builtin-sqlite.js';
import { type MigrationMarker } from './migration-markers.js';
/** Private filesystem journal, NOT OS qualification. The sole installed controller
 * owns the namespace and database; its wrapper must check real service identity and
 * actual native authorization/import+source-fence facts before authorizing a token.
 */
export declare function createMigrationMarkerJournal(input: {
    root: string;
    database: Database;
    authorityId: string;
    assertCurrent(): void;
    assertAuthorized(token: object, marker: Readonly<MigrationMarker>): void;
}): {
    closeMainRootFamily: () => Promise<void>;
    assertMainRootFamilyPhysicalKnown: () => void;
    publishPending(marker: Extract<MigrationMarker, {
        state: "pending";
    }>, token: object): Readonly<MigrationMarker>;
    publishMigrated(marker: Extract<MigrationMarker, {
        state: "migrated";
    }>, token: object): Readonly<MigrationMarker>;
    readMainRootActivationClaims: (raw: Readonly<import("./main-root-family-enrollment-data.js").MainRootFamilyPrincipal>) => readonly Readonly<import("./main-root-activation-claim.js").MainRootActivationClaim>[];
    assertMainRootFamilyUnclaimed: (principal: Readonly<import("./main-root-family-enrollment-data.js").MainRootFamilyPrincipal>) => void;
    prepareMainRootActivationClaim: (raw: unknown) => Readonly<import("./main-root-activation-claim.js").MainRootActivationClaim>;
    readMainRootFamilyIntents: (principal: Readonly<import("./main-root-family-enrollment-data.js").MainRootFamilyPrincipal>) => readonly Readonly<import("./main-root-family-enrollment-data.js").MainRootFamilyEnrollmentRecord>[];
    prepareMainRootFamilyIntent: (raw: import("./main-root-family-enrollment-data.js").MainRootFamilyEnrollmentRecord) => void;
    replaceMainRootFamilyIntent: (before: import("./main-root-family-enrollment-data.js").MainRootFamilyEnrollmentRecord, after: import("./main-root-family-enrollment-data.js").MainRootFamilyEnrollmentRecord) => void;
    publishMainRootFamilyPending: (raw: import("./main-root-family-enrollment-data.js").MainRootFamilyEnrollmentRecord) => Readonly<import("./main-root-family-enrollment-data.js").MainRootFamilyEnrollmentRecord>;
    acknowledgeMainRootFamilyPending: (raw: import("./main-root-family-enrollment-data.js").MainRootFamilyEnrollmentRecord) => void;
};
