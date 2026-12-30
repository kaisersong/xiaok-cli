import { type CredentialStoreKind } from './credential-store.js';
export interface CredentialBackend {
    get(id: string): string | null;
    put(id: string, value: string): void;
}
/** CLI/credential worker: default file, optionally keychain. */
export declare function systemCredentialBackend(): CredentialBackend;
export declare function getCredentialStore(): CredentialStoreKind;
export declare function setCredentialStore(kind: CredentialStoreKind): void;
export declare function sessionCredentials(allowLegacy: () => boolean): CredentialBackend;
