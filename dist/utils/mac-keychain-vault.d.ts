import type { CredentialBackend } from './system-credentials.js';
type Entries = Record<string, string>;
export type SealedVault = {
    version: 2;
    backend: 'keychain';
    keyId: string;
    sealed: string;
};
export declare class MacKeychainVault {
    #private;
    private readonly keys;
    readonly allowLegacy: (kind: "file" | "keychain") => boolean;
    constructor(keys: CredentialBackend, allowLegacy: (kind: "file" | "keychain") => boolean);
    private unlock;
    seal(entries: Entries, root: string, keyId?: string): SealedVault;
    open(state: SealedVault, root: string): Entries;
}
export {};
