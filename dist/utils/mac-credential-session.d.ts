import type { Versioned } from './protected-json-async.js';
type Request = {
    file: string;
    operation: 'read' | 'save';
    value?: unknown;
    expectedHash?: string;
};
export declare function registerCredentialMigrationPrompt(prompt: () => Promise<boolean>): void;
export declare function retryCredentialUnlock(): Promise<void>;
export declare function macCredentialOperation(request: Request, signal?: AbortSignal): Promise<Versioned>;
export {};
