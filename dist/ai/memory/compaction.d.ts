import Database from '../../utils/builtin-sqlite.js';
export interface L1CompactionResult {
    extracted: number;
}
export interface L2CompactionResult {
    scenarios: number;
}
export interface L3CompactionResult {
    traits: number;
}
export interface CompactionOptions {
    force?: boolean;
    assertOpen?: () => void;
    signal?: AbortSignal;
}
export interface CompactL0Options extends CompactionOptions {
    sessionId?: string;
    minMessages?: number;
    maxPromptTokens?: number;
}
type LLMFn = (prompt: string, signal?: AbortSignal) => Promise<string>;
export declare function compactL0toL1(db: Database.Database, llm: LLMFn, options?: CompactL0Options): Promise<L1CompactionResult>;
export declare function compactL1toL2(db: Database.Database, llm: LLMFn, options?: CompactionOptions): Promise<L2CompactionResult>;
export declare function compactL2toL3(db: Database.Database, llm: LLMFn, options?: CompactionOptions): Promise<L3CompactionResult>;
export {};
