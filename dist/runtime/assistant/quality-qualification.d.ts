import { z } from 'zod';
export declare const bindingSchema: z.ZodObject<{
    profileId: z.ZodLiteral<"default-personal-assistant">;
    sourceId: z.ZodString;
    accountScopeHash: z.ZodString;
    grantEpoch: z.ZodNumber;
    window: z.ZodObject<{
        from: z.ZodNumber;
        to: z.ZodNumber;
    }, z.core.$strict>;
}, z.core.$strict>;
export declare const dataSchema: z.ZodObject<{
    binding: z.ZodObject<{
        profileId: z.ZodLiteral<"default-personal-assistant">;
        sourceId: z.ZodString;
        accountScopeHash: z.ZodString;
        grantEpoch: z.ZodNumber;
        window: z.ZodObject<{
            from: z.ZodNumber;
            to: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>;
    population: z.ZodObject<{
        complete: z.ZodBoolean;
        ids: z.ZodArray<z.ZodString>;
    }, z.core.$strict>;
    protocol: z.ZodObject<{
        analysisContract: z.ZodString;
        version: z.ZodString;
        riskRulesDigest: z.ZodString;
        firstAnnotator: z.ZodString;
        secondAnnotator: z.ZodString;
        samplingSeed: z.ZodOptional<z.ZodString>;
        sampleSize: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>;
    cases: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        firstLabel: z.ZodEnum<{
            unknown: "unknown";
            wait: "wait";
            needs_action: "needs_action";
        }>;
        secondLabel: z.ZodEnum<{
            unknown: "unknown";
            wait: "wait";
            needs_action: "needs_action";
        }>;
        userAdjudication: z.ZodOptional<z.ZodEnum<{
            unknown: "unknown";
            wait: "wait";
            needs_action: "needs_action";
        }>>;
        prediction: z.ZodEnum<{
            unknown: "unknown";
            wait: "wait";
            needs_action: "needs_action";
        }>;
        severe: z.ZodBoolean;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type AssistantQualityDataset = z.infer<typeof dataSchema>;
export type AssistantQualityBinding = z.infer<typeof bindingSchema>;
/** Algorithm only. The main caller owns provenance of population and human labels. */
export declare function evaluateAssistantQuality(raw: unknown): {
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
/** Main-private issuer; not a renderer/model API, and never a claim of real data. */
export declare function issueAssistantQualityQualification(raw: unknown, isCurrent?: () => boolean): object;
export declare function readAssistantQualityQualification(token: unknown, currentBinding: AssistantQualityBinding): Readonly<{
    reportDigest: string;
    binding: AssistantQualityBinding;
    analysisContract: string;
}> | undefined;
/** Shared deterministic sampling; preserves the existing scoring population semantics. */
export declare function sampleAssistantQuality(input: Pick<AssistantQualityDataset, 'population' | 'protocol'>): string[];
