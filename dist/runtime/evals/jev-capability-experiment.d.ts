import type { Tool, ToolDefinition } from '../../types.js';
import type { ToolRegistry } from '../../ai/tools/index.js';
import type { DecisionChoiceResult } from './jev-decision-experiment.js';
/** Opt-in evaluation only: no production search replacement or model registration. */
export declare function capabilityQuestion(corpus: ToolDefinition[]): {
    criteria: {
        [k: string]: string;
    };
    instructions: string;
};
export declare function createCapabilityDiscoveryTool(registry: ToolRegistry, request: (query: string, corpus: ToolDefinition[]) => Promise<DecisionChoiceResult>, observe?: (event: {
    query: string;
    accepted: boolean;
    reason: string;
    original: string[];
    selected: string[];
}) => void, signal?: AbortSignal): Tool;
export declare function rankMetrics(ranked: string[], gold: readonly string[]): {
    hit1: number;
    hit3: number;
    mrr: number;
    ndcg3: number;
    allRequiredRecall: number;
};
