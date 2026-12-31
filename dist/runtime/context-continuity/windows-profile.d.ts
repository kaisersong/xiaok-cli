import type { DesktopProfileIdentity } from './profile.js';
/** Read-only consumers neither initialize identity nor touch a database/lock. */
export declare function readWindowsContinuityProfile(root: string): string;
/** A mapping is accepted only with SID-qualified metadata and the same UUID. */
export declare function readWindowsLegacyProfileAlias(root: string, profileId: string): string | undefined;
export declare function resolveWindowsDesktopProfile(dataRoot: string, options?: {
    requireExisting?: boolean;
}): DesktopProfileIdentity;
/** Narrow legacy routing exception only; it never creates a mapping or identity. */
export declare function hasWindowsLegacyProfile(root: string, expectedLegacy: string, profileRoot?: string): boolean;
