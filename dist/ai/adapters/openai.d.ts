import OpenAI from 'openai';
import type { ModelAdapter, Message, ToolDefinition, StreamChunk } from '../../types.js';
import type { ModelCapabilities, StreamOptions } from '../runtime/model-capabilities.js';
import { type OpenAIAdapterInit } from '../providers/model-harness-profile.js';
export declare class OpenAIAdapter implements ModelAdapter {
    private clientInstance?;
    private createClient;
    get client(): OpenAI;
    set client(value: OpenAI);
    private readonly credentialResolver?;
    private readonly apiKey;
    private readonly resolvedHeaders?;
    private readonly kimiCodingHeadersApplied;
    private readonly onUsageDiagnostic;
    readonly harnessContext: OpenAIAdapterInit['harnessContext'];
    private readonly experimentalToolOrder;
    private reasoningDialectState;
    constructor(init: OpenAIAdapterInit, experimentalToolOrder?: Readonly<import("../providers/experimental-tool-order.js").ExperimentalToolOrder> | null);
    getModelName(): string;
    getHarnessProfileId(): string;
    /**
     * Read-only identity view. Authorization ownership is established by the
     * concrete adapter instance, never by a caller-provided string or registrar.
     */
    getOwnedHarnessProfileId(): OpenAIAdapterInit['harnessContext']['profile']['id'] | undefined;
    getCapabilities(): Readonly<ModelCapabilities>;
    dispose(): void;
    cloneWithModel(requestedModel: string): OpenAIAdapter;
    stream(messages: Message[], tools: ToolDefinition[], systemPrompt: string, options?: StreamOptions): AsyncIterable<StreamChunk>;
    /** Host request planning only. Strict signed transcripts have no preview path. */
    getObservationRequestPreview(messages: Message[], tools: ToolDefinition[], systemPrompt: string, options?: StreamOptions): {
        serializedBody: string;
        destination: string;
    } | undefined;
    private buildChatRequest;
    private streamOnce;
}
