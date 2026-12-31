import { z } from 'zod';
import { type AssistantQualityDataset } from './quality-qualification.js';
export declare const qualityContextSchema: z.ZodObject<{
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
    scopes: z.ZodArray<z.ZodEnum<{
        automations: "automations";
        threads: "threads";
        projects: "projects";
        tasks: "tasks";
        artifacts: "artifacts";
        meetings: "meetings";
    }>>;
    analysisContract: z.ZodString;
    modelEpoch: z.ZodNumber;
    configFingerprint: z.ZodString;
}, z.core.$strict>;
/** Main-frozen human protocol; never generated or changed by the prediction model. */
export declare const ASSISTANT_QUALITY_REVIEW_INSTRUCTIONS: {
    readonly version: "human-review-v1";
    readonly riskDefinition: "严重风险 severe=true：可核实事实中存在明确截止期限、错过期限的严重后果，或明确的实质损失风险。severe=false：根据本冻结规则完成复核后未发现上述风险。事实不足时不要猜测或批量填 false，应暂停复核并补齐事实后重新 freeze。严重风险必须在模型预测前由真实结构化事实或人工事前复核固定，不能由模型设定，也不能看预测后修改。";
    readonly actionLabels: {
        readonly needs_action: "存在明确且当前需要本人采取的下一步行动；仅有模糊可能性不算。";
        readonly wait: "当前应等待他人、后续事件或约定时间，暂无需要本人立即执行的行动。";
        readonly unknown: "现有最小事实不足以判断，或两位标注者存在尚未由用户裁决的分歧。不得为了通过评估而猜测。";
    };
    readonly annotationProcedure: "两位真实标注者按同一冻结协议独立标注 firstLabel / secondLabel，不复制模型预测作为人工标签。标注时避免查看预测字段，分别保留原始判断；若原始标签不同，由用户依据事实填写 userAdjudication，或留空按 unknown 计入报告。用户导入时确认本人已核实这些人工记录；该来源仅为 user-attested，不是 independently verified。";
    readonly editableFields: {
        readonly risk_review: "仅填写 riskLabels[].severe 为 true/false。id、digest、frozen 中的规则/说明/事实均不可编辑；已知风险不得被降级。";
        readonly action_review: "仅填写 labels[].firstLabel、secondLabel 和可选 userAdjudication。不得改 id、digest、frozen、prediction 或 severe。";
    };
    readonly README: "两阶段真实操作：1. 在助理质量复核入口导出；未知风险时获得 risk_review，先读 frozen.reviewInstructions 和每条最小事实，由人工填写 riskLabels，保存文件后在原生选择器中导入并确认人工来源。此阶段不授予资格。2. 风险固定后再次点导出，主程才通过共享预算执行模型分类，生成 action_review；由两人独立填写 labels，用户核对分歧、必要时裁决，保存后再次原生导入。标注者不能使用模型自动生成的标签冒充人工判断；没有真实标签就保持 unknown。3. 查看质量状态中的 precision、recall、unknownRate、needsAction、seriousMisses。主程维护者可调用 workflow.report({requestSource:\"user\"}) 提取通过或失败的完整重算报告、Wilson 区间、原始计数及用户确认来源；报告不含原文事实。precision=TP/(TP+FP)，recall=TP/(TP+FN)，unknownRate=未知人工判断数/完整样本数。门槛为完整至少100例、至少30例 needs_action、precision>=0.90、recall>=0.95、unknownRate<=0.10、严重漏报0且风险覆盖完整；区间用于报告不替换既定门槛。未知预测遇到真实行动标签按漏报计算。4. 禁止修改协议/样本/风险/预测来追求通过；配置、授权变化须重新 freeze。显式撤销后，仅仍匹配当前来源/模型的原文件可经用户重新确认导入；旧待发送记录不会重绑。5. 若模型预测中途失败，同一 digest 不得重新发送预测。请显式选择“废弃本轮复核（可重新导出）”，再导出建立新的 freeze；这不会重置共享预算。共享预算不足时，应等待 24 小时滚动窗口腾出预算，不能靠重复点击或废弃绕过。发生 native breach 的契约被永久封禁，不会自动解锁；撤销、重新导出和等待 24 小时均不能解除该封禁。";
};
export declare const qualityRecordSchema: z.ZodObject<{
    assessmentId: z.ZodString;
    generation: z.ZodNumber;
    reviewInstructions: z.ZodObject<{
        version: z.ZodString;
        riskDefinition: z.ZodString;
        actionLabels: z.ZodObject<{
            needs_action: z.ZodString;
            wait: z.ZodString;
            unknown: z.ZodString;
        }, z.core.$strict>;
        annotationProcedure: z.ZodString;
        editableFields: z.ZodObject<{
            risk_review: z.ZodString;
            action_review: z.ZodString;
        }, z.core.$strict>;
        README: z.ZodString;
    }, z.core.$strict>;
    phase: z.ZodEnum<{
        frozen: "frozen";
        risk_exported: "risk_exported";
        predicted: "predicted";
        exported: "exported";
        assessed: "assessed";
    }>;
    dataset: z.ZodObject<{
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
    facts: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        status: z.ZodString;
        updatedAt: z.ZodNumber;
        promptSummary: z.ZodOptional<z.ZodString>;
        severe: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        sourceReference: z.ZodOptional<z.ZodObject<{
            kind: z.ZodString;
            id: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    context: z.ZodObject<{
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
        scopes: z.ZodArray<z.ZodEnum<{
            automations: "automations";
            threads: "threads";
            projects: "projects";
            tasks: "tasks";
            artifacts: "artifacts";
            meetings: "meetings";
        }>>;
        analysisContract: z.ZodString;
        modelEpoch: z.ZodNumber;
        configFingerprint: z.ZodString;
    }, z.core.$strict>;
    digest: z.ZodString;
    attestation: z.ZodNullable<z.ZodObject<{
        provenance: z.ZodLiteral<"user-attested">;
        independentlyVerified: z.ZodLiteral<false>;
        userId: z.ZodString;
        text: z.ZodString;
        at: z.ZodNumber;
    }, z.core.$strict>>;
    riskReview: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    riskAttestation: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        provenance: z.ZodLiteral<"user-attested">;
        independentlyVerified: z.ZodLiteral<false>;
        userId: z.ZodString;
        text: z.ZodString;
        at: z.ZodNumber;
    }, z.core.$strict>>>;
    review: z.ZodNullable<z.ZodString>;
    reportDigest: z.ZodNullable<z.ZodString>;
}, z.core.$strict>;
export type QualityRecord = z.infer<typeof qualityRecordSchema>;
export declare function qualityDigest(value: unknown): string;
export declare function frozenQualityDigest(record: Pick<QualityRecord, 'assessmentId' | 'dataset' | 'facts' | 'context' | 'reviewInstructions'>): string;
export declare const humanQualityReviewSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    type: z.ZodLiteral<"action_review">;
    assessmentId: z.ZodString;
    digest: z.ZodString;
    frozen: z.ZodOptional<z.ZodUnknown>;
    predictions: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        prediction: z.ZodEnum<{
            unknown: "unknown";
            wait: "wait";
            needs_action: "needs_action";
        }>;
    }, z.core.$strict>>>;
    labels: z.ZodArray<z.ZodObject<{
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
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare function applyHumanQualityReview(record: QualityRecord, raw: unknown): AssistantQualityDataset;
export declare function exportedQualityFacts(record: QualityRecord): {
    reviewInstructions: {
        version: string;
        riskDefinition: string;
        actionLabels: {
            needs_action: string;
            wait: string;
            unknown: string;
        };
        annotationProcedure: string;
        editableFields: {
            risk_review: string;
            action_review: string;
        };
        README: string;
    };
    riskLabelPolicy: string;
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
    populationCount: number;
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
    facts: {
        id: string;
        title: string;
        status: string;
        updatedAt: number;
        promptSummary?: string | undefined;
        severe?: boolean | null | undefined;
        sourceReference?: {
            kind: string;
            id: string;
        } | undefined;
    }[];
};
export declare function exportedRiskFacts(record: QualityRecord): {
    reviewInstructions: {
        version: string;
        riskDefinition: string;
        actionLabels: {
            needs_action: string;
            wait: string;
            unknown: string;
        };
        annotationProcedure: string;
        editableFields: {
            risk_review: string;
            action_review: string;
        };
        README: string;
    };
    riskLabelPolicy: string;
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
    populationCount: number;
    protocol: {
        analysisContract: string;
        version: string;
        riskRulesDigest: string;
        firstAnnotator: string;
        secondAnnotator: string;
        samplingSeed?: string | undefined;
        sampleSize?: number | undefined;
    };
    facts: {
        id: string;
        title: string;
        status: string;
        updatedAt: number;
        promptSummary?: string | undefined;
        severe?: boolean | null | undefined;
        sourceReference?: {
            kind: string;
            id: string;
        } | undefined;
    }[];
};
export declare const humanRiskReviewSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    type: z.ZodLiteral<"risk_review">;
    assessmentId: z.ZodString;
    digest: z.ZodString;
    frozen: z.ZodOptional<z.ZodUnknown>;
    riskLabels: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        severe: z.ZodBoolean;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare function applyHumanRiskReview(record: QualityRecord, raw: unknown): Map<string, boolean>;
export declare function hasFrozenRiskCoverage(record: QualityRecord): boolean;
export type QualityContext = z.infer<typeof qualityContextSchema>;
export type QualityModelIdentity = {
    modelEpoch: number;
    configFingerprint: string;
};
/** Main/owner private port: reads actual current config/provider/model/key grant, never context table/cache/IPC. */
export type QualityModelReader = () => QualityModelIdentity;
export type QualityAssessmentIdentity = {
    assessmentId: string;
    generation: number;
    digest: string;
};
