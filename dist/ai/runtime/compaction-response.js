/** A bounded diagnostic; never includes provider payloads or private history. */
export class CompactionResponseError extends Error {
    reason;
    code = 'compaction_response_incomplete';
    retryable = false;
    constructor(reason, options) {
        super(`compaction_response_incomplete:${reason}`, options);
        this.reason = reason;
        this.name = 'CompactionResponseError';
    }
}
/** Drain the original stream before installing any summary, including late usage/errors. */
export async function collectCompactionResponse(stream, options = {}) {
    options.signal?.throwIfAborted();
    const text = [];
    let terminal = false, failure;
    try {
        for await (const chunk of stream) {
            if (chunk.type !== 'usage')
                options.signal?.throwIfAborted();
            options.onProgress?.();
            if (chunk.type === 'usage')
                continue;
            if (terminal)
                failure ??= 'content_after_terminal';
            if (chunk.type === 'done')
                terminal = true;
            else if (chunk.type === 'tool_use')
                failure ??= 'unexpected_tool';
            else if (chunk.type === 'text')
                text.push(chunk.delta);
        }
    }
    catch (error) {
        options.signal?.throwIfAborted();
        throw error;
    }
    options.signal?.throwIfAborted();
    if (failure)
        throw new CompactionResponseError(failure);
    if (!terminal)
        throw new CompactionResponseError('missing_terminal');
    const summary = text.join('').trim();
    if (!summary && !options.allowEmpty)
        throw new CompactionResponseError('empty');
    return summary;
}
