import { z } from 'zod/v3';
/** Attach the current storage format only to an extended response that passes calibration. */
export declare const KIM_WIRE_SCORES_SCHEMA: z.ZodUnion<[z.ZodEffects<z.ZodType<import("../../shared/kim-decision.js").KimScores, z.ZodTypeDef, import("../../shared/kim-decision.js").KimScores>, import("../../shared/kim-decision.js").KimScores, unknown>, z.ZodPipeline<z.ZodEffects<z.ZodEffects<z.ZodObject<{
    category: z.ZodObject<{
        unknown: z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        unknown: number;
    }, {
        unknown: number;
    }>;
    category_top: z.ZodEnum<["求助/提问", "任务/待办", "决策/结论", "信息分享", "讨论观点", "闲聊寒暄", "无关/其他"]>;
    category_top_all: z.ZodEnum<["求助/提问", "任务/待办", "决策/结论", "信息分享", "讨论观点", "闲聊寒暄", "无关/其他", "unknown"]>;
    unknown_prob: z.ZodNumber;
    sentiment: z.ZodObject<{
        [k: string]: z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        [x: string]: number;
    }, {
        [x: string]: number;
    }>;
    sentiment_top: z.ZodEnum<["积极", "中性", "消极"]>;
    importance: z.ZodNumber;
    importance_dist: z.ZodObject<{
        '1': z.ZodNumber;
        '2': z.ZodNumber;
        '3': z.ZodNumber;
        '4': z.ZodNumber;
        '5': z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    }, {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    }>;
    urgency: z.ZodNumber;
    urgency_dist: z.ZodObject<{
        '1': z.ZodNumber;
        '2': z.ZodNumber;
        '3': z.ZodNumber;
        '4': z.ZodNumber;
        '5': z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    }, {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    }>;
    sentiment_intensity: z.ZodNumber;
    sentiment_intensity_dist: z.ZodObject<{
        '1': z.ZodNumber;
        '2': z.ZodNumber;
        '3': z.ZodNumber;
        '4': z.ZodNumber;
        '5': z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    }, {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    }>;
    needs_attention: z.ZodNumber;
    has_todo: z.ZodNumber;
    sig_used: z.ZodObject<{
        t_at_user: z.ZodBoolean;
        t_reply_user: z.ZodBoolean;
        t_from_user: z.ZodBoolean;
        ctx_user_spoke: z.ZodBoolean;
        ctx_at_user_any: z.ZodBoolean;
        sender_freq_bucket: z.ZodNumber;
        group_user_share_bucket: z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        t_at_user: boolean;
        t_reply_user: boolean;
        t_from_user: boolean;
        ctx_user_spoke: boolean;
        ctx_at_user_any: boolean;
        sender_freq_bucket: number;
        group_user_share_bucket: number;
    }, {
        t_at_user: boolean;
        t_reply_user: boolean;
        t_from_user: boolean;
        ctx_user_spoke: boolean;
        ctx_at_user_any: boolean;
        sender_freq_bucket: number;
        group_user_share_bucket: number;
    }>;
}, "strict", z.ZodTypeAny, {
    sentiment: {
        [x: string]: number;
    };
    category: {
        unknown: number;
    };
    category_top: "求助/提问" | "任务/待办" | "决策/结论" | "信息分享" | "讨论观点" | "闲聊寒暄" | "无关/其他";
    unknown_prob: number;
    sentiment_top: "积极" | "中性" | "消极";
    importance: number;
    urgency: number;
    needs_attention: number;
    has_todo: number;
    category_top_all: "unknown" | "求助/提问" | "任务/待办" | "决策/结论" | "信息分享" | "讨论观点" | "闲聊寒暄" | "无关/其他";
    importance_dist: {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    };
    urgency_dist: {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    };
    sentiment_intensity: number;
    sentiment_intensity_dist: {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    };
    sig_used: {
        t_at_user: boolean;
        t_reply_user: boolean;
        t_from_user: boolean;
        ctx_user_spoke: boolean;
        ctx_at_user_any: boolean;
        sender_freq_bucket: number;
        group_user_share_bucket: number;
    };
}, {
    sentiment: {
        [x: string]: number;
    };
    category: {
        unknown: number;
    };
    category_top: "求助/提问" | "任务/待办" | "决策/结论" | "信息分享" | "讨论观点" | "闲聊寒暄" | "无关/其他";
    unknown_prob: number;
    sentiment_top: "积极" | "中性" | "消极";
    importance: number;
    urgency: number;
    needs_attention: number;
    has_todo: number;
    category_top_all: "unknown" | "求助/提问" | "任务/待办" | "决策/结论" | "信息分享" | "讨论观点" | "闲聊寒暄" | "无关/其他";
    importance_dist: {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    };
    urgency_dist: {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    };
    sentiment_intensity: number;
    sentiment_intensity_dist: {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    };
    sig_used: {
        t_at_user: boolean;
        t_reply_user: boolean;
        t_from_user: boolean;
        ctx_user_spoke: boolean;
        ctx_at_user_any: boolean;
        sender_freq_bucket: number;
        group_user_share_bucket: number;
    };
}>, {
    sentiment: {
        [x: string]: number;
    };
    category: {
        unknown: number;
    };
    category_top: "求助/提问" | "任务/待办" | "决策/结论" | "信息分享" | "讨论观点" | "闲聊寒暄" | "无关/其他";
    unknown_prob: number;
    sentiment_top: "积极" | "中性" | "消极";
    importance: number;
    urgency: number;
    needs_attention: number;
    has_todo: number;
    category_top_all: "unknown" | "求助/提问" | "任务/待办" | "决策/结论" | "信息分享" | "讨论观点" | "闲聊寒暄" | "无关/其他";
    importance_dist: {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    };
    urgency_dist: {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    };
    sentiment_intensity: number;
    sentiment_intensity_dist: {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    };
    sig_used: {
        t_at_user: boolean;
        t_reply_user: boolean;
        t_from_user: boolean;
        ctx_user_spoke: boolean;
        ctx_at_user_any: boolean;
        sender_freq_bucket: number;
        group_user_share_bucket: number;
    };
}, {
    sentiment: {
        [x: string]: number;
    };
    category: {
        unknown: number;
    };
    category_top: "求助/提问" | "任务/待办" | "决策/结论" | "信息分享" | "讨论观点" | "闲聊寒暄" | "无关/其他";
    unknown_prob: number;
    sentiment_top: "积极" | "中性" | "消极";
    importance: number;
    urgency: number;
    needs_attention: number;
    has_todo: number;
    category_top_all: "unknown" | "求助/提问" | "任务/待办" | "决策/结论" | "信息分享" | "讨论观点" | "闲聊寒暄" | "无关/其他";
    importance_dist: {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    };
    urgency_dist: {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    };
    sentiment_intensity: number;
    sentiment_intensity_dist: {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    };
    sig_used: {
        t_at_user: boolean;
        t_reply_user: boolean;
        t_from_user: boolean;
        ctx_user_spoke: boolean;
        ctx_at_user_any: boolean;
        sender_freq_bucket: number;
        group_user_share_bucket: number;
    };
}>, {
    scoreVersion: number;
    category: {
        unknown: number;
    };
    category_top: "unknown" | "求助/提问" | "任务/待办" | "决策/结论" | "信息分享" | "讨论观点" | "闲聊寒暄" | "无关/其他";
    unknown_prob: number;
    sentiment: {
        [x: string]: number;
    };
    sentiment_top: "积极" | "中性" | "消极";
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
}, {
    sentiment: {
        [x: string]: number;
    };
    category: {
        unknown: number;
    };
    category_top: "求助/提问" | "任务/待办" | "决策/结论" | "信息分享" | "讨论观点" | "闲聊寒暄" | "无关/其他";
    unknown_prob: number;
    sentiment_top: "积极" | "中性" | "消极";
    importance: number;
    urgency: number;
    needs_attention: number;
    has_todo: number;
    category_top_all: "unknown" | "求助/提问" | "任务/待办" | "决策/结论" | "信息分享" | "讨论观点" | "闲聊寒暄" | "无关/其他";
    importance_dist: {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    };
    urgency_dist: {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    };
    sentiment_intensity: number;
    sentiment_intensity_dist: {
        '1': number;
        '2': number;
        '3': number;
        '4': number;
        '5': number;
    };
    sig_used: {
        t_at_user: boolean;
        t_reply_user: boolean;
        t_from_user: boolean;
        ctx_user_spoke: boolean;
        ctx_at_user_any: boolean;
        sender_freq_bucket: number;
        group_user_share_bucket: number;
    };
}>, z.ZodType<import("../../shared/kim-decision.js").KimScores, z.ZodTypeDef, import("../../shared/kim-decision.js").KimScores>>]>;
