import { type QualityRecord, type QualityAssessmentIdentity, type QualityModelReader } from './quality-authorization.js';
/** Pure business observation shared by Main's original lease reader and the
 * fixed read-only notification reader. It cannot issue qualification tokens. */
export declare function assessCurrentAssistantQuality(input: {
    context: QualityRecord['context'];
    generation: number;
    record: QualityRecord | undefined;
    model: ReturnType<QualityModelReader>;
    finalModel: ReturnType<QualityModelReader>;
    expected?: QualityAssessmentIdentity;
}): {
    assessmentId: string;
    generation: number;
    digest: string;
    reportDigest: string;
    currentBinding: {
        profileId: "default-personal-assistant";
        sourceId: string;
        accountScopeHash: string;
        grantEpoch: number;
        window: {
            from: number;
            to: number;
        };
    };
    input: {
        binding: {
            profileId: "default-personal-assistant";
            sourceId: string;
            accountScopeHash: string;
            grantEpoch: number;
            window: {
                from: number;
                to: number;
            };
        };
        population: {
            complete: boolean;
            ids: string[];
        };
        protocol: {
            analysisContract: string;
            version: string;
            riskRulesDigest: string;
            firstAnnotator: string;
            secondAnnotator: string;
            samplingSeed?: string | undefined;
            sampleSize?: number | undefined;
        };
        cases: {
            id: string;
            firstLabel: "unknown" | "wait" | "needs_action";
            secondLabel: "unknown" | "wait" | "needs_action";
            prediction: "unknown" | "wait" | "needs_action";
            severe: boolean;
            userAdjudication?: "unknown" | "wait" | "needs_action" | undefined;
        }[];
    };
    report: {
        passed: boolean;
        total: number;
        populationCount: number;
        sampleSize: number;
        populationValid: boolean;
        needsAction: number;
        wait: number;
        tp: number;
        fp: number;
        fn: number;
        seriousMisses: number;
        unknownLabels: number;
        unknownPredictions: number;
        precision: {
            numerator: number;
            denominator: number;
            value: number;
            lower: number;
            upper: number;
        };
        recall: {
            numerator: number;
            denominator: number;
            value: number;
            lower: number;
            upper: number;
        };
        unknown: {
            numerator: number;
            denominator: number;
            value: number;
            lower: number;
            upper: number;
        };
    };
} | undefined;
