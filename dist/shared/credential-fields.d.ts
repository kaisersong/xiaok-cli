export declare function isSensitiveCredentialPath(path: string[]): boolean;
/** Main-only callers use this to validate answers; never return this list in a DTO. */
export declare function configuredCredentialValues(value: unknown, path?: string[]): string[];
