export interface WindowsOwnerFacts {
    readonly currentSid: string;
    readonly ownerSid: string;
    readonly allowSids: readonly string[];
    readonly protected: boolean;
    readonly directory: boolean;
    readonly identity: string;
    readonly sddl: string;
    readonly protectionOwnerEligible: boolean;
    readonly currentUserInheritableFullControl: boolean;
}
export interface WindowsProfileCustody {
    readonly currentSid: string;
    readonly rootIdentity: string;
    assertCurrent(): void;
    close(): void;
}
export interface WindowsActivityPermissions {
    verify(): boolean;
    close(): void;
}
/** Own the opaque context before its first verify can open any OS resource. */
export declare function createWindowsActivityPermissions(file: string): WindowsActivityPermissions;
/** Ordinary OS metadata; never a Native authority or a caller-supplied SID proof. */
export declare function inspectWindowsOwnerPath(path: string): WindowsOwnerFacts;
export declare function protectWindowsOwnerFile(path: string): void;
export declare function readWindowsProcessBirth(pid: number): string;
/** The DACL is supplied to CreateFile, before any secret bytes are written. */
export declare function writeWindowsPrivateFile(path: string, content: string, exclusive?: boolean): void;
export declare function ensureWindowsPrivateFile(path: string): void;
export declare function protectWindowsOwnerDirectory(path: string): void;
export declare function createWindowsPrivateDirectory(path: string): void;
/** Creation must be exclusive; never tighten an object that won a name race. */
export declare function createExclusiveWindowsPrivateDirectory(path: string): void;
export declare function holdWindowsProfile(root: string, initialize?: boolean, observeDatabases?: boolean): WindowsProfileCustody;
export declare function publishWindowsProfileFile(source: string, destination: string): void;
/** Preflight only: no path access or filesystem allocation. */
export declare function assertWindowsSecurityAvailable(): void;
/** Ordinary stores preserve current-SID ownership even with an elevated token.
 * Existing objects are checked, never chowned or repaired into adoption proof. */
export declare function prepareWindowsOwnedDatabase(path: string): void;
