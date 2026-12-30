import { type InstalledControllerLifetime } from './installed-controller-lifetime.js';
import type { Database } from '../../utils/builtin-sqlite.js';
import { type MigrationMarker } from './migration-markers.js';
import type { PublicProfileIndex } from './profile-owner-registry.js';
export declare function createInstalledMigrationMarkerPublisher(input: {
    database: Database;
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
export declare function createInstalledProfileIndexPublisher(input: {
    lifetime: Readonly<InstalledControllerLifetime>;
}): Readonly<{
    publish(raw: Readonly<PublicProfileIndex>): void;
    assertPublished(raw: Readonly<PublicProfileIndex>): void;
}>;
