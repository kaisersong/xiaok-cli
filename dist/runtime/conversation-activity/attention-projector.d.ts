import { z } from 'zod/v3';
import type { WorkProjection, WorkWatch } from './types.js';
export declare const workAttentionSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    anchorFactId: z.ZodString;
    workRef: z.ZodString;
    factRevision: z.ZodNumber;
    projectionVersion: z.ZodNumber;
    sourceSetDigest: z.ZodString;
    sourceFacts: z.ZodArray<z.ZodEffects<z.ZodObject<{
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
    }>, "many">;
    reasons: z.ZodArray<z.ZodObject<{
        code: z.ZodEnum<["authorization_required", "input_conflict", "budget_exhausted", "delivery_unknown", "draft_ready", "source_unavailable", "revocation_pending", "stop_unconfirmed", "mode_change_pending", "input_invalidation_pending", "work_deadline_exceeded", "egress_policy_changed", "observation_window_closed", "review_required", "artifact_stale", "budget_reconciliation_pending", "authority_suspect", "owner_create_pending"]>;
        severity: z.ZodEnum<["blocking", "warning", "info"]>;
        sources: z.ZodArray<z.ZodObject<{
            factId: z.ZodString;
            revision: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            revision: number;
            factId: string;
        }, {
            revision: number;
            factId: string;
        }>, "many">;
    }, "strict", z.ZodTypeAny, {
        code: "delivery_unknown" | "revocation_pending" | "source_unavailable" | "draft_ready" | "budget_exhausted" | "authorization_required" | "input_conflict" | "stop_unconfirmed" | "mode_change_pending" | "input_invalidation_pending" | "work_deadline_exceeded" | "egress_policy_changed" | "observation_window_closed" | "review_required" | "artifact_stale" | "budget_reconciliation_pending" | "authority_suspect" | "owner_create_pending";
        sources: {
            revision: number;
            factId: string;
        }[];
        severity: "info" | "warning" | "blocking";
    }, {
        code: "delivery_unknown" | "revocation_pending" | "source_unavailable" | "draft_ready" | "budget_exhausted" | "authorization_required" | "input_conflict" | "stop_unconfirmed" | "mode_change_pending" | "input_invalidation_pending" | "work_deadline_exceeded" | "egress_policy_changed" | "observation_window_closed" | "review_required" | "artifact_stale" | "budget_reconciliation_pending" | "authority_suspect" | "owner_create_pending";
        sources: {
            revision: number;
            factId: string;
        }[];
        severity: "info" | "warning" | "blocking";
    }>, "many">;
    primaryReason: z.ZodNullable<z.ZodEnum<["authorization_required", "input_conflict", "budget_exhausted", "delivery_unknown", "draft_ready", "source_unavailable", "revocation_pending", "stop_unconfirmed", "mode_change_pending", "input_invalidation_pending", "work_deadline_exceeded", "egress_policy_changed", "observation_window_closed", "review_required", "artifact_stale", "budget_reconciliation_pending", "authority_suspect", "owner_create_pending"]>>;
    severity: z.ZodEnum<["blocking", "warning", "info"]>;
    categoryRank: z.ZodNumber;
    waitingOn: z.ZodEnum<["user", "system", "resource", "event", "none"]>;
    deliveryStage: z.ZodEnum<["none", "ready_for_acceptance", "ready_to_deliver", "draft_ready"]>;
    questions: z.ZodArray<z.ZodEffects<z.ZodObject<{
        questionRef: z.ZodString;
        ownerKind: z.ZodEnum<["mcp", "task_host", "room"]>;
        answerApiRef: z.ZodEnum<["mcpAnswer", "answerQuestion", "answerRoomQuestion"]>;
        sourceRevision: z.ZodNumber;
        permissionRef: z.ZodString;
    }, "strict", z.ZodTypeAny, {
        ownerKind: "room" | "mcp" | "task_host";
        sourceRevision: number;
        questionRef: string;
        answerApiRef: "mcpAnswer" | "answerQuestion" | "answerRoomQuestion";
        permissionRef: string;
    }, {
        ownerKind: "room" | "mcp" | "task_host";
        sourceRevision: number;
        questionRef: string;
        answerApiRef: "mcpAnswer" | "answerQuestion" | "answerRoomQuestion";
        permissionRef: string;
    }>, {
        ownerKind: "room" | "mcp" | "task_host";
        sourceRevision: number;
        questionRef: string;
        answerApiRef: "mcpAnswer" | "answerQuestion" | "answerRoomQuestion";
        permissionRef: string;
    }, {
        ownerKind: "room" | "mcp" | "task_host";
        sourceRevision: number;
        questionRef: string;
        answerApiRef: "mcpAnswer" | "answerQuestion" | "answerRoomQuestion";
        permissionRef: string;
    }>, "many">;
    recommendedAction: z.ZodEnum<["answer", "inspect", "review", "reconcile", "none"]>;
    evidenceRefs: z.ZodArray<z.ZodString, "many">;
    freshness: z.ZodEnum<["fresh", "reconnecting", "stale", "unavailable"]>;
    protocolUnavailable: z.ZodBoolean;
    automaticActionsAllowed: z.ZodLiteral<false>;
}, "strict", z.ZodTypeAny, {
    schemaVersion: 1;
    evidenceRefs: string[];
    reasons: {
        code: "delivery_unknown" | "revocation_pending" | "source_unavailable" | "draft_ready" | "budget_exhausted" | "authorization_required" | "input_conflict" | "stop_unconfirmed" | "mode_change_pending" | "input_invalidation_pending" | "work_deadline_exceeded" | "egress_policy_changed" | "observation_window_closed" | "review_required" | "artifact_stale" | "budget_reconciliation_pending" | "authority_suspect" | "owner_create_pending";
        sources: {
            revision: number;
            factId: string;
        }[];
        severity: "info" | "warning" | "blocking";
    }[];
    freshness: "unavailable" | "stale" | "fresh" | "reconnecting";
    sourceFacts: {
        schemaVersion: number;
        revision: number;
        profile: "ordinary" | "activity" | "dsh";
        reasonCode: string;
        evidenceRefs: string[];
        factId: string;
        axis?: "mode" | "egress" | "authorization" | undefined;
        narrowing?: boolean | undefined;
        controlKind?: "stop" | "mandate_revision" | "revoke" | "actor_provenance" | "policy_change" | "mode_change" | "input_invalidation" | "egress_policy_change" | undefined;
    }[];
    questions: {
        ownerKind: "room" | "mcp" | "task_host";
        sourceRevision: number;
        questionRef: string;
        answerApiRef: "mcpAnswer" | "answerQuestion" | "answerRoomQuestion";
        permissionRef: string;
    }[];
    workRef: string;
    factRevision: number;
    projectionVersion: number;
    deliveryStage: "none" | "draft_ready" | "ready_to_deliver" | "ready_for_acceptance";
    severity: "info" | "warning" | "blocking";
    anchorFactId: string;
    sourceSetDigest: string;
    primaryReason: "delivery_unknown" | "revocation_pending" | "source_unavailable" | "draft_ready" | "budget_exhausted" | "authorization_required" | "input_conflict" | "stop_unconfirmed" | "mode_change_pending" | "input_invalidation_pending" | "work_deadline_exceeded" | "egress_policy_changed" | "observation_window_closed" | "review_required" | "artifact_stale" | "budget_reconciliation_pending" | "authority_suspect" | "owner_create_pending" | null;
    categoryRank: number;
    waitingOn: "user" | "event" | "none" | "resource" | "system";
    recommendedAction: "answer" | "inspect" | "none" | "review" | "reconcile";
    protocolUnavailable: boolean;
    automaticActionsAllowed: false;
}, {
    schemaVersion: 1;
    evidenceRefs: string[];
    reasons: {
        code: "delivery_unknown" | "revocation_pending" | "source_unavailable" | "draft_ready" | "budget_exhausted" | "authorization_required" | "input_conflict" | "stop_unconfirmed" | "mode_change_pending" | "input_invalidation_pending" | "work_deadline_exceeded" | "egress_policy_changed" | "observation_window_closed" | "review_required" | "artifact_stale" | "budget_reconciliation_pending" | "authority_suspect" | "owner_create_pending";
        sources: {
            revision: number;
            factId: string;
        }[];
        severity: "info" | "warning" | "blocking";
    }[];
    freshness: "unavailable" | "stale" | "fresh" | "reconnecting";
    sourceFacts: {
        schemaVersion: number;
        revision: number;
        profile: "ordinary" | "activity" | "dsh";
        reasonCode: string;
        evidenceRefs: string[];
        factId: string;
        axis?: "mode" | "egress" | "authorization" | undefined;
        narrowing?: boolean | undefined;
        controlKind?: "stop" | "mandate_revision" | "revoke" | "actor_provenance" | "policy_change" | "mode_change" | "input_invalidation" | "egress_policy_change" | undefined;
    }[];
    questions: {
        ownerKind: "room" | "mcp" | "task_host";
        sourceRevision: number;
        questionRef: string;
        answerApiRef: "mcpAnswer" | "answerQuestion" | "answerRoomQuestion";
        permissionRef: string;
    }[];
    workRef: string;
    factRevision: number;
    projectionVersion: number;
    deliveryStage: "none" | "draft_ready" | "ready_to_deliver" | "ready_for_acceptance";
    severity: "info" | "warning" | "blocking";
    anchorFactId: string;
    sourceSetDigest: string;
    primaryReason: "delivery_unknown" | "revocation_pending" | "source_unavailable" | "draft_ready" | "budget_exhausted" | "authorization_required" | "input_conflict" | "stop_unconfirmed" | "mode_change_pending" | "input_invalidation_pending" | "work_deadline_exceeded" | "egress_policy_changed" | "observation_window_closed" | "review_required" | "artifact_stale" | "budget_reconciliation_pending" | "authority_suspect" | "owner_create_pending" | null;
    categoryRank: number;
    waitingOn: "user" | "event" | "none" | "resource" | "system";
    recommendedAction: "answer" | "inspect" | "none" | "review" | "reconcile";
    protocolUnavailable: boolean;
    automaticActionsAllowed: false;
}>;
export type WorkAttention = z.infer<typeof workAttentionSchema>;
/** A deterministic read projection over authenticated owner facts. This has
 * no IO, callbacks, permission changes, worker dispatch or business mutation. */
export declare function projectWorkAttention(raw: unknown): WorkAttention;
/** Compatibility adapter for existing ordinary activity only. Model summaries
 * and arbitrary source errorCode are deliberately not parsed as control facts. */
export declare function projectActivityAttention(watch: WorkWatch, projection: WorkProjection): WorkAttention;
/** A local watch remains readable after source permission is lost. Its fixed
 * warning contains no source facts, evidence, questions or suggested action. */
export declare function projectUnavailableActivityAttention(watch: WorkWatch, localRevision: number): WorkAttention;
