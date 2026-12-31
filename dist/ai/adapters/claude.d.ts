import type { AdapterCredentialResolver } from '../providers/model-harness-profile.js';
import type Anthropic from '@anthropic-ai/sdk';
import type { ModelAdapter, Message, ToolDefinition, StreamChunk } from '../../types.js';
import type { ModelCapabilities, StreamOptions } from '../runtime/model-capabilities.js';
import { type AdapterCatalogIdentity } from './catalog-identity.js';
export declare class ClaudeAdapter implements ModelAdapter {
    private readonly credentialResolver?;
    client?: Anthropic;
    private readonly apiKey;
    private readonly baseUrl?;
    private readonly capabilityOverrides?;
    private readonly catalogIdentity?;
    private model;
    private clientPromise;
    constructor(apiKey: string, model?: string, baseUrl?: string, capabilityOverrides?: Partial<ModelCapabilities>, catalogIdentity?: AdapterCatalogIdentity, credentialResolver?: AdapterCredentialResolver | undefined);
    getModelName(): string;
    getCapabilities(): Partial<ModelCapabilities>;
    getOutputTokenReserve(): number;
    cloneWithModel(requestedModel: string): ClaudeAdapter;
    private getClient;
    stream(messages: Message[], tools: ToolDefinition[], systemPrompt: string, options?: StreamOptions): AsyncIterable<StreamChunk>;
    private streamOnce;
}
