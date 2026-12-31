import { resolveClonedModel } from '../providers/deepseek-models.js';
import { createOriginalModelSdkAttemptTransport, finishOriginalModelSdkAttempt } from '../runtime/original-model-sdk-attempt.js';
import { resolveObservationProviderDisclosure } from '../../runtime/sol-pi/observation-execution-scope.js';
import { createProviderDisclosureFetch, getProviderDisclosureSignal, assertProviderDisclosureActive, disposeProviderDisclosureContext } from '../../runtime/sol-pi/provider-disclosure.js';
import { setTimeout as delay } from 'node:timers/promises';
import { isAbortError } from '../runtime/abort-utils.js';
import { CompactionResponseError } from '../runtime/compaction-response.js';
import { resolveClonedCapabilityOverrides } from './catalog-identity.js';
const MAX_RETRIES = 3;
const CLAUDE_REQUEST_MAX_OUTPUT_TOKENS = 8192;
const STREAM_TIMEOUT_MS = 5 * 60_000; // 5 min per stream call
const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 529]);
const KIMI_CODING_COMPAT_USER_AGENT = 'claude-cli/1.0.0 (external, cli)';
function isKimiCodingEndpoint(baseUrl) {
    if (!baseUrl)
        return false;
    try {
        const url = new URL(baseUrl);
        return url.hostname === 'api.kimi.com' && url.pathname.startsWith('/coding');
    }
    catch {
        return false;
    }
}
function buildKimiCompatHeaders() {
    return {
        'User-Agent': KIMI_CODING_COMPAT_USER_AGENT,
        'X-Stainless-Lang': null,
        'X-Stainless-Package-Version': null,
        'X-Stainless-OS': null,
        'X-Stainless-Arch': null,
        'X-Stainless-Runtime': null,
        'X-Stainless-Runtime-Version': null,
        'X-Stainless-Retry-Count': null,
        'X-Stainless-Timeout': null,
    };
}
function isRetryableError(error) {
    if (isAbortError(error))
        return false;
    if (error instanceof Error) {
        const record = error;
        const status = record.status;
        if (typeof status === 'number' && RETRYABLE_STATUS.has(status))
            return true;
        const code = typeof record.code === 'string' ? record.code : '';
        if (/ERR_STREAM_PREMATURE_CLOSE|ECONNRESET|ETIMEDOUT|EPIPE|UND_ERR/i.test(code))
            return true;
        if (/overload|502|503|timeout|ECONNRESET|ETIMEDOUT|EPIPE|Bad gateway|Premature close|terminated|socket hang up|network|fetch failed/i.test(error.message))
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
export class ClaudeAdapter {
    credentialResolver;
    client;
    apiKey;
    baseUrl;
    capabilityOverrides;
    catalogIdentity;
    model;
    clientPromise = null;
    constructor(apiKey, model = 'claude-opus-4-6', baseUrl, capabilityOverrides, catalogIdentity, credentialResolver) {
        this.credentialResolver = credentialResolver;
        this.apiKey = apiKey;
        this.baseUrl = baseUrl;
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
    getOutputTokenReserve() { return CLAUDE_REQUEST_MAX_OUTPUT_TOKENS; }
    cloneWithModel(requestedModel) {
        const model = resolveClonedModel(requestedModel, this.catalogIdentity, 'anthropic', this.baseUrl);
        return new ClaudeAdapter(this.apiKey, model, this.baseUrl, resolveClonedCapabilityOverrides(model, this.capabilityOverrides, this.catalogIdentity), this.catalogIdentity, this.credentialResolver);
    }
    async getClient() {
        const credentials = this.credentialResolver?.();
        if (this.client) {
            return this.client;
        }
        if (!this.clientPromise) {
            this.clientPromise = import('@anthropic-ai/sdk').then(({ default: AnthropicSdk }) => {
                const client = new AnthropicSdk({
                    apiKey: credentials?.apiKey ?? this.apiKey,
                    baseURL: this.baseUrl,
                    maxRetries: MAX_RETRIES,
                    defaultHeaders: {
                        ...(credentials?.headers ?? {}),
                        ...(isKimiCodingEndpoint(this.baseUrl) ? buildKimiCompatHeaders() : {}),
                    },
                });
                this.client = client;
                return client;
            });
        }
        return this.clientPromise;
    }
    async *stream(messages, tools, systemPrompt, options) {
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
                const controller = new AbortController();
                const timer = setTimeout(() => controller.abort(), STREAM_TIMEOUT_MS);
                const signal = options?.signal
                    ? AbortSignal.any([controller.signal, options.signal])
                    : controller.signal;
                let emittedAny = false;
                try {
                    for await (const chunk of this.streamOnce(messages, tools, systemPrompt, options, signal)) {
                        emittedAny = true;
                        yield chunk;
                    }
                    return;
                }
                catch (error) {
                    if (disclosure !== undefined)
                        assertProviderDisclosureActive(disclosure);
                    clearTimeout(timer);
                    // 一旦本次尝试已产出 chunk（消费端已实时落地/上屏），重试会重复输出，必须放弃重试
                    if (options?.signal?.aborted || emittedAny || !isRetryableError(error) || attempt >= MAX_RETRIES) {
                        throw error;
                    }
                    const delayMs = Math.min(1000 * 2 ** attempt, 16000);
                    await sleep(delayMs, options?.signal);
                    attempt += 1;
                }
                finally {
                    clearTimeout(timer);
                    // Every attempt owns its transport, including successful completion.
                    controller.abort();
                }
            }
        }
        finally {
            if (disclosure !== undefined)
                disposeProviderDisclosureContext(disclosure);
        }
    }
    async *streamOnce(messages, tools, systemPrompt, options, signal) {
        const sourceMessages = options?.promptCache?.messages ?? messages;
        const anthropicMessages = sourceMessages.map((message) => {
            const content = [];
            for (const block of message.content) {
                if (block.type === 'text') {
                    content.push({
                        type: 'text',
                        text: block.text,
                        cache_control: block.cache_control,
                    });
                    continue;
                }
                if (block.type === 'image') {
                    content.push({
                        type: 'image',
                        source: block.source,
                        cache_control: block.cache_control,
                    });
                    continue;
                }
                if (block.type === 'tool_use') {
                    content.push({
                        type: 'tool_use',
                        id: block.id,
                        name: block.name,
                        input: block.input,
                        cache_control: block.cache_control,
                    });
                    continue;
                }
                if (block.type === 'tool_result') {
                    content.push({
                        type: 'tool_result',
                        tool_use_id: block.tool_use_id,
                        content: block.content,
                        is_error: block.is_error,
                        cache_control: block.cache_control,
                    });
                    continue;
                }
            }
            return {
                role: message.role,
                content,
            };
        });
        const sourceTools = options?.promptCache?.tools ?? tools;
        const anthropicTools = sourceTools.map((t) => ({
            name: t.name,
            description: t.description,
            input_schema: t.inputSchema,
            cache_control: t.cache_control,
        }));
        const modelPhysical = createOriginalModelSdkAttemptTransport(signal, options?.providerDisclosure);
        let originalFailure;
        try {
            const sharedClient = await this.getClient();
            const physicalFetch = modelPhysical?.fetch ?? globalThis.fetch.bind(globalThis);
            const client = options?.providerDisclosure || modelPhysical
                ? sharedClient.withOptions({ fetch: options?.providerDisclosure ? createProviderDisclosureFetch(options.providerDisclosure, physicalFetch) : physicalFetch, ...(modelPhysical ? { maxRetries: 0 } : {}) })
                : sharedClient;
            const parameters = {
                model: this.model,
                max_tokens: options?.maxOutputTokens ?? CLAUDE_REQUEST_MAX_OUTPUT_TOKENS,
                system: (options?.promptCache?.systemPrompt ?? systemPrompt),
                messages: anthropicMessages,
                tools: anthropicTools.length > 0 ? anthropicTools : undefined,
            };
            // The high-level MessageStream uses this exact low-level SDK entry. This
            // consumer needs raw events, not its additional lazy-input accumulator.
            const stream = modelPhysical
                ? await modelPhysical.createAnthropic(client, { ...parameters, stream: true })
                : client.messages.stream(parameters, { signal });
            let terminal = false;
            let incompleteSummary = false;
            let stopReason;
            // Buffer for tool_use arguments
            const toolBuffers = new Map();
            for await (const event of stream) {
                if (options?.requireCompleteResponse && terminal && event.type !== 'message_delta')
                    incompleteSummary = true;
                if (event.type === 'message_start') {
                    // 输出 usage 信息
                    const usage = event.message.usage;
                    if (usage) {
                        yield {
                            type: 'usage',
                            usage: {
                                inputTokens: usage.input_tokens ?? 0,
                                outputTokens: usage.output_tokens ?? 0,
                                cacheCreationInputTokens: usage.cache_creation_input_tokens ?? undefined,
                                cacheReadInputTokens: usage.cache_read_input_tokens ?? undefined,
                            },
                        };
                    }
                }
                else if (event.type === 'content_block_start' && event.content_block.type === 'tool_use') {
                    if (options?.requireCompleteResponse)
                        incompleteSummary = true;
                    toolBuffers.set(event.index, {
                        id: event.content_block.id,
                        name: event.content_block.name,
                        jsonBuffer: '',
                    });
                }
                else if (event.type === 'content_block_delta') {
                    const delta = event.delta;
                    if (delta.type === 'text_delta') {
                        yield { type: 'text', delta: delta.text };
                    }
                    else if (delta.type === 'input_json_delta') {
                        const buf = toolBuffers.get(event.index);
                        if (buf) {
                            buf.jsonBuffer += delta.partial_json;
                            if (buf.name === 'render_ui' && tools.some(tool => tool.name === 'render_ui')) {
                                if (buf.jsonBuffer.length > 1_000_000)
                                    throw Error('UI payload limit');
                                if (delta.partial_json.includes('}'))
                                    yield { type: 'ui_preview', id: buf.id, input: buf.jsonBuffer };
                            }
                        }
                    }
                }
                else if (event.type === 'content_block_stop') {
                    const buf = toolBuffers.get(event.index);
                    if (buf) {
                        let input = {};
                        try {
                            input = JSON.parse(buf.jsonBuffer || '{}');
                        }
                        catch {
                            input = { _raw: buf.jsonBuffer };
                        }
                        yield { type: 'tool_use', id: buf.id, name: buf.name, input };
                        toolBuffers.delete(event.index);
                    }
                }
                else if (event.type === 'message_delta') {
                    if (event.delta.stop_reason != null) {
                        if (terminal)
                            incompleteSummary = true;
                        stopReason = String(event.delta.stop_reason);
                    }
                    // 更新 usage 信息
                    const usage = event.usage;
                    if (usage) {
                        yield {
                            type: 'usage',
                            usage: {
                                inputTokens: 0, // message_delta 只包含 output tokens
                                outputTokens: usage.output_tokens ?? 0,
                            },
                        };
                    }
                    if (!options?.requireCompleteResponse && options?.maxOutputTokens !== undefined && ['max_tokens', 'model_context_window_exceeded'].includes(String(event.delta.stop_reason)))
                        throw new Error('memory_output_incomplete');
                }
                else if (event.type === 'message_stop') {
                    terminal = true;
                    if (!options?.requireCompleteResponse)
                        yield { type: 'done' };
                }
            }
            if (options?.requireCompleteResponse) {
                if (!terminal || incompleteSummary || toolBuffers.size > 0 || !['end_turn', 'stop_sequence'].includes(stopReason ?? ''))
                    throw new CompactionResponseError('provider_incomplete');
                yield { type: 'done' };
            }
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
