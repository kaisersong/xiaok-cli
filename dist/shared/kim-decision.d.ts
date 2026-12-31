import { z } from 'zod/v3';
export declare const KIM_MODEL = "Songkai/K-IM-Deiction";
export declare const KIM_CATEGORIES: readonly ["求助/提问", "任务/待办", "决策/结论", "信息分享", "讨论观点", "闲聊寒暄", "无关/其他"];
export declare const KIM_SENTIMENTS: readonly ["积极", "中性", "消极"];
export interface KimScores {
    scoreVersion?: 4;
    category: Record<typeof KIM_CATEGORIES[number], number> & {
        unknown?: number;
    };
    category_top: typeof KIM_CATEGORIES[number] | 'unknown';
    unknown_prob?: number;
    sentiment: Record<typeof KIM_SENTIMENTS[number], number>;
    sentiment_top: typeof KIM_SENTIMENTS[number];
    importance: {
        dist: number[];
        expected: number;
    };
    urgency: {
        dist: number[];
        expected: number;
    };
    intensity: {
        dist: number[];
        expected: number;
    };
    needs_attention: number;
    has_todo: number;
}
export declare const KIM_SCORES_SCHEMA: z.ZodType<KimScores>;
export interface KimJudgment {
    model: typeof KIM_MODEL;
    scores: KimScores;
    evaluatedAt: number;
}
export declare const KIM_JUDGMENT_SCHEMA: z.ZodType<KimJudgment>;
export declare const KIM_WINDOW_SCHEMA: z.ZodObject<{
    group: z.ZodString;
    target: z.ZodObject<{
        sender: z.ZodString;
        text: z.ZodString;
        sentAt: z.ZodOptional<z.ZodNumber>;
        id: z.ZodOptional<z.ZodString>;
    }, "strict", z.ZodTypeAny, {
        text: string;
        sender: string;
        id?: string | undefined;
        sentAt?: number | undefined;
    }, {
        text: string;
        sender: string;
        id?: string | undefined;
        sentAt?: number | undefined;
    }>;
    context: z.ZodOptional<z.ZodArray<z.ZodObject<{
        sender: z.ZodString;
        text: z.ZodString;
        sentAt: z.ZodOptional<z.ZodNumber>;
        id: z.ZodOptional<z.ZodString>;
    }, "strict", z.ZodTypeAny, {
        text: string;
        sender: string;
        id?: string | undefined;
        sentAt?: number | undefined;
    }, {
        text: string;
        sender: string;
        id?: string | undefined;
        sentAt?: number | undefined;
    }>, "many">>;
}, "strict", z.ZodTypeAny, {
    target: {
        text: string;
        sender: string;
        id?: string | undefined;
        sentAt?: number | undefined;
    };
    group: string;
    context?: {
        text: string;
        sender: string;
        id?: string | undefined;
        sentAt?: number | undefined;
    }[] | undefined;
}, {
    target: {
        text: string;
        sender: string;
        id?: string | undefined;
        sentAt?: number | undefined;
    };
    group: string;
    context?: {
        text: string;
        sender: string;
        id?: string | undefined;
        sentAt?: number | undefined;
    }[] | undefined;
}>;
export type KimWindow = z.infer<typeof KIM_WINDOW_SCHEMA>;
export declare const KIM_CONFIG_PATCH_SCHEMA: z.ZodObject<{
    enabled: z.ZodOptional<z.ZodBoolean>;
    baseUrl: z.ZodOptional<z.ZodString>;
    attentionThreshold: z.ZodOptional<z.ZodNumber>;
}, "strict", z.ZodTypeAny, {
    enabled?: boolean | undefined;
    baseUrl?: string | undefined;
    attentionThreshold?: number | undefined;
}, {
    enabled?: boolean | undefined;
    baseUrl?: string | undefined;
    attentionThreshold?: number | undefined;
}>;
export declare const KIM_CONFIG_VIEW_SCHEMA: z.ZodObject<{
    enabled: z.ZodBoolean;
    baseUrl: z.ZodString;
    attentionThreshold: z.ZodNumber;
}, "strict", z.ZodTypeAny, {
    enabled: boolean;
    baseUrl: string;
    attentionThreshold: number;
}, {
    enabled: boolean;
    baseUrl: string;
    attentionThreshold: number;
}>;
export declare const KIM_HEALTH_VIEW_SCHEMA: z.ZodObject<{
    available: z.ZodBoolean;
    model: z.ZodLiteral<"Songkai/K-IM-Deiction">;
    engine: z.ZodOptional<z.ZodString>;
    latencyMs: z.ZodOptional<z.ZodNumber>;
    errorCode: z.ZodOptional<z.ZodString>;
}, "strict", z.ZodTypeAny, {
    model: "Songkai/K-IM-Deiction";
    available: boolean;
    engine?: string | undefined;
    errorCode?: string | undefined;
    latencyMs?: number | undefined;
}, {
    model: "Songkai/K-IM-Deiction";
    available: boolean;
    engine?: string | undefined;
    errorCode?: string | undefined;
    latencyMs?: number | undefined;
}>;
export type KimConfigPatch = z.infer<typeof KIM_CONFIG_PATCH_SCHEMA>;
export type KimConfigView = z.infer<typeof KIM_CONFIG_VIEW_SCHEMA>;
export type KimHealthView = z.infer<typeof KIM_HEALTH_VIEW_SCHEMA>;
