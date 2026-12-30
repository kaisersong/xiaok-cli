export interface DshBoundedRequestPlan {
    readonly kind: 'unverified_request_plan';
    readonly purpose: 'assessment' | 'preview' | 'draft';
    readonly providerId: string;
    readonly modelId: string;
    readonly modelProfileId: string;
    readonly protocol: 'openai_legacy';
    readonly destination: string;
    readonly serializedBody: string;
    readonly bodyHash: string;
    readonly sourceManifestHash: string;
    readonly pricingHash: string;
    readonly pricingEvidenceHash: string;
    readonly validUntil: number;
    readonly maxInputTokens: number;
    readonly maxOutputTokens: number;
    readonly maxTokens: number;
    readonly maxCostMicros: number;
    readonly toolRounds: 0;
}
/** Data and arithmetic only. The caller must independently authenticate the
 * profile, price, source and destination, then reserve in the original owner.
 * Neither this DTO nor its hashes are an authorization or a pricing receipt. */
export declare function buildDshBoundedRequest(input: unknown, now: number): DshBoundedRequestPlan;
