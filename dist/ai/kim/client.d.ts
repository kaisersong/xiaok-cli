import { type KimScores, type KimWindow } from './contracts.js';
/** Native direct HTTP to literal loopback: no proxy env, redirects or remote fallback. */
export declare class KimDecisionClient {
    private readonly options;
    private busy;
    constructor(options?: {
        timeoutMs?: number;
    });
    private call;
    health(origin: string, signal: AbortSignal): Promise<{
        readonly latencyMs: number;
        readonly engine?: string | undefined;
        readonly available: true;
        readonly model: "Songkai/K-IM-Deiction";
    }>;
    judge(windows: KimWindow[], origin: string, signal: AbortSignal): Promise<KimScores[]>;
}
