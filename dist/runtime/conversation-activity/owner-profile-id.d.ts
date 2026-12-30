export { desktopContinuityScopeProfileId } from '../context-continuity/profile-identity.js';
/** The legacy Desktop profile id: sha256 of the resolved Desktop data root.
 * 1.6.2 (and 1.6.3 before #233 UUID fix) scoped groups.sqlite profile_id and the
 * `desktop-user:<id>` actor with it, so a root whose data already carries it
 * keeps it as Main's service scope. A profile born with a continuity UUID uses
 * desktopContinuityScopeProfileId instead (desktop-service-scope.ts decides).
 * It is scope data and grants no user or resource authority. */
export declare function desktopActivityProfileId(dataRoot: string): string;
/** A Desktop owner config names its profile the way Main does: profileId is
 * recomputed from the root Main hashed. The launcher stores the realpath as
 * dataRoot, so Main also records the path it hashed as `profileRoot` (macOS
 * /var -> /private/var); that path must still resolve to the qualified root.
 * Without profileRoot the stored dataRoot is the hashed path. */
export declare function isDesktopActivityProfile(config: {
    dataRoot?: unknown;
    profileRoot?: unknown;
    profileId?: unknown;
    actorId?: unknown;
}, root: string): boolean;
