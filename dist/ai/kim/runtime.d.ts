import type { Config } from '../../types.js';
import { KimDecisionClient } from './client.js';
import { type ResolvedKimConfig } from './config.js';
import type { KimConfigPatch, KimWindow } from './contracts.js';
export interface KimLease {
    config: ResolvedKimConfig;
    generation: number;
}
export declare class KimDecisionRuntime {
    private readonly deps;
    private generation;
    private writing;
    readonly client: KimDecisionClient;
    constructor(deps: {
        load(): Promise<Config>;
        save(config: Config): Promise<void>;
        client?: KimDecisionClient;
    });
    begin(): Promise<KimLease>;
    view(): Promise<{
        enabled: boolean;
        baseUrl: string;
        attentionThreshold: number;
    }>;
    save(patch: KimConfigPatch, source?: 'user' | 'agent' | 'scheduler'): Promise<{
        enabled: boolean;
        baseUrl: string;
        attentionThreshold: number;
    }>;
    current(lease: KimLease): Promise<boolean>;
    currentSync(lease: KimLease): boolean;
    judge(windows: KimWindow[], signal: AbortSignal, lease?: KimLease): Promise<import("./contracts.js").KimScores[]>;
    health(signal?: AbortSignal): Promise<{
        readonly latencyMs: number;
        readonly engine?: string | undefined;
        readonly available: true;
        readonly model: "Songkai/K-IM-Deiction";
    } | {
        available: boolean;
        model: "Songkai/K-IM-Deiction";
        errorCode: string;
    }>;
}
export declare const defaultKimDecisionRuntime: KimDecisionRuntime;
