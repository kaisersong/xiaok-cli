import { z } from 'zod/v3';
export declare const PROJECT_ACTIVITY_BODY_LIMIT: number;
declare const headSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    kind: z.ZodLiteral<"project_delivery_attention">;
    projectId: z.ZodString;
    sourceDataEpoch: z.ZodString;
    incarnation: z.ZodString;
    deliveryRevision: z.ZodEffects<z.ZodNumber, number, number>;
    factId: z.ZodString;
    semanticDigest: z.ZodString;
    inputDigest: z.ZodString;
    core: z.ZodObject<{
        stage: z.ZodEnum<["none", "ready_for_acceptance", "unavailable"]>;
        lifecycleState: z.ZodEnum<["created", "planning", "ready_to_start", "active", "running", "blocked", "ready_to_deliver", "delivered", "closed", "legacy_needs_reconciliation", "unknown"]>;
        action: z.ZodNullable<z.ZodEnum<["review_final_deliverable", "confirm_final_deliverable", "revise_plan", "resolve_project_blocker", "activate_project"]>>;
        diagnostics: z.ZodArray<z.ZodString, "many">;
        evidenceRefs: z.ZodArray<z.ZodString, "many">;
    }, "strict", z.ZodTypeAny, {
        stage: "unavailable" | "none" | "ready_for_acceptance";
        evidenceRefs: string[];
        action: "review_final_deliverable" | "confirm_final_deliverable" | "revise_plan" | "resolve_project_blocker" | "activate_project" | null;
        diagnostics: string[];
        lifecycleState: "unknown" | "running" | "blocked" | "active" | "closed" | "created" | "ready_to_deliver" | "planning" | "ready_to_start" | "delivered" | "legacy_needs_reconciliation";
    }, {
        stage: "unavailable" | "none" | "ready_for_acceptance";
        evidenceRefs: string[];
        action: "review_final_deliverable" | "confirm_final_deliverable" | "revise_plan" | "resolve_project_blocker" | "activate_project" | null;
        diagnostics: string[];
        lifecycleState: "unknown" | "running" | "blocked" | "active" | "closed" | "created" | "ready_to_deliver" | "planning" | "ready_to_start" | "delivered" | "legacy_needs_reconciliation";
    }>;
    recordDigest: z.ZodString;
}, "strict", z.ZodTypeAny, {
    schemaVersion: 1;
    kind: "project_delivery_attention";
    projectId: string;
    incarnation: string;
    core: {
        stage: "unavailable" | "none" | "ready_for_acceptance";
        evidenceRefs: string[];
        action: "review_final_deliverable" | "confirm_final_deliverable" | "revise_plan" | "resolve_project_blocker" | "activate_project" | null;
        diagnostics: string[];
        lifecycleState: "unknown" | "running" | "blocked" | "active" | "closed" | "created" | "ready_to_deliver" | "planning" | "ready_to_start" | "delivered" | "legacy_needs_reconciliation";
    };
    semanticDigest: string;
    inputDigest: string;
    recordDigest: string;
    factId: string;
    sourceDataEpoch: string;
    deliveryRevision: number;
}, {
    schemaVersion: 1;
    kind: "project_delivery_attention";
    projectId: string;
    incarnation: string;
    core: {
        stage: "unavailable" | "none" | "ready_for_acceptance";
        evidenceRefs: string[];
        action: "review_final_deliverable" | "confirm_final_deliverable" | "revise_plan" | "resolve_project_blocker" | "activate_project" | null;
        diagnostics: string[];
        lifecycleState: "unknown" | "running" | "blocked" | "active" | "closed" | "created" | "ready_to_deliver" | "planning" | "ready_to_start" | "delivered" | "legacy_needs_reconciliation";
    };
    semanticDigest: string;
    inputDigest: string;
    recordDigest: string;
    factId: string;
    sourceDataEpoch: string;
    deliveryRevision: number;
}>;
export type ProjectDeliveryHead = z.infer<typeof headSchema>;
export type ProjectDeliveryRead = {
    status: 'current';
    head: ProjectDeliveryHead;
} | {
    status: 'unavailable';
    reasonCode: 'SNAPSHOT_INCOMPLETE';
};
/** Stored head integrity only. Actual snapshot disposition, source permission,
 * membership and current reader are separate original-owner prerequisites. */
