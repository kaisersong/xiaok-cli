import { z } from 'zod';
export declare const assistantRevisionSchema: z.ZodObject<{
    workItemIdentity: z.ZodString;
    notifiableRevision: z.ZodString;
}, z.core.$strict>;
export declare const assistantDigestEnvelopeSchema: z.ZodObject<{
    profileId: z.ZodLiteral<"default-personal-assistant">;
    deliveryId: z.ZodString;
    policyRevision: z.ZodNumber;
    revisions: z.ZodArray<z.ZodObject<{
        workItemIdentity: z.ZodString;
        notifiableRevision: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type AssistantDigestEnvelope = z.infer<typeof assistantDigestEnvelopeSchema>;
export declare const assistantPeriodicPolicySchema: z.ZodObject<{
    profileId: z.ZodLiteral<"default-personal-assistant">;
    revision: z.ZodNumber;
    enabled: z.ZodBoolean;
    notificationsEnabled: z.ZodBoolean;
    intervalMinutes: z.ZodNumber;
    timeZone: z.ZodString;
    quietHours: z.ZodObject<{
        start: z.ZodString;
        end: z.ZodString;
    }, z.core.$strict>;
    qualityDigest: z.ZodNullable<z.ZodString>;
    analysisContract: z.ZodNullable<z.ZodString>;
}, z.core.$strict>;
export declare const assistantPeriodicConfigurationSchema: z.ZodObject<{
    enabled: z.ZodBoolean;
    notificationsEnabled: z.ZodBoolean;
    intervalMinutes: z.ZodNumber;
    quietHours: z.ZodOptional<z.ZodObject<{
        start: z.ZodString;
        end: z.ZodString;
    }, z.core.$strict>>;
    expectedRevision: z.ZodNumber;
    requestSource: z.ZodLiteral<"user">;
}, z.core.$strict>;
export type AssistantPeriodicPolicy = z.infer<typeof assistantPeriodicPolicySchema>;
export type AssistantNotificationSuppression = 'quiet_hours' | 'platform_unavailable' | 'disabled' | 'budget_exhausted' | 'stale_policy';
export interface AssistantDigestFacts {
    policy: AssistantPeriodicPolicy;
    envelope: AssistantDigestEnvelope;
    profileActive: boolean;
    sourceCurrent: boolean;
    qualificationCurrent: boolean;
    budgetAdmitted: boolean;
}
/** Facts are re-read by the fixed owner; no client can supply canNotify. */
export declare function assistantNotificationSuppression(input: {
    facts: AssistantDigestFacts;
    envelope: AssistantDigestEnvelope;
    now: number;
    platformAvailable: boolean;
}): AssistantNotificationSuppression | undefined;
