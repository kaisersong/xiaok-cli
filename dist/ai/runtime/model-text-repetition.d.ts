export declare const MODEL_TEXT_REPETITION_CODE = "MODEL_TEXT_REPETITION_DETECTED";
/** Matches diagnostic code prefix chains, never incidental mentions. */
export declare function isModelTextRepetitionMessage(text: string): boolean;
/** Prefer structured diagnostics throughout the cause chain before text fallback. */
export declare function isModelTextRepetitionError(error: unknown): boolean;
export declare const REPETITION_MIN_COPIES = 8;
export declare const REPETITION_MIN_SPAN_CHARS = 512;
export declare const STRUCTURAL_LINE_BACKSTOP_REPEATS = 50;
export declare const BLOCK_MIN_LINES = 2;
export declare const BLOCK_MAX_LINES = 20;
export declare const BLOCK_REPEATS = 10;
export declare const MAX_REPLY_CHARS = 65536;
export declare const TANDEM_WINDOW_CHARS = 4096;
export declare const TANDEM_STEP_CHARS = 32;
export declare const TANDEM_ANCHOR_CHARS = 16;
export declare const LINE_PREFIX_CHARS = 64;
export declare const LINE_HISTORY_LIMIT: number;
/** Per reply; bounded line history and exact comparisons, never provider diagnostics. */
export declare class ModelTextRepetitionGuard {
    private tail;
    private line;
    private linePrefix;
    private total;
    private fence;
    private lines;
    private repeats;
    private previous;
    private fail;
    private exempt;
    private completeLine;
    append(delta: string): void;
}
