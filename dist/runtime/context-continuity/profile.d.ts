export { readContinuityProfile } from './profile-identity.js';
/** Persisted legacy mapping is metadata, never current admission authority. */
export interface DesktopProfileIdentity {
    profileId: string;
    legacyProfileId?: string;
}
/** Identity metadata only. Main must serialize initialization before owners
 * start/migrate; this census never enrolls a Native/source or proves NoEscape. */
export declare function resolveDesktopProfile(dataRoot: string): DesktopProfileIdentity;
/** A moved data root retains identity. Corruption never triggers adoption. */
export declare function loadContinuityProfile(dataRoot: string, options?: {
    requireExisting?: boolean;
}): string;
