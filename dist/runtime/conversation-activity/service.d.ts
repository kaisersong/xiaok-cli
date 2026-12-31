import { type AssistantDigestFacts, type AssistantDigestEnvelope } from '../assistant/notification-policy.js';
import type { AssistantDigestReceipt } from '../assistant/digest-receipts.js';
import type { ConversationActivityStore } from './store.js';
import type { ConversationActivity, ReportingPreference, WorkBinding, WorkWatch, WorkProjection, ConversationWorkView } from './types.js';
import type { SerializedTaskReference } from '@modelcontextprotocol/ext-tasks/client';
import { type AttentionInventoryReader, type AttentionDismiss } from './attention-work-reader.js';
import { type NativeAttentionReference } from './native-attention-source.js';
import type { ProjectSourcePort, ProjectSourcePage } from './project-source-port.js';
export interface ActivityActor {
    requestSource: 'user' | 'agent' | 'scheduler';
    actorId: string;
}
export interface ActivityThreadIdentity {
    profileId: string;
    threadId: string;
    workspaceId: string;
    deleteState: 'none' | 'delete_pending' | 'deleted';
}
export interface ActivityChange {
    threadId: string;
    watchId?: string;
}
export type PreparedMcpReaderAssociation = Readonly<{
    kind: 'mcp_reader_birth_v1';
}>;
/** VM-local original source lifetime; never a wire/renderer capability. */
export type TaskSourceDelivery = Readonly<{
    kind: 'task_source_delivery_v1';
}>;
/** Owned by the host, with actor and thread identity supplied by main's registry. */
export declare class ConversationActivityService {
    private readonly options;
    private readonly subscribers;
    private timer;
    private disposed;
    private closing?;
    private readonly drainWork;
    /** Reserve ownership before any synchronous producer prefix can reenter close. */
    private own;
    private reporting;
    private notifying;
    private retentionTicks;
    private readonly pendingChanges;
    private readonly localReaderClient;
    private localReaders?;
    private attentionWork?;
    private readonly readerBirths;
    private readonly projectSource?;
    private readonly projectPages;
    private readonly projectOrdinaryFrames;
    private readonly projectStrongFrames;
    private readonly projectAccepted;
    private readonly projectPublished;
    private readonly projectForwardResults;
    private readonly projectReadInvalidated?;
    private readonly projectPublishPending;
    private readonly taskSources;
    private readonly nativeOperations;
    private readonly nativeRounds;
    private assertNativeActor;
    private nativeOperation;
    private assertNativeOperation;
    private readers;
    qualifyNativeAttentionReader(watchId: string, actor: ActivityActor): Promise<import("./attention-reader-owner.js").AttentionReaderSlot>;
    private beginNativeAttentionRead;
    private finalizeNativeAttentionRead;
    private abortNativeAttentionRead;
    registerMcpReader(endpointId: string, sourceIncarnation: string, actor: ActivityActor): Promise<boolean>;
    prepareMcpReaderAssociation(input: {
        threadId: string;
        operationId: string;
        creationIdempotencyKey: string;
    }, actor: ActivityActor): Promise<PreparedMcpReaderAssociation>;
    bindMcpReaderWork(binding: WorkBinding, reference: SerializedTaskReference, frame: PreparedMcpReaderAssociation, actor: ActivityActor): Promise<WorkWatch>;
    forgetMcpReaderAssociation(frame: PreparedMcpReaderAssociation, actor: ActivityActor): Promise<void>;
    beginMcpAttentionRead(watchId: string, actor: ActivityActor): Promise<{
        memberSlots?: import("./attention-reader-owner.js").AttentionReaderSlot[] | undefined;
        schemaVersion: number;
        roundId: string;
        ownerEpoch: string;
        readerSlots: import("./attention-reader-owner.js").AttentionReaderSlot[];
    }>;
    finalizeMcpAttentionRead(input: Record<string, unknown>, actor: ActivityActor): Promise<{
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
    abortMcpAttentionRead(roundId: string, actor: ActivityActor): {
        aborted: boolean;
    };
    constructor(options: {
        store: ConversationActivityStore;
        profileId: string;
        actorId: string;
        getThread(threadId: string): ActivityThreadIdentity | null;
        canObserveWork(watch: WorkWatch): Promise<boolean> | boolean;
        notify?(activity: ConversationActivity, watch: WorkWatch): Promise<'shown' | 'suppressed' | 'failed'>;
        onError?(error: unknown): void;
        attentionReader?: AttentionInventoryReader;
        projectSource?: ProjectSourcePort;
        projectReadInvalidated?(projectId: string): void;
        assertTaskSourceOwner?(watch: WorkWatch, owner: object): boolean;
        /** Fixed Main source port. Plain user actors and JSON are never positive witnesses. */
        nativeAttentionSource?: {
            assertActorCurrent(actor: ActivityActor): void;
            inspect(actor: ActivityActor, watchId: string): NativeAttentionReference | undefined;
        };
        assistantDigest?: {
            readFacts(envelope: AssistantDigestEnvelope): AssistantDigestFacts | undefined;
            now?(): number;
            platformAvailable(): boolean;
            notify(): Promise<'shown' | 'suppressed' | 'failed'>;
        };
    });
    private projectMembers;
    private projectMemberIdentity;
    private assertProjectOwner;
    /** The Sources instance, demand and original HTTP owner are all independent
     * admission fences. No renderer/caller DTO can mint either Store frame. */
    readProjectSource(owner: object, projectId: string, after: number, signal: AbortSignal, demandId: string, assertDemandCurrent: () => void): Promise<ProjectSourcePage>;
    invalidateProjectSource(owner: object, projectId: string): void;
    private clearProjectAccepted;
    failProjectSource(owner: object, projectId: string): void;
    resolveProjectOrdinarySource(frame: object): Readonly<{
        watchId: string;
        page: unknown;
        after: number;
        assertCurrent(): void;
    }>;
    resolveProjectDeliverySource(frame: object): Readonly<{
        watchId: string;
        body: unknown;
        after: number;
        demandId: string;
        assertCurrent(): void;
    }>;
    acceptProjectSourcePage(owner: object, frame: ProjectSourcePage): Promise<void>;
    /** Called only after Sources releases its shared pump. A subscription or
     * notification may reenter getWork without waiting on its own producer. */
    flushProjectSource(owner: object, projectId: string): Promise<void>;
    assertProjectWorkReadCurrent(raw: unknown, actor: ActivityActor): void;
    captureProjectWorkSnapshot(raw: unknown, actor: ActivityActor): Readonly<{
        protocol: 1;
        watchId: string;
        demandId: string;
        stateDigest: string;
        viewDigest: string;
    }> | null;
    private finalizeProjectWork;
    private ensureProjectWork;
    private taskSourceWatch;
    bindTaskSource(watchId: string, owner: object, signal: AbortSignal): Promise<TaskSourceDelivery | undefined>;
    private taskSourceWrite;
    acceptTaskSourceEvent(frame: TaskSourceDelivery, event: unknown): Promise<{
        acknowledge: boolean;
        duplicate?: boolean;
        quarantined?: boolean;
    }>;
    confirmTaskSourceFreshness(frame: TaskSourceDelivery): Promise<void>;
    taskSourceUnavailable(frame: TaskSourceDelivery, freshness: 'reconnecting' | 'unavailable', errorCode: string): Promise<void>;
    private assertUser;
    private thread;
    private visible;
    prepareAssociation(input: {
        threadId: string;
        operationId: string;
        creationIdempotencyKey: string;
    }, actor: ActivityActor): Promise<void>;
    /** Main-only source receipt binding; never registered as a model/renderer mutation. */
    bindWork(binding: WorkBinding, mcpReference?: SerializedTaskReference): Promise<WorkWatch>;
    forgetUnboundAssociation(operationId: string): void;
    canReadSource(watchId: string): Promise<boolean>;
    /** Same-frame native identity fence. Remote authorization remains separate. */
    assertCurrentUserRead(watchId: string, actor: ActivityActor): void;
    /** Source adapter entry only. Event payloads cannot choose a conversation. */
    acceptEvent(watchId: string, raw: unknown, currentSource?: () => boolean): Promise<{
        acknowledge: boolean;
        duplicate?: boolean;
        quarantined?: boolean;
    }>;
    reconcileSnapshot(watchId: string, epoch: string, sequence: number, state: Parameters<ConversationActivityStore['reconcileSnapshot']>[3], historyGap?: boolean, currentSource?: () => boolean): Promise<void>;
    acceptRetainedPage(watchId: string, page: Parameters<ConversationActivityStore['ingestRetainedPage']>[1], currentSource?: () => boolean): Promise<void>;
    confirmFreshness(watchId: string): Promise<void>;
    sourceUnavailable(watchId: string, freshness: 'reconnecting' | 'unavailable', errorCode: string): Promise<void>;
    listActivities(threadId: string, actor: ActivityActor, page?: {
        afterLocalSeq?: number;
        limit?: number;
    }): Promise<ConversationActivity[]>;
    subscribe(threadId: string, actor: ActivityActor, handler: (change: ActivityChange) => void): () => void;
    subscribeOverview(actor: ActivityActor, handler: (change: ActivityChange) => void): () => void;
    private readContext;
    private finishReadContext;
    /** Producer-internal primitive: no aggregation and no denied source body. */
    authorizeRead(watchId: string, actor: ActivityActor): Promise<{
        watch: WorkWatch;
        projection: WorkProjection;
    }>;
    private basicGetWork;
    private workReader;
    getWork(watchId: string, actor: ActivityActor): Promise<ConversationWorkView>;
    dismissAttention(watchId: string, input: AttentionDismiss, actor: ActivityActor): Promise<ConversationWorkView>;
    markRead(threadId: string, throughLocalSeq: number, actor: ActivityActor): Promise<void>;
    unreadThreads(actor: ActivityActor): Promise<Array<{
        threadId: string;
        count: number;
    }>>;
    /** Original owner-only routing invalidation after an acknowledged metadata
     * commit. No source event, unread count, model turn or second notification. */
    publishAttentionChange(watchId: string, actor: ActivityActor): void;
    private publish;
    private publishProgress;
    updateReporting(watchId: string, preference: ReportingPreference, expectedPolicyRevision: number, actor: ActivityActor): Promise<WorkWatch>;
    stopWatch(watchId: string, expectedPolicyRevision: number, actor: ActivityActor): Promise<WorkWatch>;
    /** Called from the existing shared thread deletion CAS/fanout, not from a new IPC. */
    handleThreadDeletion(threadId: string, operationId: string): void;
    reportDue(): Promise<void>;
    private generateReports;
    enqueueAssistantDigest(raw: AssistantDigestEnvelope, context: {
        requestSource: 'user' | 'agent' | 'scheduler';
    }): Promise<AssistantDigestReceipt>;
    notifyPending(): Promise<void>;
    private deliverNotifications;
    start(): void;
    /** Seals scheduling synchronously and waits actual owned work; never fabricates a drain ACK. */
    close(): Promise<void>;
    dispose(): void;
}
export type ConversationActivityApi = Pick<ConversationActivityService, 'prepareAssociation' | 'bindWork' | 'forgetUnboundAssociation' | 'canReadSource' | 'acceptEvent' | 'acceptRetainedPage' | 'reconcileSnapshot' | 'confirmFreshness' | 'sourceUnavailable' | 'listActivities' | 'getWork' | 'markRead' | 'unreadThreads' | 'updateReporting' | 'stopWatch' | 'handleThreadDeletion' | 'start' | 'dispose'> & {
    /** Attached clients must use their own original native repository instead. */
    assertCurrentUserRead?: ConversationActivityService['assertCurrentUserRead'];
    authorizeRead?: ConversationActivityService['authorizeRead'];
    registerMcpReader?: ConversationActivityService['registerMcpReader'];
    prepareMcpReaderAssociation?: ConversationActivityService['prepareMcpReaderAssociation'];
    bindMcpReaderWork?: ConversationActivityService['bindMcpReaderWork'];
    forgetMcpReaderAssociation?: ConversationActivityService['forgetMcpReaderAssociation'];
    dismissAttention?: ConversationActivityService['dismissAttention'];
    close?: ConversationActivityService['close'];
    bindTaskSource?: ConversationActivityService['bindTaskSource'];
    acceptTaskSourceEvent?: ConversationActivityService['acceptTaskSourceEvent'];
    confirmTaskSourceFreshness?: ConversationActivityService['confirmTaskSourceFreshness'];
    taskSourceUnavailable?: ConversationActivityService['taskSourceUnavailable'];
    readProjectSource?: ConversationActivityService['readProjectSource'];
    acceptProjectSourcePage?: ConversationActivityService['acceptProjectSourcePage'];
    invalidateProjectSource?: ConversationActivityService['invalidateProjectSource'];
    flushProjectSource?: ConversationActivityService['flushProjectSource'];
    failProjectSource?: ConversationActivityService['failProjectSource'];
    subscribe(...args: Parameters<ConversationActivityService['subscribe']>): (() => void) | Promise<() => void>;
    subscribeOverview(...args: Parameters<ConversationActivityService['subscribeOverview']>): (() => void) | Promise<() => void>;
};
