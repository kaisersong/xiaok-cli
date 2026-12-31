import type { MacKeychainVault } from './mac-keychain-vault.js';
import { spawnSync } from 'node:child_process';
import type { CredentialBackend } from './system-credentials.js';
export type CredentialStoreKind = 'file' | 'keychain';
/** Restrict the dedicated Windows bucket even for a custom config directory. */
export declare function protectCredentialPath(path: string, directory: boolean, platform?: NodeJS.Platform, run?: typeof spawnSync): void;
/** One private atomic vault. The config still holds only owner/field-bound UUIDs. */
export declare class CredentialStore implements CredentialBackend {
    private readonly configRoot;
    private readonly keychain;
    private readonly vault?;
    constructor(configRoot: string, keychain: CredentialBackend, vault?: MacKeychainVault | undefined);
    private directory;
    private checkFile;
    private text;
    private read;
    private write;
    private locked;
    kind(): CredentialStoreKind;
    private entries;
    private persist;
    get(id: string): string | null;
    put(id: string, value: string): void;
    select(kind: CredentialStoreKind): void;
    private nativeGet;
    private nativePut;
}
