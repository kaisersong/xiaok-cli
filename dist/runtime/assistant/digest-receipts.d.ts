import { z } from 'zod';
import type { DatabaseSync } from 'node:sqlite';
import { type AssistantDigestEnvelope } from './notification-policy.js';
export declare const assistantDigestReceiptSchema: z.ZodObject<{
    deliveryId: z.ZodString;
    status: z.ZodEnum<{
        unknown: "unknown";
        failed: "failed";
        shown: "shown";
        suppressed: "suppressed";
    }>;
    suppressionReason: z.ZodOptional<z.ZodEnum<{
        stale_policy: "stale_policy";
        disabled: "disabled";
        quiet_hours: "quiet_hours";
        platform_unavailable: "platform_unavailable";
        budget_exhausted: "budget_exhausted";
    }>>;
}, z.core.$strict>;
export type AssistantDigestReceipt = z.infer<typeof assistantDigestReceiptSchema>;
export declare function migrateAssistantDigestReceipts(db: DatabaseSync): void;
export declare function getAssistantDigestReceipt(db: DatabaseSync, deliveryId: string): AssistantDigestReceipt | undefined;
export declare function claimAssistantDigest(db: DatabaseSync, input: AssistantDigestEnvelope): {
    claimed: boolean;
    receipt: AssistantDigestReceipt;
};
export declare function finishAssistantDigest(db: DatabaseSync, receipt: AssistantDigestReceipt): AssistantDigestReceipt;
