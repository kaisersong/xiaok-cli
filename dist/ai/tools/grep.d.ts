import { type SearchScope } from './search-scope.mjs';
import { type GrepTruncation } from './bounded-glob.js';
import { type SearchPathGuard } from '../../platform/sandbox/search-scope.js';
import type { Tool } from '../../types.js';
export declare function runFallbackGrepSearch(input: {
    pattern: string;
    path?: string;
    glob?: string;
    context?: number;
    output_mode?: string;
    type?: string;
    signal?: AbortSignal;
    guard?: SearchPathGuard;
    searchScope?: SearchScope;
}): Promise<string[] & {
    truncated?: GrepTruncation[];
}>;
/** Visible note so a cut-short search is never mistaken for a complete one. */
export declare function grepTruncationNotice(truncated: readonly GrepTruncation[] | undefined): string;
export declare const grepTool: Tool;
