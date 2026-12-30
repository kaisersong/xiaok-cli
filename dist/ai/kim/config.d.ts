import type { Config } from '../../types.js';
import { type KimConfigPatch, type KimConfigView } from './contracts.js';
export declare function canonicalKimOrigin(value: string): string;
export type ResolvedKimConfig = KimConfigView & {
    revision: string;
};
export declare function resolveKimDecisionConfig(config: Pick<Config, 'kimDecision'>): ResolvedKimConfig;
export declare function applyKimDecisionPatch(config: Config, input: KimConfigPatch): void;
export declare const kimConfigView: ({ enabled, baseUrl, attentionThreshold }: ResolvedKimConfig) => KimConfigView;