export declare function parseProjectDeliveryHeadData(raw: unknown, expected: {
    projectId: string;
    sourceDataEpoch: string;
}): ProjectDeliveryHead | undefined;
declare const pageSchema: z.ZodObject<{
    ok: z.ZodLiteral<true>;
    sourceDataEpoch: z.ZodString;
    retainedFromSeq: z.ZodEffects<z.ZodNumber, number, number>;
    headSeq: z.ZodNumber;
    gap: z.ZodBoolean;
    gapRanges: z.ZodArray<z.ZodObject<{
        from: z.ZodEffects<z.ZodNumber, number, number>;
        through: z.ZodEffects<z.ZodNumber, number, number>;
        reason: z.ZodEnum<["retention_expired", "progress_compacted", "mixed_retention_compaction"]>;
    }, "strict", z.ZodTypeAny, {
        reason: "retention_expired" | "progress_compacted" | "mixed_retention_compaction";
        from: number;
        through: number;
    }, {
        reason: "retention_expired" | "progress_compacted" | "mixed_retention_compaction";
        from: number;
        through: number;
    }>, "many">;
    coveredThrough: z.ZodNumber;
    nextCursor: z.ZodNumber;
    snapshotRevision: z.ZodString;
    snapshot: z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        status: z.ZodString;
        projectRevision: z.ZodNumber;
        primaryRoomId: z.ZodNullable<z.ZodString>;
        deliveredAt: z.ZodNullable<z.ZodNumber>;
        preparation: z.ZodNullable<z.ZodString>;
        mapping: z.ZodNullable<z.ZodString>;
        tasks: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            status: z.ZodString;
            attempt: z.ZodNumber;
        }, "strict", z.ZodTypeAny, {
            id: string;
            status: string;
            attempt: number;
        }, {
            id: string;
            status: string;
            attempt: number;
        }>, "many">;
    }, "strict", z.ZodTypeAny, {
        id: string;
        status: string;
        name: string;
        tasks: {
            id: string;
            status: string;
            attempt: number;
        }[];
        preparation: string | null;
        mapping: string | null;
        projectRevision: number;
        primaryRoomId: string | null;
        deliveredAt: number | null;
    }, {
        id: string;
        status: string;
        name: string;
        tasks: {
            id: string;
            status: string;
            attempt: number;
        }[];
        preparation: string | null;
        mapping: string | null;
        projectRevision: number;
        primaryRoomId: string | null;
        deliveredAt: number | null;
    }>;
    events: z.ZodArray<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        eventId: z.ZodString;
        source: z.ZodLiteral<"kswarm">;
        workId: z.ZodString;
        sourceSequence: z.ZodEffects<z.ZodNumber, number, number>;
        sourceDataEpoch: z.ZodString;
        sourceRevision: z.ZodString;
        kind: z.ZodEnum<["accepted", "started", "progress", "input_required", "artifact_available", "heartbeat", "blocked", "completed", "failed", "cancelled"]>;
        occurredAt: z.ZodNumber;
        sourceType: z.ZodString;
        evidenceRefs: z.ZodArray<z.ZodString, "many">;
        summary: z.ZodOptional<z.ZodString>;
        taskId: z.ZodOptional<z.ZodString>;
        executionStarted: z.ZodOptional<z.ZodLiteral<true>>;
    }, "strict", z.ZodTypeAny, {
        schemaVersion: 1;
        kind: "completed" | "blocked" | "failed" | "cancelled" | "started" | "accepted" | "progress" | "input_required" | "heartbeat" | "artifact_available";
        source: "kswarm";
        evidenceRefs: string[];
        eventId: string;
        sourceRevision: string;
        workId: string;
        sourceDataEpoch: string;
        sourceSequence: number;
        occurredAt: number;
        sourceType: string;
        taskId?: string | undefined;
        summary?: string | undefined;
        executionStarted?: true | undefined;
    }, {
        schemaVersion: 1;
        kind: "completed" | "blocked" | "failed" | "cancelled" | "started" | "accepted" | "progress" | "input_required" | "heartbeat" | "artifact_available";
        source: "kswarm";
        evidenceRefs: string[];
        eventId: string;
        sourceRevision: string;
        workId: string;
        sourceDataEpoch: string;
        sourceSequence: number;
        occurredAt: number;
        sourceType: string;
        taskId?: string | undefined;
        summary?: string | undefined;
        executionStarted?: true | undefined;
    }>, "many">;
    delivery: z.ZodOptional<z.ZodUnknown>;
}, "strict", z.ZodTypeAny, {
    events: {
        schemaVersion: 1;
        kind: "completed" | "blocked" | "failed" | "cancelled" | "started" | "accepted" | "progress" | "input_required" | "heartbeat" | "artifact_available";
        source: "kswarm";
        evidenceRefs: string[];
        eventId: string;
        sourceRevision: string;
        workId: string;
        sourceDataEpoch: string;
        sourceSequence: number;
        occurredAt: number;
        sourceType: string;
        taskId?: string | undefined;
        summary?: string | undefined;
        executionStarted?: true | undefined;
    }[];
    snapshot: {
        id: string;
        status: string;
        name: string;
        tasks: {
            id: string;
            status: string;
            attempt: number;
        }[];
        preparation: string | null;
        mapping: string | null;
        projectRevision: number;
        primaryRoomId: string | null;
        deliveredAt: number | null;
    };
    ok: true;
    gap: boolean;
    snapshotRevision: string;
    nextCursor: number;
    sourceDataEpoch: string;
    retainedFromSeq: number;
    headSeq: number;
    gapRanges: {
        reason: "retention_expired" | "progress_compacted" | "mixed_retention_compaction";
        from: number;
        through: number;
    }[];
    coveredThrough: number;
    delivery?: unknown;
}, {
    events: {
        schemaVersion: 1;
        kind: "completed" | "blocked" | "failed" | "cancelled" | "started" | "accepted" | "progress" | "input_required" | "heartbeat" | "artifact_available";
        source: "kswarm";
        evidenceRefs: string[];
        eventId: string;
        sourceRevision: string;
        workId: string;
        sourceDataEpoch: string;
        sourceSequence: number;
        occurredAt: number;
        sourceType: string;
        taskId?: string | undefined;
        summary?: string | undefined;
        executionStarted?: true | undefined;
    }[];
    snapshot: {
        id: string;
        status: string;
        name: string;
        tasks: {
            id: string;
            status: string;
            attempt: number;
        }[];
        preparation: string | null;
        mapping: string | null;
        projectRevision: number;
        primaryRoomId: string | null;
        deliveredAt: number | null;
    };
    ok: true;
    gap: boolean;
    snapshotRevision: string;
    nextCursor: number;
    sourceDataEpoch: string;
    retainedFromSeq: number;
    headSeq: number;
    gapRanges: {
        reason: "retention_expired" | "progress_compacted" | "mixed_retention_compaction";
        from: number;
        through: number;
    }[];
    coveredThrough: number;
    delivery?: unknown;
}>;
export type ParsedProjectActivityPage = Omit<z.infer<typeof pageSchema>, 'delivery'> & {
    delivery: ProjectDeliveryRead;
};
/** Pure bounded parsing. No private reader witness, database write, execution
 * permission or ready UI qualification is issued by this data function. */
export declare function parseProjectActivityPage(raw: unknown, expected: {
    projectId: string;
    sourceDataEpoch: string;
    after: number;
}): ParsedProjectActivityPage;
export {};
