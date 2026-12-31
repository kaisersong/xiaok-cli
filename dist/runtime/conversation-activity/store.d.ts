import { claimAssistantDigest, finishAssistantDigest } from '../assistant/digest-receipts.js';
import type { ActivityOrigin, ConversationActivity, ReportingPreference, WorkBinding, WorkProjection, WorkWatch } from './types.js';
import type { SerializedTaskReference } from '@modelcontextprotocol/ext-tasks/client';
import { type AttentionPresentationRebuild, type AttentionReadFinalization, type ProjectAttentionFinalization } from './attention-presentation-store.js';
import { type NativeAttentionEnrollment, type NativeActivitySourceDelivery } from './native-attention-source.js';
import { type ProjectForwardStamp } from './project-forward-snapshot-data.js';
/** Host-local private frame resolver, fixed at Store construction. Never IPC. */
export type ProjectDeliveryStoreSource = (frame: object) => Readonly<{
    watchId: string;
    body: unknown;
    after: number;
    demandId: string;
    assertCurrent(): void;
}>;
export type ProjectOrdinaryStoreSource = (frame: object) => Readonly<{
    watchId: string;
    page: unknown;
    after: number;
    assertCurrent(): void;
}>;
type ProjectOrdinaryWriteCapability = Readonly<{
    kind: 'project_ordinary_write_v1';
}>;
type ActivitySourceDelivery = NativeActivitySourceDelivery | ProjectOrdinaryWriteCapability;
/** Single host owner. IPC and source admission belong to the service above this store. */
export declare class ConversationActivityStore {
    private readonly db;
    private readonly owner?;
    private readonly readOnly;
    private readonly readonlySnapshot?;
    private readonly now;
    private readonly maxSourceEvents;
    private closed;
    private closeFailure?;
    private filePermissions?;
    private writeState;
    private file;
    private attentionMetadata?;
    private nativeDeliveries;
    private readonly projectDeliverySource?;
    private readonly projectOrdinarySource?;
    private readonly projectWrites;
    private projectDeliveryMetadata?;
    private readonly projectDeliveryReads;
    private projectSnapshotUnconfirmed;
    /** True while the open transaction was begun with synchronous=FULL; see transaction(). */
    private durableCommit;
    private secureSidecars;
    constructor(file: string, options?: {
        now?: () => number;
        maxSourceEvents?: number;
        maxDatabaseBytes?: number;
        readOnly?: boolean;
        projectDeliverySource?: ProjectDeliveryStoreSource;
        projectOrdinarySource?: ProjectOrdinaryStoreSource;
    });
    getAssistantDigestReceipt(deliveryId: string): {
        deliveryId: string;
        status: "unknown" | "failed" | "shown" | "suppressed";
        suppressionReason?: "stale_policy" | "disabled" | "quiet_hours" | "platform_unavailable" | "budget_exhausted" | undefined;
    } | undefined;
    claimAssistantDigest(input: Parameters<typeof claimAssistantDigest>[1]): {
        claimed: boolean;
        receipt: import("../assistant/digest-receipts.js").AssistantDigestReceipt;
    };
    finishAssistantDigest(input: Parameters<typeof finishAssistantDigest>[1]): {
        deliveryId: string;
        status: "unknown" | "failed" | "shown" | "suppressed";
        suppressionReason?: "stale_policy" | "disabled" | "quiet_hours" | "platform_unavailable" | "budget_exhausted" | undefined;
    };
    private transaction;
    private transactionBody;
    prepareAssociation(input: {
        operationId: string;
        creationIdempotencyKey: string;
        origin: ActivityOrigin;
    }): void;
    getAssociation(operationId: string): {
        operationId: string;
        creationIdempotencyKey: string;
        origin: ActivityOrigin;
    } | null;
    forgetUnboundAssociation(operationId: string): void;
    getPresentationCursor(profileId: string, threadId: string, medium: string): number;
    markPresented(profileId: string, threadId: string, medium: string, through: number): void;
    bindWork(binding: WorkBinding, mcpReference?: SerializedTaskReference): WorkWatch;
    getWatch(watchId: string): WorkWatch | null;
    getMcpReference(watchId: string): SerializedTaskReference | null;
    getNativeAttentionEnrollment(watchId: string): NativeAttentionEnrollment | null;
    /** Original DB receipt read; a caller's terminal declaration is never used. */
    readNativeTerminalAttentionInventory(watchId: string): import("./native-attention-inventory-data.js").NativeTerminalAttentionInventory | null;
    enrollNativeAttentionSource(watchId: string, reference: unknown): {
        enrollment: NativeAttentionEnrollment;
        delivery: NativeActivitySourceDelivery;
    };
    revokeNativeAttentionDelivery(delivery: NativeActivitySourceDelivery): void;
    private assertNativeSourceWriter;
    private assertProjectSourceWriter;
    listWatches(): WorkWatch[];
    getProjection(watchId: string): WorkProjection | null;
    private attentionPresentations;
    getAttentionSourceSnapshot(watchId: string): {
        membershipDigest: string;
        sourceRevision: number;
        projectionVersion: number;
        presentationIncarnation: string | null;
    };
    captureAttentionRead(watchId: string): {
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
        members: {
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
            sourceRevision: number;
            projectionDigest: string;
            deleted: number;
        }[];
        membershipDigest: string;
        projectionVersion: number;
        presentationIncarnation: string | null;
    };
    finalizeAttentionReadRound(watchId: string, input: AttentionReadFinalization): {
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
    };
    getAttentionPresentation(watchId: string): import("./attention-presentation-store.js").AttentionPresentationSnapshot | null;
    rebuildAttentionPresentation(watchId: string, input: AttentionPresentationRebuild): import("./attention-presentation-store.js").AttentionPresentationSnapshot;
    dismissAttentionPresentation(watchId: string, version: number, incarnation: string): import("./attention-presentation-store.js").AttentionPresentationSnapshot;
    clearAttentionPresentationBody(watchId: string, incarnation: string): void;
    private projectDeliveryFacts;
    private projectDeliveryFrame;
    acceptProjectDelivery(frame: object): void;
    readProjectDelivery(frame: object): {
        head: {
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
        };
        namespaceIncarnation: string;
        bindingDigest: string;
        membershipDigest: string;
        witnessDigest: string;
    } | null;
    private readProjectDeliveryLocked;
    finalizeProjectDelivery(frame: object, input: ProjectAttentionFinalization): {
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
        projectionVersion: number;
        dismissed: boolean;
        dismissConflict: boolean;
        membershipDigest: string;
        witnessDigest: string;
    };
    /** Checks the original result receipt and complete CURRENT database set.
     * This is a public-return guard, never invoked from a Store transaction. */
    assertProjectDeliveryRead(frame: object, result: object): void;
    /** A synchronous SELECT-only snapshot on this original connection. Never
     * runs the writer transaction, migrations, finalizer or witness repair. */
    private assertProjectSnapshotCurrent;
    private projectReadSnapshot;
    private projectForwardSnapshotLocked;
    /** Export data only from an actual finalizer receipt and its original demand. */
    captureProjectForwardStamp(frame: object, result: object): ProjectForwardStamp;
    /** Read-only data consistency check. The caller must separately require an
     * original authenticated transport receipt and current user permissions. */
    assertProjectForwardSnapshot(raw: unknown, view: unknown): {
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
        sourceRevision: number;
        projectionDigest: string;
        deleted: number;
    }[];
    invalidateProjectDelivery(watchId: string): void;
    /** Ordinary events use an independently authenticated source frame. The
     * temporary write capability never leaves this synchronous invocation. */
    applyProjectSourcePage(frame: object): void;
    getOrdinaryAttentionFact(watchId: string): {
        schemaVersion: 1;
        revision: number;
        incarnation: string;
        bindingDigest: string;
        executionState: "running" | "completed" | "blocked" | "failed" | "cancelled" | "accepted" | "queued" | "input_required";
        factId: string;
        watchId: string;
        businessOutcome: "error" | "unknown" | "cancelled" | "success";
        sourceRef: {
            id: string;
            kind: "event" | "bind" | "snapshot";
        };
    } | {
        schemaVersion: 2;
        revision: number;
        incarnation: string;
        bindingDigest: string;
        executionState: "running" | "completed" | "blocked" | "failed" | "cancelled" | "accepted" | "queued" | "input_required";
        factId: string;
        watchId: string;
        businessOutcome: "error" | "unknown" | "cancelled" | "success";
        sourceRef: {
            id: string;
            kind: "native_inventory";
            native: {
                reference: {
                    taskSessionId: string;
                    nativeIncarnation: string;
                    nativeSessionId: string;
                    nativeThreadId: string;
                    nativeTurnId: string;
                    taskId: string;
                    sourceKind: "codex_native_approval";
                    executionThreadId: string;
                    nativeGeneration: number;
                };
                bindingDigest: string;
                inventoryDigest: string;
                questions: {
                    requestDigest: string;
                    inputId: string;
                    expectedDigest: string;
                }[];
                enrollmentIncarnation: string;
                coverage: "native_approvals_exclusive_execution_v1";
                inventoryRevision: number;
            };
        };
    };
    private saveProjection;
    private saveWatch;
    private addActivity;
    private refreshCard;
    ingest(watchId: string, raw: unknown, delivery?: ActivitySourceDelivery): {
        acknowledge: boolean;
        duplicate?: boolean;
        quarantined?: boolean;
    };
    private ingestLocked;
    private compactSourceProgress;
    ingestRetainedPage(watchId: string, page: {
        sourceDataEpoch: string;
        coveredThrough: number;
        gapRanges: Array<{
            from: number;
            through: number;
            reason: string;
        }>;
        events: unknown[];
    }, delivery?: ActivitySourceDelivery): void;
    pruneRetention(): void;
    listActivities(profileId: string, threadId: string, options?: {
        afterLocalSeq?: number;
        limit?: number;
    }): ConversationActivity[];
    getActivity(profileId: string, threadId: string, localSeq: number): ConversationActivity | null;
    unreadByWatch(profileId: string): Array<{
        threadId: string;
        watchId: string;
        count: number;
    }>;
    dueWatches(): WorkWatch[];
    reportDue(authorizedWatchIds?: ReadonlySet<string>): string[];
    updateReporting(profileId: string, watchId: string, preference: ReportingPreference, expectedRevision: number): WorkWatch;
    stopWatch(profileId: string, watchId: string, expectedRevision: number): WorkWatch;
    private ownedWatch;
    private deleted;
    deleteThread(profileId: string, threadId: string, operationId: string): void;
    getDiagnostics(): {
        quarantined: number;
        sourceEvents: number;
    };
    pendingNotifications(limit?: number): ConversationActivity[];
    claimNotification(activityId: string): boolean;
    finishNotification(activityId: string, status: 'shown' | 'suppressed' | 'failed'): void;
    markRead(profileId: string, threadId: string, throughLocalSeq: number): boolean;
    unreadThreads(profileId: string): Array<{
        threadId: string;
        count: number;
    }>;
    setFreshness(watchId: string, freshness: WorkProjection['freshness'], errorCode?: string, delivery?: ActivitySourceDelivery): void;
    reconcileSnapshot(watchId: string, sourceDataEpoch: string, sequence: number, state: WorkProjection['executionState'], historyGap?: boolean, delivery?: ActivitySourceDelivery): void;
    close(): void;
    /**
     * The writer runs WAL with synchronous=NORMAL: a commit is atomic and the DB
     * cannot be corrupted by a crash, but on power loss the last non-terminal
     * events (progress, heartbeat, ...) may roll back; sources replay them and a
     * missing tail is read as interrupted. A transaction that records a terminal
     * state (completed/failed/cancelled) is begun with synchronous=FULL so that
     * outcome is fsynced before COMMIT returns. A terminal write in a transaction
     * not declared durable fails closed instead of committing with NORMAL.
     */
    private assertDurableCommit;
}
export {};
