import type { StreamChunk } from '../../types.js';
type Failure = 'provider_incomplete' | 'missing_terminal' | 'unexpected_tool' | 'content_after_terminal' | 'empty';
/** A bounded diagnostic; never includes provider payloads or private history. */
export declare class CompactionResponseError extends Error {
    readonly reason: Failure;
    readonly code = "compaction_response_incomplete";
    readonly retryable = false;
    constructor(reason: Failure, options?: ErrorOptions);
}
/** Drain the original stream before installing any summary, including late usage/errors. */
export declare function collectCompactionResponse(stream: AsyncIterable<StreamChunk>, options?: {
    signal?: AbortSignal;
    onProgress?: () => void;
    allowEmpty?: boolean;
}): Promise<string>;
export {};
