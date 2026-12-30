export interface RuntimeErrorShape {
    code: 'model_failed' | 'tool_failed' | 'permission_denied' | 'runtime_aborted' | 'kimi_k3_durable_resume_unsupported';
    message: string;
    retryable: boolean;
    /** Sub-type kept after normalization so consumers can tell repetition apart from other model failures. */
    detail?: 'model_text_repetition';
}
export declare function normalizeRuntimeError(error: unknown): RuntimeErrorShape;
