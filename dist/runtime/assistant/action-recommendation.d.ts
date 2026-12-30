export interface AssistantActionDetails {
    kind: 'prepare' | 'follow_up' | 'review';
    reason: string;
    nextStep: string;
    instruction: string;
}
export interface AssistantActionRecommendation {
    title: string;
    reasonCode: string;
    evidenceRefs: Array<{
        kind: string;
        id: string;
    }>;
    action: AssistantActionDetails;
}
/** Structure only. This is neither source freshness proof nor launch authority. */
export declare function parseAssistantActionRecommendation(raw: unknown): AssistantActionRecommendation;
