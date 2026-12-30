export interface Versioned {
    value: Record<string, unknown> | undefined;
    digest: string;
    backupDigest: string;
}
export declare function readProtectedJsonVersionedSync(file: string): Versioned;
export declare function readProtectedJsonSync(file: string): Record<string, unknown> | undefined;
export declare function readProtectedJsonVersioned(file: string): Promise<Versioned>;
export declare function readProtectedJson(file: string): Promise<Record<string, unknown> | undefined>;
export declare function saveProtectedJson(file: string, value: unknown, expectedHash?: string, signal?: AbortSignal): Promise<Versioned>;
export declare function updateProtectedJson(file: string, update: (value: Record<string, unknown>) => Record<string, unknown>, signal?: AbortSignal): Promise<void>;
export declare function updateProtectedAutomationSync(file: string, enabled: boolean, initial?: Record<string, unknown>): void;
