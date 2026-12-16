import { findLegacyDeepSeekFlash } from './deepseek-models.js';
import type { ProviderModelVariant } from './types.js';

// Metadata only: never exposed in the built-in picker or used as new defaults.
const LEGACY_MODELS: Record<string, ProviderModelVariant[]> = {
  openai: [
    { releaseYear: 2025, modelId: 'openai-gpt-5', model: 'gpt-5', label: 'GPT-5', capabilities: ['tools'], runtimeOptions: { contextLimit: 400_000, reasoningEffort: 'medium' }, runtimeConstraints: { reasoningEfforts: ['minimal', 'low', 'medium', 'high'] } },
    { releaseYear: 2024, modelId: 'openai-gpt-4o', model: 'gpt-4o', label: 'GPT-4o', capabilities: ['tools'], runtimeOptions: { contextLimit: 128_000 } },
    { releaseYear: 2025, modelId: 'openai-gpt-4.1', model: 'gpt-4.1', label: 'GPT-4.1', capabilities: ['tools'], runtimeOptions: { contextLimit: 1_047_576 } },
    { releaseYear: 2025, modelId: 'openai-o4-mini', model: 'o4-mini', label: 'o4-mini', capabilities: ['tools', 'thinking'], runtimeOptions: { contextLimit: 200_000 } },
    { releaseYear: 2025, modelId: 'openai-o3', model: 'o3', label: 'o3', capabilities: ['tools', 'thinking'], runtimeOptions: { contextLimit: 200_000 } },
  ],
  anthropic: [
    { releaseYear: 2025, modelId: 'anthropic-claude-haiku-4-5', model: 'claude-haiku-4-5', label: 'Claude Haiku 4.5', capabilities: ['tools'] },
  ],
  glm: [
    { releaseYear: 2025, modelId: 'glm-4.7', model: 'GLM-4.7', label: 'GLM 4.7', capabilities: ['tools'], runtimeOptions: { contextLimit: 200_000 } },
    { releaseYear: 2025, modelId: 'glm-4.5', model: 'glm-4.5', label: 'GLM 4.5', capabilities: ['tools'], runtimeOptions: { contextLimit: 128_000 } },
  ],
  gemini: [
    { releaseYear: 2025, modelId: 'gemini-2.5-pro', model: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', capabilities: ['tools', 'thinking', 'image_in'], runtimeOptions: { contextLimit: 1_048_576 } },
    { releaseYear: 2025, modelId: 'gemini-2.5-flash', model: 'gemini-2.5-flash-preview-05-20', label: 'Gemini 2.5 Flash', capabilities: ['tools', 'thinking', 'image_in'], runtimeOptions: { contextLimit: 1_048_576 } },
  ],
};

export function findLegacyProviderModel(providerId: string, wireModel: string): ProviderModelVariant | undefined {
  if (providerId === 'deepseek') return findLegacyDeepSeekFlash(wireModel);
  return LEGACY_MODELS[providerId]?.find(model => model.model === wireModel);
}
