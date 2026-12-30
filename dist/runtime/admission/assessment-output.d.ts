export interface DshUntrustedModelSuggestion {
    readonly kind: 'untrusted_model_suggestion';
    readonly schemaVersion: 1;
    readonly suggestedIntent: 'draft_request' | 'followup' | 'chat' | 'ambiguous';
    readonly evidenceRefs: readonly string[];
    readonly uncertainty: string | null;
}
/** Bounded syntax only; parsed JSON never carries provenance. */
export declare function parseDshModelJson(raw: unknown, maximumBytes?: number): unknown;
/** Plain data only. No authority/provenance or assessment selection is issued.
 * The caller must authenticate the actual response and exact evidence audience. */
export declare function parseDshAssessmentOutput(raw: unknown, candidateEvidenceRefs: unknown): DshUntrustedModelSuggestion;
export declare const DSH_ASSESSMENT_PROMPT_VERSION = "github_issue_draft_assessment_v1";
/** Unverified prompt data. Recipient/context fields still need original domain
 * authentication before any model request; this function grants no body read. */
export declare function buildDshAssessmentPrompt(raw: unknown): Readonly<{
    kind: 'unverified_assessment_prompt';
    promptVersion: typeof DSH_ASSESSMENT_PROMPT_VERSION;
    systemText: string;
    userText: string;
    evidenceRefs: readonly string[];
}>;
