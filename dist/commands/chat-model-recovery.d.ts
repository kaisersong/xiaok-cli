import type { ModelRecoveryNotice } from '../ai/runtime/model-stream-recovery.js';
/** Only fixed-vocabulary diagnostics are rendered; stdout policy stays with the caller. */
export declare function formatModelRecoveryNotice(notice: ModelRecoveryNotice): string;
