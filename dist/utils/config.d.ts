import type { Config } from '../types.js';
export declare function getConfigDir(subdir?: string): string;
export declare function getConfigPath(): string;
export declare class ConfigPermissionError extends Error {
    constructor(path: string, cause?: unknown);
}
export declare function loadConfig(): Promise<Config>;
/** Shared normalized read for synchronous Store construction and async callers. */
export declare function loadConfigSync(): Config;
export declare function saveConfig(config: Config): Promise<void>;
/** One synchronous semantic edit; does not make unrelated whole-config writers transactional. */
export declare function updateGlobalBackgroundAutoRun(enabled: unknown, requestSource?: 'user' | 'agent' | 'scheduler'): void;
/** Fixed Main consumer can update a bound credential without a stale whole-config write. */
export declare function updateConfigCredential(update: (config: Config) => Config, signal?: AbortSignal): Promise<void>;
