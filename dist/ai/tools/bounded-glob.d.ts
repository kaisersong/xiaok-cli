import { type SearchScope } from './search-scope.mjs';
import type { SearchPathGuard } from '../../platform/sandbox/search-scope.js';
export interface GlobSearchInput {
    patterns: string | string[];
    cwd: string;
    type?: 'file' | 'directory' | 'all';
    dot?: boolean;
    ignore?: string[];
    skipInaccessible?: boolean;
    /** Host-only private context binding, never copied from model input. */
    searchScope?: SearchScope;
    /** Existing fixed Native leaf grep payload; ordinary grep uses .grep(). */
    grep?: {
        pattern: string;
        context: number;
        outputMode: string;
        directFile?: boolean;
    };
}
export interface GlobEntry {
    path: string;
    mtimeMs: number;
    text?: string;
}
export interface GrepSearchInput extends GlobSearchInput {
    grep: {
        pattern: string;
        context: number;
        outputMode: string;
    };
}
export interface GrepEntry {
    path: string;
    lineNo: number;
    text: string;
    count?: number;
}
/** Why a grep result was cut short; empty when it is complete. */
export type GrepTruncation = 'result_limit' | 'file_too_large' | 'read_budget';
export type SearchResult<T> = T[] & {
    truncated?: GrepTruncation[];
};
export declare function formatSearchPath(path: string): string;
export declare const GLOB_LIMITS: Readonly<{
    maxEntries: 50000;
    maxDirectories: 10000;
    maxResults: 5000;
    maxPathBytes: number;
}>;
export type GlobLimits = {
    -readonly [K in keyof typeof GLOB_LIMITS]: number;
};
/** Host-only options can reduce budgets; tool arguments cannot increase them. */
export declare function createBoundedGlobRunner(options?: {
    limits?: Partial<GlobLimits>;
    timeoutMs?: number;
    maxWorkers?: number;
    workerUrl?: URL;
}): {
    readonly activeCount: number;
    search: (input: GlobSearchInput, signal?: AbortSignal, guard?: SearchPathGuard) => Promise<SearchResult<GlobEntry>>;
    grep: (input: GrepSearchInput, signal?: AbortSignal, guard?: SearchPathGuard) => Promise<SearchResult<GrepEntry>>;
};
export declare const runBoundedGlob: (input: GlobSearchInput, signal?: AbortSignal, guard?: SearchPathGuard) => Promise<SearchResult<GlobEntry>>;
export declare const runBoundedGrep: (input: GrepSearchInput, signal?: AbortSignal, guard?: SearchPathGuard) => Promise<SearchResult<GrepEntry>>;
