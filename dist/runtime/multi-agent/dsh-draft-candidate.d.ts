import { type DshARecord } from './dsh-admission-data.js';
export interface DshDraftCandidate extends Readonly<DshARecord> {
    readonly content: Readonly<{
        kind: 'dsh_model_text_v1';
        text: string;
        contentHash: string;
    }>;
    readonly payloadHash: string;
    readonly attemptPayloadHash: string;
}
/** Pure wire bytes only. The original Source must separately authenticate the
 * accepted slot, exact model output and original finalized ledger receipt. */
export declare function buildDshDraftCandidate(raw: unknown): DshDraftCandidate;
