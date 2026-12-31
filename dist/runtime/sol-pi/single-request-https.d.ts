import { type RequestOptions } from 'node:https';
export interface SingleRequestSourceHooks {
    beforeTransport(this: SingleRequestSourceHooks, phase: 'connect' | 'send'): void;
    observeRawFailure(this: SingleRequestSourceHooks, raw: unknown): void;
}
export interface SingleRequestHttpsOptions {
    destination: string;
    expectedBody: string;
    method?: 'POST' | 'GET';
    transportProfile?: 'model_stream_v1';
    timeoutMs: number;
    maxResponseBytes: number;
    signal?: AbortSignal;
    /** Internal test TLS trust only. Never populated by a product policy. */
    certificateAuthority?: RequestOptions['ca'];
    trackPhysicalDrain?: (drain: Promise<void>) => void;
    /** Fixed package lifecycle hooks, never policy/renderer/tool fields or provider authorization. */
    sourceHooks?: SingleRequestSourceHooks;
}
/** Actual original response/body/close receipt. No copied status/closed DTO can
 * establish this membership or turn an unknown visible tail into completion. */
export declare function readOriginalSingleRequestPhysicalReceipt(receipt: unknown): Readonly<{
    kind: 'single_request_physical_receipt_v1';
    destination: string;
    method: string;
    requestBody: string;
    status: number;
    assertKnown(): void;
}>;
/** Narrowing lifecycle hooks only. Presence is never a capacity or Source grant. */
export declare function attachOriginalSingleRequestResourceGate(fetch: unknown, gate: unknown): void;
export interface BrokerAdmissionLoopbackOptions {
    action: 'baseline' | 'apply' | 'read';
    expectedBody: string;
    signal: AbortSignal;
}
/** Fixed local control transport only. This factory does not authenticate a
 * Broker command or confer Main/Source authority. No URL/profile override. */
export declare function createBrokerAdmissionLoopbackFetch(options: BrokerAdmissionLoopbackOptions): typeof globalThis.fetch;
/** One physical native HTTPS request. No redirects/retries; not an authorization issuer. */
export declare function createSingleRequestHttpsFetch(options: SingleRequestHttpsOptions): typeof globalThis.fetch;
/** Narrowing-only classification of this package's original error. Never an authority or successful-close proof. */
export declare function isSingleRequestSourceUnknown(raw: unknown): boolean;
export interface SingleRequestOwnedReply {
    status: number;
    bytes: Uint8Array;
    headers: {
        etag: string | null;
        requestId: string | null;
        link: string | null;
        retryAfter: string | null;
        date: string | null;
    };
    ownExtras: unknown[];
    ownUnknown: boolean;
}
/** Original-instance custody and real body/close only. This marker grants neither A authority nor Native qualification. */
export declare function readSingleRequestOwnedReply(fetch: typeof globalThis.fetch, raw: unknown): Promise<SingleRequestOwnedReply>;
/** Membership only: no object properties, parser, or completion claim. */
export declare function isOriginalSingleRequestResponse(fetch: unknown, response: unknown): boolean;
/** Streaming SDKs already consume their body. Join the original request,
 * socket, response and terminal stream close; never read that body twice. */
export declare function readOriginalSingleRequestStreamPhysicalReceipt(fetch: typeof globalThis.fetch, raw: unknown): Promise<object>;
