/** Read-only consumers never initialize identity or create a missing directory. */
export declare function readContinuityProfile(dataRoot: string): string;
/** Main's service-scope id for a profile born with a continuity UUID. Scope
 * consumers (DSH, writer control, KSwarm, dispatch) require 64 hex chars, so the
 * UUID is carried as a domain-separated digest. It is bound to the persisted
 * continuity profile, so a moved data root keeps its scope; it grants no
 * authority by itself. */
export declare function desktopContinuityScopeProfileId(continuityProfileId: string): string;
