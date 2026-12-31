export { isSensitiveCredentialPath } from '../shared/credential-fields.js';
import { type CredentialBackend } from './system-credentials.js';
export declare const protectedJsonDigest: (file: string) => string;
/** Sensitive fields are absent from this JSON file; only owner/field-bound credential references remain. */
export declare class ProtectedJsonFile {
    private readonly backend;
    readonly file: string;
    private readonly owner;
    constructor(file: string, backend?: CredentialBackend);
    private check;
    private refs;
    private reveal;
    private hydrate;
    private seal;
    private atomic;
    private lock;
    private raw;
    private needsMigration;
    /** A read-only, credential-free view. Resolution stays bound to this file revision. */
    readPublic(): {
        value: Record<string, unknown> | undefined;
        readonly digest: string;
        credentialPaths: string[][];
        credentialVersion: (path: string[]) => string;
        resolve: (path: string[]) => unknown;
    };
    assertCompleteCredentials(input: unknown): void;
    /** CLI-only semantic edit: no provider or credential fields are accepted. */
    updateModelSelection(models: Record<string, unknown>, provider: string, model: string, expectedHash: string, initial?: Record<string, unknown>): void;
    read(): Record<string, unknown> | undefined;
    save(input: unknown, expectedHash?: string, commit?: () => void): {
        digest: string;
        backupDigest: string;
    };
    update(update: (value: Record<string, unknown>) => unknown): Record<string, unknown>;
    updateAutomation(enabled: boolean, expectedHash?: string, initial?: Record<string, unknown>): void;
}
