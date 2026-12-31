import type { ModelConfigEntry, ProviderConfig, ProviderModelVariant } from './types.js';
export declare const DEEPSEEK_BASE_URL = "https://api.deepseek.com/v1";
export declare function createDeepSeekFlashVariant(modelId: 'deepseek-default' | 'deepseek-flash'): ProviderModelVariant;
export declare function findLegacyDeepSeekFlash(model: string): ProviderModelVariant | undefined;
type Transport = Pick<ProviderConfig, 'type' | 'protocol' | 'baseUrl'>;
export declare function resolveClonedModel(model: string, identity: {
    providerId: string;
    providerType: ProviderConfig['type'];
} | undefined, protocol: ProviderConfig['protocol'], baseUrl?: string): string;
/** Keep the saved model ID, user labels and runtime limits. Never rewrite the stored entry. */
export declare function resolveEffectiveModelEntry(entry: ModelConfigEntry, provider?: Transport): ModelConfigEntry;
/** Chat menus collapse identical built-in rows only. Settings still manages each saved ID. */
export declare function collapseFlashChoices<T extends {
    id: string;
    provider: string;
    model: string;
    label: string;
}>(options: T[], provider: Transport | undefined, selectedId: string): T[];
export {};
