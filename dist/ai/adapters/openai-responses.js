import { resolveClonedModel } from '../providers/deepseek-models.js';
import { createOriginalModelSdkAttemptTransport, finishOriginalModelSdkAttempt } from '../runtime/original-model-sdk-attempt.js';
import { resolveObservationProviderDisclosure } from '../../runtime/sol-pi/observation-execution-scope.js';
import { createProviderDisclosureFetch, getProviderDisclosureSignal, assertProviderDisclosureActive, disposeProviderDisclosureContext } from '../../runtime/sol-pi/provider-disclosure.js';
import { setTimeout as delay } from 'node:timers/promises';
import { isAbortError } from '../runtime/abort-utils.js';
import { CompactionResponseError } from '../runtime/compaction-response.js';
import { resolveClonedCapabilityOverrides } from './catalog-identity.js';
const STREAM_TIMEOUT_MS = 5 * 60_000;
const MAX_RETRIES = 2;
function isRetryableError(error) {
    if (isAbortError(error))
        return false;
    if (error instanceof Error) {
        if (error.name === 'TimeoutError')
            return true;
        const record = error;
        const code = typeof record.code === 'string' ? record.code : '';
        if (/ERR_STREAM_PREMATURE_CLOSE|ECONNRESET|ETIMEDOUT|EPIPE|UND_ERR/i.test(code))
            return true;
        if (/ECONNRESET|ETIMEDOUT|EPIPE|fetch failed|network|Premature close|terminated|socket hang up/i.test(error.message))
            return true;
    }
    return false;
}
async function sleep(ms, signal) {
    if (signal)
        await delay(ms, undefined, { signal });
    else
        await new Promise(resolve => setTimeout(resolve, ms));
}
export class OpenAIResponsesAdapter {
    credentialResolver;
    apiKey;
    baseUrl;
    defaultHeaders;
    capabilityOverrides;
    catalogIdentity;
    model;
    constructor(apiKey, model = 'gpt-4.1', baseUrl, defaultHeaders, capabilityOverrides, catalogIdentity, credentialResolver) {
        this.credentialResolver = credentialResolver;
        this.apiKey = apiKey;
        this.baseUrl = baseUrl;
        this.defaultHeaders = defaultHeaders;
        this.capabilityOverrides = capabilityOverrides;
        this.catalogIdentity = catalogIdentity;
        this.model = model;
    }
    getModelName() {
        return this.model;
    }
    getCapabilities() {
        return this.capabilityOverrides ?? {};
    }
    cloneWithModel(requestedModel) {
        const model = resolveClonedModel(requestedModel, this.catalogIdentity, 'openai_responses', this.baseUrl);
        return new OpenAIResponsesAdapter(this.apiKey, model, this.baseUrl, this.defaultHeaders, resolveClonedCapabilityOverrides(model, this.capabilityOverrides, this.catalogIdentity), this.catalogIdentity, this.credentialResolver);
    }
    async *stream(messages, tools, systemPrompt, options) {
        const credentials = this.credentialResolver?.();
        const disclosure = resolveObservationProviderDisclosure(options?.providerDisclosure);
        if (disclosure !== undefined) {
            assertProviderDisclosureActive(disclosure);
            const disclosureSignal = getProviderDisclosureSignal(disclosure);
            options = { ...options, providerDisclosure: disclosure, signal: options?.signal ? AbortSignal.any([options.signal, disclosureSignal]) : disclosureSignal };
        }
        try {
            let attempt = 0;
            while (true) {
                options?.signal?.throwIfAborted();
                let emittedAny = false;
                try {
                    for await (const chunk of this.streamOnce(messages, tools, systemPrompt, options, credentials)) {
                        emittedAny = true;
                        yield chunk;
                    }
                    return;
                }
                catch (error) {
                    if (disclosure !== undefined)
                        assertProviderDisclosureActive(disclosure);
                    // 已产出 chunk 后重试会重复输出，必须放弃重试
                    if (options?.signal?.aborted || emittedAny || !isRetryableError(error) || attempt >= MAX_RETRIES)
                        throw error;
                    const delayMs = Math.min(2000 * 2 ** attempt, 10000);
                    await sleep(delayMs, options?.signal);
                    attempt++;
                }
            }
        }
        finally {
            if (disclosure !== undefined)
                disposeProviderDisclosureContext(disclosure);
        }
    }
    async *streamOnce(messages, tools, systemPrompt, options, credentials) {
        const modelPhysical = createOriginalModelSdkAttemptTransport(options?.signal);
        let originalFailure;
        try {
            const signal = options?.signal;
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), STREAM_TIMEOUT_MS);
            const mergedSignal = signal
                ? AbortSignal.any([controller.signal, signal])
                : controller.signal;
            const endpoint = new URL('responses', ensureTrailingSlash(this.baseUrl)).toString();
            let response;
            try {
                const fetchImpl = options?.providerDisclosure
                    ? createProviderDisclosureFetch(options.providerDisclosure, modelPhysical?.fetch ?? globalThis.fetch.bind(globalThis)) : modelPhysical?.fetch ?? fetch;
                response = await fetchImpl(endpoint, {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${credentials?.apiKey ?? this.apiKey}`,
                        'Content-Type': 'application/json',
                        ...(credentials?.headers ?? this.defaultHeaders ?? {}),
                    },
                    body: JSON.stringify({
                        model: this.model,
                        ...(options?.maxOutputTokens !== undefined ? { max_output_tokens: options.maxOutputTokens } : {}),
                        input: buildResponsesInput(messages, systemPrompt),
                        ...(isGlobalPublicOpenAIResponsesBaseUrl(this.baseUrl) ? { store: false } : {}),
                        tools: tools.length > 0
                            ? tools.map((tool) => ({
                                type: 'function',
                                name: tool.name,
                                description: tool.description,
                                parameters: tool.inputSchema,
                            }))
                            : undefined,
                    }),
                    signal: mergedSignal,
                });
            }
            catch (error) {
                clearTimeout(timer);
                throw error;
            }
            finally {
                clearTimeout(timer);
            }
            if (!response.ok) {
                throw new Error(`${response.status} ${await (modelPhysical ? modelPhysical.readText(response) : response.text())}`);
            }
            let result;
            try {
                result = await (modelPhysical ? modelPhysical.readJSON(response) : response.json());
            }
            catch (error) {
                if (options?.requireCompleteResponse && !isAbortError(error))
                    throw new CompactionResponseError('provider_incomplete', { cause: error });
                throw error;
            }
            if (options?.requireCompleteResponse && (!result || result.status !== 'completed' || !Array.isArray(result.output)
                || result.output.some(item => !item || typeof item.type !== 'string' || item.type === 'function_call'
                    || (item.type === 'message' && (!Array.isArray(item.content)
                        || item.content.some(content => !content || content.type === 'refusal'
                            || (content.type === 'output_text' && typeof content.text !== 'string'))))))) {
                if (result?.usage)
                    yield { type: 'usage', usage: { inputTokens: result.usage.input_tokens ?? 0, outputTokens: result.usage.output_tokens ?? 0 } };
                throw new CompactionResponseError('provider_incomplete');
            }
            if (options?.maxOutputTokens !== undefined && result.status !== 'completed')
                throw new Error('memory_output_incomplete');
            for (const item of result.output ?? []) {
                if (item.type === 'message') {
                    for (const content of item.content ?? []) {
                        if (content.type === 'output_text' && content.text) {
                            yield { type: 'text', delta: content.text };
                        }
                    }
                    continue;
                }
                if (item.type === 'function_call') {
                    if (!item.call_id || !item.name) {
                        throw new Error('Invalid Responses function_call: missing call_id or name');
                    }
                    let input = {};
                    try {
                        input = JSON.parse(item.arguments ?? '{}');
                    }
                    catch {
                        input = { _raw: item.arguments ?? '' };
                    }
                    yield {
                        type: 'tool_use',
                        id: item.call_id,
                        name: item.name,
                        input,
                    };
                }
            }
            if (result.usage || !options?.requireCompleteResponse) {
                yield {
                    type: 'usage',
                    usage: {
                        inputTokens: result.usage?.input_tokens ?? 0,
                        outputTokens: result.usage?.output_tokens ?? 0,
                    },
                };
            }
            yield { type: 'done' };
        }
        catch (raw) {
            originalFailure = { raw };
            throw raw;
        }
        finally {
            await finishOriginalModelSdkAttempt(modelPhysical, originalFailure);
        }
    }
}
export function isGlobalPublicOpenAIResponsesBaseUrl(baseUrl) {
    return baseUrl === 'https://api.openai.com/v1'
        || baseUrl === 'https://api.openai.com/v1/';
}
function ensureTrailingSlash(baseUrl) {
    if (!baseUrl) {
        throw new Error('openai_responses 协议需要配置 baseUrl');
    }
    return baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
}
export function buildResponsesInput(messages, systemPrompt) {
    const items = [
        {
            role: 'system',
            content: [{ type: 'input_text', text: systemPrompt }],
        },
    ];
    for (const message of messages) {
        let content = [];
        const flushMessage = () => {
            if (content.length === 0)
                return;
            items.push({
                role: message.role,
                content,
            });
            content = [];
        };
        for (const block of message.content) {
            if (block.type === 'text') {
                content.push({ type: 'input_text', text: block.text });
                continue;
            }
            if (block.type === 'image') {
                content.push({
                    type: 'input_image',
                    image_url: `data:${block.source.media_type};base64,${block.source.data}`,
                });
                continue;
            }
            if (block.type === 'tool_use') {
                flushMessage();
                items.push({
                    type: 'function_call',
                    call_id: block.id,
                    name: block.name,
                    arguments: JSON.stringify(block.input),
                });
                continue;
            }
            if (block.type === 'tool_result') {
                flushMessage();
                items.push({
                    type: 'function_call_output',
                    call_id: block.tool_use_id,
                    output: block.content,
                });
            }
        }
        flushMessage();
    }
    return items;
}
