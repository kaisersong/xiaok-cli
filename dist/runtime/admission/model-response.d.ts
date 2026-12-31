export type DshReportedUsage = Readonly<{
    kind: 'reported';
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    cachedInputTokens: number;
    uncachedInputTokens: number;
    reasoningTokens: number | null;
    chargedCostUpperBoundMicros: number;
    costBasis: 'conservative_upper_bound';
}>;
export interface DshUnverifiedProviderResponse {
    readonly kind: 'unverified_provider_response';
    readonly responseId: string;
    readonly usage: DshReportedUsage | Readonly<{
        kind: 'unknown';
    }>;
    readonly text: Readonly<{
        kind: 'complete';
        content: string;
    }> | Readonly<{
        kind: 'unusable';
    }>;
}
/** Decode bytes obtained by the actual provider owner separately from its
 * SDK/budget fate. This DTO cannot authenticate a response or settle funds.
 * Truncated/unusable content does not erase reported billable usage. */
export declare function decodeDshChatCompletion(raw: unknown): DshUnverifiedProviderResponse;
