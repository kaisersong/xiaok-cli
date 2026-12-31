import { type ProviderDisclosureContext } from '../../runtime/sol-pi/provider-disclosure.js';
export declare function readOriginalGenericModelSdkPhysicalReceipt(context: unknown, permit: unknown, receipt: unknown): Readonly<{
    attemptId: string;
    requestDigest: string;
    assertKnown(): void;
}>;
export interface OriginalModelSdkAttemptTransport {
    readonly fetch: typeof globalThis.fetch;
    createOpenAI(client: unknown, request: unknown): Promise<unknown>;
    createAnthropic(client: unknown, request: unknown): Promise<unknown>;
    readJSON(response: unknown): Promise<unknown>;
    readText(response: unknown): Promise<string>;
    finish(): Promise<void>;
}
/** One existing SDK operation, with one M for each actual HTTP invocation.
 * This is a resource gate, never provider disclosure or a business grant. */
export declare function createOriginalModelSdkAttemptTransport(signal?: AbortSignal, disclosure?: ProviderDisclosureContext, limits?: {
    timeoutMs: number;
    maxResponseBytes: number;
}, originalSemanticTransport?: unknown): OriginalModelSdkAttemptTransport | null;
/** Preserve the original SDK first cause while joining its actual cleanup.
 * Only a private transport born above can supply this completion function. */
export declare function finishOriginalModelSdkAttempt(transport: unknown, first?: {
    raw: unknown;
}): Promise<void>;
