import type { Config } from '../../types.js';
export type { MemoryCompactionResult } from '../../types.js';
export interface MemoryCompactionModelChoice {
    id: string;
    label: string;
    eligible: boolean;
    reason: 'missing_model' | 'unsupported_protocol' | 'non_text_model' | 'unknown_capability' | null;
    source: 'provider_catalog' | 'config_declared' | null;
    contextLimit: number | null;
    quality: 'not_evaluated';
}
export interface MemorySettingsSnapshot {
    version: 1;
    embeddingModelId: string;
    compactionModelId: string | null;
    resolvedCompactionModelId: string | null;
    defaultCompactionModel: MemoryCompactionModelChoice;
    compactionModels: MemoryCompactionModelChoice[];
    warning: 'legacy_model_unresolved' | 'invalid_model' | null;
}
export type MemoryConfiguration = NonNullable<Config['memory']> & {
    legacyModelId?: string;
    legacyModelUnresolved?: boolean;
    settingsVersion?: 1;
    compaction?: NonNullable<NonNullable<Config['memory']>['compaction']> & {
        modelId?: string | null;
    };
};
/** Classification metadata only. This never authorizes a provider, Native IO or a tool. */
export declare function compactionModelQualification(config: Config, id: string): MemoryCompactionModelChoice;
export declare function isCompactionModel(config: Config, id: string): boolean;
/** Pure migration. A generated null is never evidence that a user selected cloud main. */
export declare function normalizeMemoryConfiguration(config: Config): MemoryConfiguration;
export declare function memorySettingsSnapshot(config: Config): MemorySettingsSnapshot;
