import { type ModelFailureDiagnostic } from './model-failure.js';
import type { ModelStreamPhysicalRun } from './model-stream-physical-owner.js';
import type { StreamChunk } from '../../types.js';
export interface ModelRecoveryPolicy {
    windowMs: number;
    idleMs: number;
    initialDelayMs: number;
    maxDelayMs: number;
}
export interface ModelRecoveryNotice {
    attempt: number;
    delayMs: number;
    remainingMs: number;
    failure?: ModelFailureDiagnostic;
}
export declare function resolveModelRecoveryPolicy(env?: NodeJS.ProcessEnv): ModelRecoveryPolicy;
/** Retries only model reads. Callers never execute tools until a complete stream commits. */
export declare function recoverModelStream(input: {
    open(signal: AbortSignal): AsyncIterable<StreamChunk>;
    signal: AbortSignal;
    physicalRun?: ModelStreamPhysicalRun;
    policy?: ModelRecoveryPolicy;
    onRetry?(notice: ModelRecoveryNotice): void | Promise<void>;
    /** Rebuild a smaller request after a provider rejects the input. Never retry unchanged input. */
    compactContext?(): boolean;
    /** Additional owner gate; it cannot make permanent errors recoverable. */
    shouldRetry?(error: unknown): boolean;
}): AsyncIterable<StreamChunk>;
