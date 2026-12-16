import type { ModelConfigEntry, ProviderConfig, ProviderModelVariant } from './types.js';

export const DEEPSEEK_BASE_URL = 'https://api.deepseek.com/v1';
const FLASH = 'deepseek-flash';
const FLASH_LABEL = 'DeepSeek V4.1 Flash (1214)';
const FLASH_CAPABILITIES = ['tools', 'thinking', 'image_in'];
const retiredFlash = new Map([
  ['deepseek-v4-flash', 'DeepSeek V4 Flash'],
  ['deepseek-v4-flash-vision-exp', 'DeepSeek V4 Flash Vision Exp'],
  ['deepseek-v4.1-flash-expires-on-0910', 'DeepSeek V4.1 Flash Preview (0910)'],
]);

// https://api-docs.deepseek.com/news/news261214/ — the checkpoint changed in place.
export function createDeepSeekFlashVariant(modelId: 'deepseek-default' | 'deepseek-flash'): ProviderModelVariant {
  return {
    releaseYear: 2026, modelId, model: FLASH, label: FLASH_LABEL,
    outputModalities: ['text'], purpose: 'generation',
    capabilities: [...FLASH_CAPABILITIES],
    runtimeOptions: { contextLimit: 1_000_000 },
  };
}

// Endpoint-independent lookups must preserve the original ID and capabilities for proxies.
export function findLegacyDeepSeekFlash(model: string): ProviderModelVariant | undefined {
  const label = retiredFlash.get(model);
  if (!label) return undefined;
  const variant = createDeepSeekFlashVariant(FLASH);
  return {
    ...variant, modelId: model, model,
    ...(model === 'deepseek-v4-flash-vision-exp' ? {} : { label, capabilities: ['tools', 'thinking'] }),
  };
}

type Transport = Pick<ProviderConfig, 'type' | 'protocol' | 'baseUrl'>;

function isOfficial(provider?: Transport): boolean {
  if (provider?.type !== 'first_party') return false;
  const endpoint = (provider.baseUrl ?? DEEPSEEK_BASE_URL).replace(/\/+$/, '');
  if (provider.protocol === 'anthropic') return endpoint === 'https://api.deepseek.com/anthropic';
  return (provider.protocol === 'openai_legacy' || provider.protocol === 'openai_responses')
    && (endpoint === DEEPSEEK_BASE_URL || endpoint === 'https://api.deepseek.com');
}

export function resolveClonedModel(
  model: string,
  identity: { providerId: string; providerType: ProviderConfig['type'] } | undefined,
  protocol: ProviderConfig['protocol'],
  baseUrl?: string,
): string {
  if (identity?.providerId !== 'deepseek' || !retiredFlash.has(model)) return model;
  return isOfficial({ type: identity.providerType, protocol, baseUrl }) ? FLASH : model;
}

/** Keep the saved model ID, user labels and runtime limits. Never rewrite the stored entry. */
export function resolveEffectiveModelEntry(entry: ModelConfigEntry, provider?: Transport): ModelConfigEntry {
  if (entry.provider !== 'deepseek' || !isOfficial(provider)) return entry;
  const oldLabel = retiredFlash.get(entry.model);
  if (!oldLabel && entry.model !== FLASH) return entry;
  const label = !entry.label || entry.label === entry.model || entry.label === oldLabel
    || entry.label === 'DeepSeek V4.1 Flash (1017)' || entry.label === 'DeepSeek V4.1 Flash'
    ? FLASH_LABEL : entry.label;
  if (!oldLabel) return label === entry.label ? entry : { ...entry, label };
  const capabilities = new Set([...(entry.capabilities ?? []), ...FLASH_CAPABILITIES]);
  return { ...entry, model: FLASH, label, capabilities: [...capabilities] };
}

/** Chat menus collapse identical built-in rows only. Settings still manages each saved ID. */
export function collapseFlashChoices<T extends { id: string; provider: string; model: string; label: string }>(
  options: T[], provider: Transport | undefined, selectedId: string,
): T[] {
  if (!isOfficial(provider)) return options;
  const matches = (item: T) => item.provider === 'deepseek' && item.model === FLASH && item.label === FLASH_LABEL;
  const preferred = options.find(item => item.id === selectedId && matches(item)) ?? options.find(matches);
  return options.filter(item => item === preferred || !matches(item));
}
