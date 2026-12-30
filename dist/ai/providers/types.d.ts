export type ProtocolId = 'anthropic' | 'openai_legacy' | 'openai_responses' | 'system_one';
export type ModelReasoningEffort = 'none' | 'minimal' | 'low' | 'medium' | 'high' | 'xhigh' | 'max';
export interface ModelRuntimeOptions {
    contextLimit?: number;
    reasoningEffort?: ModelReasoningEffort;
}
export interface ModelRuntimeConstraints {
    maxContextLimit?: number;
    reasoningEfforts?: ModelReasoningEffort[];
}
export type FirstPartyProviderId = 'openai' | 'anthropic' | 'kimi' | 'deepseek' | 'glm' | 'minimax' | 'gemini';
export type ProviderId = FirstPartyProviderId | string;
export interface ProviderConfig {
    type: 'first_party' | 'custom';
    protocol: ProtocolId;
    apiKey?: string;
    baseUrl?: string;
    headers?: Record<string, string>;
}
export interface ModelConfigEntry {
    provider: ProviderId;
    model: string;
    label: string;
    capabilities?: string[];
    /** Explicit generated output; input modalities or transport alone are insufficient. */
    outputModalities?: Array<'text' | 'image' | 'audio'>;
    purpose?: 'generation' | 'embedding' | 'decision';
    runtimeOptions?: ModelRuntimeOptions;
}
export interface ProviderModelVariant {
    /** Release year of the model currently served by this wire (stable aliases included). */
    releaseYear?: number;
    modelId: string;
    model: string;
    label: string;
    capabilities?: string[];
    /** Explicit generated output; input modalities or transport alone are insufficient. */
    outputModalities?: Array<'text' | 'image' | 'audio'>;
    purpose?: 'generation' | 'embedding' | 'decision';
    runtimeOptions?: ModelRuntimeOptions;
    runtimeConstraints?: ModelRuntimeConstraints;
    /** Endpoints that offer this variant in the built-in pickers. */
    catalogBaseUrls?: readonly string[];
}
export interface ProviderProfile {
    id: FirstPartyProviderId;
    label: string;
    protocol: ProtocolId;
    baseUrl?: string;
    envPrefixes: string[];
    defaultHeaders?: Record<string, string>;
    defaultModel: ProviderModelVariant;
    /** 该 provider 的已知模型变体。不在 config.models 中的也会显示在模型选择器里。 */
    availableModels?: ProviderModelVariant[];
}
