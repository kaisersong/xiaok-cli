import { z } from 'zod';
import type { ConversationActivityStore } from './store.js';
import type { ActivityActor, ActivityThreadIdentity, ConversationActivityService } from './service.js';
import type { WorkWatch } from './types.js';
import { type NativeAttentionReference } from './native-attention-source.js';
declare const referenceSchema: z.ZodObject<{
    endpointId: z.ZodString;
    generation: z.ZodEnum<{
        v1: "v1";
        v2: "v2";
    }>;
    taskId: z.ZodString;
    originalOperation: z.ZodLiteral<"tools/call">;
}, z.core.$strict>;
type Reference = z.infer<typeof referenceSchema>;
export interface McpAttentionReaderSlot {
    watchId: string;
    readerIncarnation: string;
    reference: Reference;
    sourceKind?: never;
}
export interface NativeAttentionReaderSlot {
    sourceKind: 'codex_native_approval';
    watchId: string;
    readerIncarnation: string;
    reference: NativeAttentionReference;
    sourceLeaseId: string;
    enrollmentIncarnation: string;
    bindingDigest: string;
    mode: 'live' | 'terminal';
}
export type AttentionReaderSlot = McpAttentionReaderSlot | NativeAttentionReaderSlot;
export type NativeReaderAction = 'qualify' | 'begin' | 'finalize' | 'abort';
export interface NativeReaderAuthorization {
    context?: object;
    action: NativeReaderAction;
    watchId: string;
    roundId?: string;
}
export interface AttentionReaderClient {
    role?: 'user' | 'producer';
    active: boolean;
    instanceId?: string;
}
/** Private lifecycle registry of the ORIGINAL socket owner. It has no database
 * writer, polling, executor or arbitrary transaction callback of its own. */
export declare class ActivityAttentionReaders {
    private readonly options;
    private readonly births;
    private readonly claims;
    private readonly registrations;
    private readonly leases;
    private readonly rounds;
    private readonly nativePending;
    constructor(options: {
        store: ConversationActivityStore;
        service: ConversationActivityService;
        actor: ActivityActor;
        ownerEpoch: string;
        assertProducer(client: AttentionReaderClient, threadId?: string): void;
        assertNativeProducer?(client: AttentionReaderClient, threadId: string | undefined, authorization: NativeReaderAuthorization): void;
        assertNativeCleanupOwner?(client: AttentionReaderClient, roundId: string, context?: object): void;
        getThread(threadId: string): ActivityThreadIdentity | null;
    });
    hasBirth(operationId: string): boolean;
    noteMcpRegistration(client: AttentionReaderClient, raw: Record<string, unknown>): void;
    private assertBirth;
    prepare(client: AttentionReaderClient, raw: Record<string, unknown>): Promise<{
        schemaVersion: number;
        sourceBirthRef: string;
    }>;
    register(client: AttentionReaderClient, raw: Record<string, unknown>): {
        schemaVersion: number;
        readerIncarnation: string;
    };
    bind(client: AttentionReaderClient, raw: Record<string, unknown>): Promise<WorkWatch>;
    private nativeClient;
    private nativeIdentity;
    private slot;
    qualifyNative(client: AttentionReaderClient, raw: Record<string, unknown>, context?: object): Promise<AttentionReaderSlot>;
    forget(client: AttentionReaderClient, raw: Record<string, unknown>): {
        forgotten: boolean;
    };
    private currentLease;
    begin(client: AttentionReaderClient, raw: Record<string, unknown>, context?: object): Promise<{
        memberSlots?: AttentionReaderSlot[] | undefined;
        schemaVersion: number;
        roundId: string;
        ownerEpoch: string;
        readerSlots: AttentionReaderSlot[];
    }>;
    abort(client: AttentionReaderClient, raw: Record<string, unknown>, context?: object): {
        aborted: boolean;
    };
    finalize(client: AttentionReaderClient, raw: Record<string, unknown>, context?: object): Promise<{
        view: {
            watch: {
                status: "active" | "stopped";
                policyRevision: number;
                operationId: string;
                origin: {
                    profileId: string;
                    actorId: string;
                    workspaceId: string;
                    threadId: string;
                };
                source: "kswarm" | "mcp" | "task_host" | "agent_group";
                generation: number;
                workId: string;
                logicalSourceId: string;
                sourceDataEpoch: string;
                watchId: string;
                preference: "normal" | "critical_only" | "quiet";
                nextReportDueAt: number;
                runId?: string | undefined;
                actualExecutionThreadId?: string | undefined;
            };
            projection: {
                revision: number;
                evidenceRefs: string[];
                executionState: "running" | "completed" | "blocked" | "failed" | "cancelled" | "accepted" | "queued" | "input_required";
                freshness: "unavailable" | "stale" | "fresh" | "reconnecting";
                watchId: string;
                businessOutcome: "error" | "unknown" | "cancelled" | "success";
                sourceSequence: number;
                lastProgressAt: number | null;
                lastHeartbeatAt: number | null;
                lastReportAt: number | null;
                summary?: string | undefined;
                errorCode?: string | undefined;
            };
            presentation: {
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
            };
        };
        presentationIncarnation: string;
        dismissed: boolean;
        dismissConflict: boolean;
    }>;
    private invalidateBirth;
    disconnected(client: AttentionReaderClient): void;
    seal(): void;
}
export {};
