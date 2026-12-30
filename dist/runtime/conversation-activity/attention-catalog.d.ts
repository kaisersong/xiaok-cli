import { z } from 'zod/v3';
export declare const ATTENTION_REASONS: readonly ["authorization_required", "input_conflict", "budget_exhausted", "delivery_unknown", "draft_ready", "source_unavailable", "revocation_pending", "stop_unconfirmed", "mode_change_pending", "input_invalidation_pending", "work_deadline_exceeded", "egress_policy_changed", "observation_window_closed", "review_required", "artifact_stale", "budget_reconciliation_pending", "authority_suspect", "owner_create_pending"];
export type AttentionReason = typeof ATTENTION_REASONS[number];
export type AttentionSeverity = 'info' | 'warning' | 'blocking';
export declare const ATTENTION_SEVERITY: Readonly<Record<"delivery_unknown" | "revocation_pending" | "source_unavailable" | "draft_ready" | "budget_exhausted" | "authorization_required" | "input_conflict" | "stop_unconfirmed" | "mode_change_pending" | "input_invalidation_pending" | "work_deadline_exceeded" | "egress_policy_changed" | "observation_window_closed" | "review_required" | "artifact_stale" | "budget_reconciliation_pending" | "authority_suspect" | "owner_create_pending", AttentionSeverity>>;
export declare const ATTENTION_CODE_CATALOG: Readonly<{
    [k: string]: "delivery_unknown" | "revocation_pending" | "source_unavailable" | "draft_ready" | "budget_exhausted" | "authorization_required" | "input_conflict" | "stop_unconfirmed" | "mode_change_pending" | "input_invalidation_pending" | "work_deadline_exceeded" | "egress_policy_changed" | "observation_window_closed" | "review_required" | "artifact_stale" | "budget_reconciliation_pending" | "authority_suspect" | "owner_create_pending";
}>;
export declare const ATTENTION_CATALOG_DIGEST: string;
export declare const attentionFactSchema: z.ZodEffects<z.ZodObject<{
    profile: z.ZodEnum<["dsh", "ordinary", "activity"]>;
    schemaVersion: z.ZodNumber;
    factId: z.ZodString;
    revision: z.ZodNumber;
    reasonCode: z.ZodString;
    evidenceRefs: z.ZodArray<z.ZodString, "many">;
    controlKind: z.ZodOptional<z.ZodEnum<["revoke", "actor_provenance", "policy_change", "mandate_revision", "stop", "mode_change", "input_invalidation", "egress_policy_change"]>>;
    axis: z.ZodOptional<z.ZodEnum<["authorization", "mode", "egress"]>>;
    narrowing: z.ZodOptional<z.ZodBoolean>;
}, "strict", z.ZodTypeAny, {
    schemaVersion: number;
    revision: number;
    profile: "ordinary" | "activity" | "dsh";
    reasonCode: string;
    evidenceRefs: string[];
    factId: string;
    axis?: "mode" | "egress" | "authorization" | undefined;
    narrowing?: boolean | undefined;
    controlKind?: "stop" | "mandate_revision" | "revoke" | "actor_provenance" | "policy_change" | "mode_change" | "input_invalidation" | "egress_policy_change" | undefined;
}, {
    schemaVersion: number;
    revision: number;
    profile: "ordinary" | "activity" | "dsh";
    reasonCode: string;
    evidenceRefs: string[];
    factId: string;
    axis?: "mode" | "egress" | "authorization" | undefined;
    narrowing?: boolean | undefined;
    controlKind?: "stop" | "mandate_revision" | "revoke" | "actor_provenance" | "policy_change" | "mode_change" | "input_invalidation" | "egress_policy_change" | undefined;
}>, {
    schemaVersion: number;
    revision: number;
    profile: "ordinary" | "activity" | "dsh";
    reasonCode: string;
    evidenceRefs: string[];
    factId: string;
    axis?: "mode" | "egress" | "authorization" | undefined;
    narrowing?: boolean | undefined;
    controlKind?: "stop" | "mandate_revision" | "revoke" | "actor_provenance" | "policy_change" | "mode_change" | "input_invalidation" | "egress_policy_change" | undefined;
}, {
    schemaVersion: number;
    revision: number;
    profile: "ordinary" | "activity" | "dsh";
    reasonCode: string;
    evidenceRefs: string[];
    factId: string;
    axis?: "mode" | "egress" | "authorization" | undefined;
    narrowing?: boolean | undefined;
    controlKind?: "stop" | "mandate_revision" | "revoke" | "actor_provenance" | "policy_change" | "mode_change" | "input_invalidation" | "egress_policy_change" | undefined;
}>;
export type AttentionSourceFact = z.infer<typeof attentionFactSchema>;
export interface MappedAttentionFact {
    reason: AttentionReason | null;
    severity: AttentionSeverity;
    protocolUnavailable: boolean;
}
/** Only call on facts obtained from their authenticated owner. In particular,
 * never pass model text/errorCode here as a DSH control fact. */
export declare function mapAttentionFact(input: unknown): MappedAttentionFact;
