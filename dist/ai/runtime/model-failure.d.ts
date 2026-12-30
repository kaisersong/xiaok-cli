/** Safe, data-only model diagnostics. Raw provider payloads never cross this boundary. */
export type ModelFailureProvider = 'glm' | 'kimi' | 'other';
export type ModelFailureCategory = 'quota' | 'balance' | 'subscription' | 'account_restricted' | 'authentication' | 'permission' | 'key_scope' | 'model_not_found' | 'context_length' | 'content_filter' | 'request' | 'rate_limit' | 'server' | 'timeout' | 'network' | 'incomplete_response' | 'protocol' | 'internal' | 'aborted' | 'unknown';
export interface ModelFailureDiagnostic {
    source: 'provider' | 'connection' | 'xiaok' | 'unknown';
    provider: ModelFailureProvider;
    category: ModelFailureCategory;
    retryable: boolean;
    status?: number;
    providerCode?: string;
    transportCode?: string;
    internalCode?: string;
    resetAt?: string;
    retryAfterMs?: number;
    retryAfterTooLong?: true;
    contextInputTokens?: number;
    contextWindowTokens?: number;
}
/** Data descriptors only: diagnostics must not execute arbitrary error getters. */
declare function data(value: unknown, key: string): unknown;
/** Revalidate at event/log/UI sinks; never spread a caller-supplied object. */
export declare function sanitizeModelFailure(value: unknown): ModelFailureDiagnostic | undefined;
export declare function associateModelFailure(error: unknown, failure: ModelFailureDiagnostic): void;
export declare function getModelFailure(error: unknown): ModelFailureDiagnostic | undefined;
export declare function classifyModelFailure(raw: unknown, provider?: ModelFailureProvider, now?: number): ModelFailureDiagnostic;
export declare function markModelReadFailure(error: unknown): ModelFailureDiagnostic;
export declare function createModelProviderError(raw: unknown, provider: ModelFailureProvider): Error;
export declare function formatModelFailure(value: ModelFailureDiagnostic): string;
export declare function formatModelRecoveryExhaustion(failure?: ModelFailureDiagnostic): string;
export { data as readModelFailureField };
