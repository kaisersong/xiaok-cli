export declare function experimentModePolicy(mode: string): {
    sourceOwned: boolean;
    contractMode: boolean;
    useJev: boolean;
};
/** Wall time ends after real child exit and pipe drainage, including module startup. */
export declare function runProcessToExit(options: {
    executable: string;
    args: string[];
    cwd: string;
    deadlineMs: number;
}): Promise<{
    wallMs: number;
    exitCode: number | null;
    timedOut: boolean;
    stdout: string;
    stderr: string;
}>;
export declare function validateMatchedRuns(records: Array<{
    arm: string;
    exitCode: number | null;
    run: any;
}>): {
    comparable: boolean;
    mismatchKeys: string[];
    allQualityPass: boolean;
    treatmentDelivered: boolean;
};
export interface ExperimentStage {
    name: 'prepare' | 'generate' | 'finalize';
    startedMs: number;
    elapsedMs: number;
    status: 'completed' | 'failed' | 'aborted';
}
/** Timer around the actual workflow, never a sum of estimated/model durations. */
export declare function runTimedExperiment<P, G, R>(options: {
    prepare: () => Promise<P>;
    generate: (prepared: P) => Promise<G>;
    finalize: (generated: G) => Promise<R>;
    signal?: AbortSignal;
    now?: () => number;
}): Promise<{
    status: 'completed' | 'failed' | 'aborted';
    wallMs: number;
    stages: ExperimentStage[];
    value?: R;
    failureStage?: ExperimentStage['name'];
}>;
interface ChoiceAdvice {
    choice: string;
    confidence: number;
    probabilities: Record<string, number>;
}
/** No-tools planners need the bounded advice itself, not a local file path. */
export declare function formatInlineLayoutAdvice(advice: Record<string, ChoiceAdvice>): string;
interface LayoutAdviceResult {
    status: 'ok' | 'unavailable';
    reason?: string;
    model?: string;
    advice: Record<string, ChoiceAdvice>;
    usage: {
        input_tokens: number;
        output_tokens: number;
    } | null;
}
/** Experimental advice producer; not the production skill-judgment service. */
export declare function requestLayoutAdvice(options: {
    sections: Array<{
        id: string;
        text: string;
    }>;
    apiKey: string;
    model: string;
    baseUrl?: string;
    signal?: AbortSignal;
    fetchImpl?: typeof fetch;
}): Promise<LayoutAdviceResult>;
export {};
