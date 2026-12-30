import { type PendingTaskInputIdentity } from './continuity-input-source.js';
export type { PendingTaskInputIdentity } from './continuity-input-source.js';
import { type RoomTurnCustody } from '../verification/original-sdk-custody.js';
import { type TaskDefaultDispatchPreparationSource } from './default-dispatch-preparation.js';
import { type CompoundFinalPublicationTicket } from '../sol-pi/compound-publication-producer.js';
import { type OriginalTaskStoreHostIdentityIO } from './snapshot-store.js';
import { type ProtectedObservationClosure } from '../../ai/runtime/protected-observation-closure.js';
import type { DesktopExecutionPersistence } from './protected-observation-store.js';
import type { AgentSessionSnapshot } from '../../ai/runtime/session.js';
import type { RuntimeEvent } from '../events.js';
import { type DeliverableGateFunction } from './deliverable-gate.js';
import type { OriginalHostWorkerContext, OriginalHostWorkerRequest } from './original-host-worker-types.js';
import type { HostDeliveryRecord, HostDeliveryReport, HostDeliveryRecoveryAuthority, HostDeliveryRecoveryInvocation } from './delivery-types.js';
import type { MaterialRegistry } from './material-registry.js';
import type { FileTaskSnapshotStore } from './snapshot-store.js';
export interface OriginalTaskHostPreparationBinding {
    readonly identity: object;
    readonly store: FileTaskSnapshotStore;
    readonly storeIdentity: object;
}
export interface OriginalTaskSourcePopulationPreparationBinding {
    readonly identity: object;
    readonly hostIdentity: object;
    readonly store: FileTaskSnapshotStore;
    readonly storeIdentity: object;
}
/** Passive membership only. The returned data is neither a lease nor a Host,
 * Native or execution permission; every use must recheck this original reader. */
export declare function readOriginalTaskSourcePopulationPreparationBinding(population: unknown, host: unknown, source: TaskDefaultDispatchPreparationSource): Readonly<OriginalTaskSourcePopulationPreparationBinding>;
export interface OriginalTaskHostPreparationIO {
    prepare(proof: unknown, requestSource: 'user' | 'agent' | 'scheduler'): ReturnType<InProcessTaskRuntimeHost['prepareDefaultDispatchTask']>;
    observe(proof: unknown, requestSource: 'user' | 'agent' | 'scheduler'): ReturnType<InProcessTaskRuntimeHost['readDefaultDispatchPreparation']>;
}
export interface OriginalTaskRunnerResourceContext {
    readonly kind: 'original_task_runner_resource_context_v1';
    readonly taskId: string;
    readonly sessionId: string;
    readonly executionClass: 'main_turn' | 'goal_turn' | 'nested_subagent' | 'material_turn' | 'canvas_turn' | 'snapshot_prep' | 'tool_worker';
    readonly populationId: object;
    readonly parentContext?: object;
    readonly parentRef?: object;
    assertCurrent(): void;
    assertLocal(): void;
}
export interface OriginalTaskHostPhysicalFate {
    readonly componentOnly: true;
    waitKnown(): Promise<void>;
    assertKnown(): void;
}
/** Original execution identity, preserved after effect-context withdrawal. */
export declare function readOriginalTaskExecutionPhysicalReceipt(host: unknown, store: unknown, taskId: string, parentRef: unknown): object;
/** Component-only fact; Native still ANDs M/P and original root scope. */
export declare function readOriginalTaskHostPhysicalFate(receipt: unknown, host: unknown, store: unknown, parentRef: unknown): OriginalTaskHostPhysicalFate;
/** Passive Main continuity cut, never a Native or execution permission. */
export declare function readOriginalTaskExecutionContinuityFate(host: unknown, store: unknown, taskId: string, sessionId: string, snapshot: TaskSnapshot): OriginalTaskHostPhysicalFate;
/** Data-only same-owner negative bookkeeping cut. Never a physical/execution grant. */
export declare function readOriginalTaskCommittedContinuitySnapshot(host: unknown, store: unknown, taskId: string): TaskSnapshot | null;
export interface OwnedTaskHistory {
    history: HistoryMessage[];
    audit?: TaskContextAudit;
}
/** Only original Population siblings sharing the exact Store can read this
 * finite readonly producer. It never revives the withdrawn runner context. */
export declare function readOptionalOriginalTaskHostDeliveryWorkerContext(ticket: unknown, host: unknown, store: unknown): Readonly<OriginalHostWorkerContext> | undefined;
/** Membership precedes all fields. Optional relationship arguments are checked
 * by the original verifier before the SDK consumes this ticket. */
export declare function readOptionalOriginalTaskHostDeliveryWorkerRequest(ticket: unknown, verifier?: unknown, snapshot?: unknown, options?: unknown): Readonly<OriginalHostWorkerRequest> | undefined;
export declare function issueOriginalManagedGroupResource(input: unknown, source: unknown): object | null;
/** Ordinary isolated Service callers have no original Host context and acquire
 * no resource/Native authority. An entered original context cannot downgrade. */
export declare function issueOptionalOriginalManagedGroupResource(input: unknown, source: unknown): object | null;
export declare function prepareOriginalManagedGroupTurn(group: unknown): object;
export declare function readOriginalManagedGroupTurnSignal(turn: unknown): AbortSignal;
export declare function retainOriginalManagedGroupTurnTail(turn: unknown, raw: unknown): void;
export declare function failOriginalManagedGroupTurn(turn: unknown, error: unknown): void;
export declare function retainOriginalManagedGroupUnreturned(group: unknown, raw: unknown): void;
export declare function retainOriginalManagedGroupCustody(group: unknown, stock: RoomTurnCustody): void;
export declare function runOriginalManagedGroupConstruction<T>(turn: unknown, work: () => Promise<T>): Promise<T>;
export declare function runOriginalManagedGroupTurn<T>(turn: unknown, work: () => Promise<T>): Promise<T>;
/** Only a never-entered reservation can be cancelled without physical IO. */
export declare function cancelOriginalManagedGroupTurn(turn: unknown, reason: unknown): void;
export declare function finishOriginalManagedGroupTurn(turn: unknown): Promise<void>;
export declare function revokeOriginalManagedGroupResource(group: unknown, reason: unknown): void;
/** Only original Population hosts sharing this exact Store can share the
 * resource domain. A new public Host around the same Store has no membership. */
export declare function readOriginalTaskRunnerResourceContext(context: unknown, host: unknown, store: unknown): OriginalTaskRunnerResourceContext;
/** Exact original runner Host, for producers whose service/session belongs to
 * one Host. This does not widen the existing Population-sharing reader. */
export declare function readOriginalTaskRunnerResourceContextForHost(context: unknown, host: unknown, store: unknown): OriginalTaskRunnerResourceContext;
/** Fixed propagation from the original Host runner invocation, not an ALS
 * setter or a caller supplied execution-class string. */
export declare function readCurrentOriginalTaskRunnerResourceContext(): object | null;
/** Classification inherits original Host/Store/parent permission and priority.
 * These fixed wrappers issue neither N, M nor P and never widen tool rights. */
export declare function withOriginalNestedSubagentResource<T>(work: () => Promise<T>): Promise<T>;
export declare function withOriginalMaterialTurnResource<T>(work: () => Promise<T>): Promise<T>;
export declare function withOriginalCanvasTurnResource<T>(work: () => Promise<T>): Promise<T>;
export declare function withOriginalSnapshotPrepResource<T>(work: () => Promise<T>): Promise<T>;
export declare function withOriginalToolWorkerResource<T>(work: () => Promise<T>): Promise<T>;
/** Fixed original Host AND Store membership. Returned UUID is data only. */
export declare function readOriginalTaskHostIdentityIO(host: unknown, store: unknown): Readonly<OriginalTaskStoreHostIdentityIO>;
/** Exact original identity, not a Native/source/IO or execution capability. */
export declare function readOriginalTaskHostPreparationBinding(host: unknown, source: TaskDefaultDispatchPreparationSource): Readonly<OriginalTaskHostPreparationBinding>;
/** Fixed original IO, not NativeMain or a caller-supplied operation table. */
export declare function readOriginalTaskHostPreparationIO(host: unknown, source: TaskDefaultDispatchPreparationSource): Readonly<OriginalTaskHostPreparationIO>;
import type { DesktopTaskEvent, TaskEventRecord, MaterialRecord, TaskContextAudit, TaskContextSkip, TaskCreateContext, TaskCreateInput, TaskPermissionMode, TaskExecutionScope, TaskRuntimeHost, TaskSnapshot, TaskMultiAgentPreparation, TaskUnderstanding, UserAnswer } from './types.js';
export interface HistoryMessage {
    role: 'user' | 'assistant';
    content: string;
}
export interface TaskHostCompoundFinalPublicationReceipt {
    readonly opaqueTaskHostCompoundFinalPublicationReceipt: never;
}
export declare function getTaskHostCompoundFinalPublicationReceipt(receipt: unknown): Readonly<{
    ticket: CompoundFinalPublicationTicket;
    sessionId: string;
    turnId: string;
    historyDigest: string;
    snapshotRevision: number;
    snapshotDigest: string;
    taskId: string;
}>;
export interface TaskRunnerInput {
    /** Main-only exact execution tail; never included in task/renderer DTOs. */
    registerCompoundFinalPublication?: (ticket: CompoundFinalPublicationTicket, notify: (receipt: TaskHostCompoundFinalPublicationReceipt) => Promise<void>) => Promise<void>;
    /** Main-issued durable barrier; never sourced from TaskCreateInput or renderer DTO. */
    persistObservationSnapshot?: (snapshot: AgentSessionSnapshot) => Promise<void>;
    /** Main-only, task/incarnation scoped; never accepted from a renderer draft. */
    executionPersistence?: DesktopExecutionPersistence;
    /** Main-only input-bound wait port; never read from task creation or IPC data. */
    askUser?: (input: {
        prompt: string;
        choices?: Array<{
            id: string;
            label: string;
        }>;
        validateAnswer?: (answer: string) => void;
    }, signal?: AbortSignal) => Promise<string>;
    taskId: string;
    sessionId: string;
    prompt: string;
    materials: MaterialRecord[];
    understanding: TaskUnderstanding;
    signal: AbortSignal;
    deadlineMs?: number;
    history: HistoryMessage[];
    permissionMode?: 'plan' | 'auto' | 'default';
    maxToolLoopIterations?: number;
    executionScope?: TaskExecutionScope;
    emitRuntimeEvent(event: RuntimeEvent): Promise<void>;
    emitUsage(input: {
        inputTokens: number;
        outputTokens: number;
    }): Promise<void>;
}
export interface PersistedTaskEvent {
    taskId: string;
    eventIndex: number;
    event: DesktopTaskEvent;
    snapshot: TaskSnapshot;
}
export type TaskRunner = (input: TaskRunnerInput) => Promise<void>;
export interface TaskPreparedSourceReceipt {
    readonly opaqueTaskPreparedSourceReceipt: never;
}
interface PreparedSourceFact {
    taskId: string;
    sessionId: string;
    prompt: string;
    threadId?: string;
    permissionMode?: TaskPermissionMode;
    executionScope?: TaskExecutionScope;
}
/** Main-only preparation evidence; the renderer TaskSnapshot omits permissions. */
export declare function getTaskPreparedSourceReceipt(receipt: TaskPreparedSourceReceipt): Readonly<PreparedSourceFact>;
/** Supplied only by the main-owned runner descriptor, never by TaskCreateInput. */
export interface TaskExecutionPolicy {
    deliveryRepair: 'automatic' | 'explicit';
}
export interface TaskIdentityReservation {
    readonly taskId: string;
    readonly reservationId: string;
    readonly sessionId?: string;
}
export interface TaskCancellationDecision {
    hostAbortAllowed: boolean;
    ack?: 'applied' | 'unknown';
}
/** Fixed main service owns the private ticket map. Diagnostic fields confer no authority. */
export interface GroupObservationReferenceTicket {
    readonly id: string;
}
export interface GroupObservationReferenceSource {
    inspectGroupObservationReference(ticket: GroupObservationReferenceTicket): {
        taskId: string;
        canonicalTaskId: string;
        closure: ProtectedObservationClosure;
    };
    commitGroupObservationReference(ticket: GroupObservationReferenceTicket): Promise<void>;
}
export interface InProcessTaskRuntimeHostOptions {
    /** Internal constructor source; absent means no durable dispatch preparation. */
    defaultDispatchPreparationSource?: TaskDefaultDispatchPreparationSource;
    groupObservationSource?: GroupObservationReferenceSource;
    readPendingInputIdentity?: (inputId: string) => PendingTaskInputIdentity | null;
    authorizeInputPreparation?: (inputId: string, identity: PendingTaskInputIdentity, input: TaskCreateInput) => void;
    authorizeInputAdmission?: (snapshot: TaskSnapshot) => void;
    onPreparedSnapshot?: (snapshot: TaskSnapshot) => Promise<void> | void;
    onWorkReleased?: (taskId: string) => Promise<void> | void;
    resolveOwnedHistory?: (taskId: string, context: TaskCreateContext | undefined) => Promise<OwnedTaskHistory | null> | OwnedTaskHistory | null;
    assertHistoryRead?: (taskId: string, conversationId: string | undefined) => Promise<void> | void;
    onHistoryLoaded?: (taskId: string, snapshots: TaskSnapshot[], conversationId: string | undefined) => Promise<void> | void;
    materialRegistry: MaterialRegistry;
    snapshotStore: FileTaskSnapshotStore;
    runner: TaskRunner;
    completionGate?: DeliverableGateFunction;
    now?: () => number;
    createTaskId?: () => string;
    createSessionId?: () => string;
    taskWatchdogMs?: number;
    taskIdleTimeoutMs?: number;
    onPersistedEvent?: (input: PersistedTaskEvent) => Promise<void> | void;
    aheGuards?: {
        artifactEvidence?: boolean;
        recoveryContinuity?: boolean;
    };
    /**
     * Design v58 §5.5 / R27-02. `createTask` returns as soon as the task id
     * exists, but `executeTask()` keeps running for up to the watchdog budget.
     * The outer IPC token cannot cover that, so every execution takes its own
     * `task_execution` token and holds it until the outermost `finally` has
     * finished all store writes and event flushes.
     */
    acquireExecutionToken?: (taskId: string) => {
        release(): void;
    };
    getExecutionPolicy?: (snapshot: TaskSnapshot) => TaskExecutionPolicy;
    authorizePreparation?: (taskId: string, marker: TaskMultiAgentPreparation) => void;
    assertTaskAdmission?: (snapshot: TaskSnapshot, kind?: 'live_answer') => Promise<void> | void;
    decideCancellation?: (snapshot: TaskSnapshot, reason: string) => Promise<TaskCancellationDecision>;
    /** Fixed main-owned adapter; the exact durable report is the checking ACK. */
    onDeliveryReport?: (report: HostDeliveryReport) => Promise<HostDeliveryReport>;
    /** Fixed synchronous main-only recovery owner; never an IPC/tool callback. */
    authorizeDeliveryRecovery?: (input: HostDeliveryRecoveryInvocation) => void;
}
export interface BuildHistoryFromTaskSnapshotsOptions {
    currentTaskId?: string;
    maxTasks?: number;
    maxUserChars?: number;
    maxAssistantChars?: number;
    maxTotalChars?: number;
}
export interface BuildHistoryFromTaskSnapshotsResult {
    history: HistoryMessage[];
    loadedTaskIds: string[];
    skipped: TaskContextSkip[];
}
export declare function buildHistoryFromTaskSnapshots(snapshots: TaskSnapshot[], options?: BuildHistoryFromTaskSnapshotsOptions): BuildHistoryFromTaskSnapshotsResult;
export interface TaskSourceShutdownDrainedReceipt {
    readonly opaqueTaskSourceShutdownDrainedReceipt: never;
}
export interface NativePersistedTaskEventReceipt {
    readonly opaqueNativePersistedTaskEventReceipt: never;
}
/** Main-owned factory: membership is the actual constructed Host, never a ready report. */
export declare function createTaskSourceWriterPopulation(store: FileTaskSnapshotStore): Readonly<{
    assertAccepting: () => void;
    stopAccepting: (reason?: string) => void;
    abortAllActive(reason?: string): void;
    drainWithin(deadlineMs: number): Promise<boolean>;
    drainShutdown: () => Promise<boolean>;
    getShutdownDrainedReceipt(): TaskSourceShutdownDrainedReceipt | undefined;
    assertShutdownDrainedReceipt(receipt: TaskSourceShutdownDrainedReceipt): void;
    closeAfterShutdown(receipt: TaskSourceShutdownDrainedReceipt): Promise<void>;
    getNativePersistedEventReceipt(input: PersistedTaskEvent): NativePersistedTaskEventReceipt;
    assertNativePersistedEvent(input: PersistedTaskEvent, receipt: NativePersistedTaskEventReceipt): void;
    readonly retainedHostCount: number;
    retireHost(host: InProcessTaskRuntimeHost): Promise<void>;
    createHost(options: Omit<InProcessTaskRuntimeHostOptions, "snapshotStore">): InProcessTaskRuntimeHost;
    close: () => Promise<void>;
}>;
export declare class InProcessTaskRuntimeHost implements TaskRuntimeHost {
    #private;
    private readonly options;
    private get sourceClosing();
    private get sourceTailClosed();
    private sealSourceIngress;
    private drainSourceParticipant;
    private readonly questions;
    private readonly liveQuestionAnswers;
    private readonly subscribers;
    private readonly mutationChains;
    private readonly cancellingTaskIds;
    private readonly cancellationPromises;
    private readonly cancellationSettlements;
    private readonly assistantDeltaFlushes;
    private readonly taskHistories;
    private readonly activeExecutions;
    private readonly executionPromises;
    private readonly pendingExecutionAborts;
    private readonly staleRecoveryWrites;
    private readonly taskWatchdogs;
    private taskOrdinal;
    private readonly permissionModes;
    private readonly preparedSources;
    private readonly maxToolLoopIterations;
    private readonly pendingAssistantDeltas;
    private readonly runtimeEventErrors;
    private readonly persistedEventDispatchChains;
    private readonly pendingTerminalPersistedEvents;
    private readonly identityReservations;
    private readonly admissionPromises;
    private readonly deliveryVerifier;
    /** Failure fallback only. Successful delivery always rereads and verifies. */
    private readonly lastCommittedSnapshots;
    private multiAgentRecovery?;
    private readonly recoveryReadSignal;
    private readonly taskIdleTimeoutMs;
    constructor(options: InProcessTaskRuntimeHostOptions);
    /** Installed once by service.initialize, before its recovery microtask runs. */
    bindMultiAgentRecovery(ready: Promise<void>): void;
    /** No filesystem/index write and no runnable task until prepareTask commits. */
    reserveTaskIdentity(): TaskIdentityReservation;
    /** Passive same-Host committed view; never an execution/physical permission. */
    pendingWorkTaskIds(): string[];
    readContinuitySourceSnapshot(taskId: string): TaskSnapshot | null;
    assertCurrentInputExecution(taskId: string): void;
    assertInputOwnerDependencies(store: FileTaskSnapshotStore, materials: MaterialRegistry): void;
    bindPendingInputIdentity(id: string, reservation: TaskIdentityReservation): Promise<void>;
    restorePendingInputIdentity(id: string): Promise<TaskIdentityReservation>;
    consumeFailedInputPreparation(id: string, reservation: TaskIdentityReservation, revision: string, digest: string): void;
    prepareTask(input: TaskCreateInput, preparation?: {
        reservation: TaskIdentityReservation;
        marker: TaskMultiAgentPreparation;
    }): Promise<{
        taskId: string;
        understanding?: TaskUnderstanding;
    }>;
    private prepareTaskSourceOwned;
    /** Prepare only. Durable child identity is independent of any gesture/parent.
     * The runtime6 launch/permission/physical resource contract remains closed. */
    prepareDefaultDispatchTask(proof: unknown, requestSource: 'user' | 'agent' | 'scheduler'): Promise<Awaited<ReturnType<FileTaskSnapshotStore['prepareDefaultDispatchSnapshot']>>>;
    /** Observe an original preparation without builder, repair, execution or
     * durable-write qualification. A null result is only this read cut. */
    readDefaultDispatchPreparation(proof: unknown, requestSource: 'user' | 'agent' | 'scheduler'): ReturnType<FileTaskSnapshotStore['readDefaultDispatchPreparation']>;
    /** Main-only ordinary identity path; multiagent hosts must supply their real marker. */
    prepareReservedTask(input: TaskCreateInput, reservation: TaskIdentityReservation): Promise<{
        taskId: string;
        understanding?: TaskUnderstanding;
    }>;
    private prepareReservedTaskSourceOwned;
    assertTaskIdentityReservation(reservation: TaskIdentityReservation): void;
    private prepareTaskSnapshot;
    getPreparedSourceReceipt(taskId: string): TaskPreparedSourceReceipt | undefined;
    startTask(taskId: string): Promise<void>;
    private startTaskSourceOwned;
    /**
     * The single production entry point that registers a background execution.
     * Both `startTask()` and the confirm path of `answerQuestion()` go through
     * here, so `drain()` observes a real map rather than a second counter.
     */
    private startTrackedExecution;
    private beginPhysicalExecution;
    private beginDeliveryWorker;
    private finishPhysicalExecution;
    private invokePhysicalConsumer;
    /** Permanent metadata source close. Never a native-runtime or import receipt. */
    closeSourceWriterForMigration(): Promise<void>;
    /** Shutdown owner API (§5.5 phase ③). */
    stopAccepting(reason?: string): void;
    abortAllActive(reason?: string): void;
    drain(): Promise<void>;
    activeExecutionCount(): number;
    /** Main owner inspection, including admitted work before executeTask starts. */
    inFlightTaskIds(): string[];
    /** Main routing fact, including admitted work waiting for its execution lane. */
    ownsLiveExecution(taskId: string): boolean;
    createTask(input: TaskCreateInput): Promise<{
        taskId: string;
        understanding?: TaskUnderstanding;
    }>;
    private createTaskSourceOwned;
    subscribeTask(taskId: string, options?: {
        sinceIndex?: number;
        signal?: AbortSignal;
    }): AsyncIterable<DesktopTaskEvent>;
    subscribeTaskRecords(taskId: string, options?: {
        sinceIndex?: number;
        signal?: AbortSignal;
        livePreviews?: boolean;
    }): AsyncIterable<TaskEventRecord>;
    answerQuestion(input: {
        taskId: string;
        answer: UserAnswer;
    }): Promise<void>;
    private askExecutionUser;
    private answerQuestionSourceOwned;
    cancelTask(taskId: string, reason?: string): Promise<void>;
    private cancelTaskSourceOwned;
    private cancelTaskOwned;
    /** Only original FileStore facts can confirm a save which rejected. Its cache
     * is committed only after append; an append rejection invalidates that cache. */
    private confirmReceiptLocked;
    private retainTerminalReceipt;
    /** Called under the original writer queue. There is no await between the
     * final fact validation, replacement and the unique terminal map take. */
    private handoffTerminalLocked;
    private cleanupCancellationLocked;
    private finalizeExecution;
    getActiveTasks(): Promise<{
        taskId: string;
    }[]>;
    private getActiveTasksSourceOwned;
    getActiveTask(): Promise<{
        taskId: string;
    } | null>;
    recoverTask(taskId: string): Promise<{
        snapshot: TaskSnapshot;
    }>;
    private recoverTaskSourceOwned;
    /** Read-only startup inspection; unlike recoverTask, this never changes status. */
    inspectTask(taskId: string, options?: {
        trackPending(raw: Promise<unknown>): void;
    }): Promise<TaskSnapshot | null>;
    /** Startup uses this read-only index access; public reads must not await
     * themselves through service.initialize or clear index entries prematurely. */
    inspectActiveTasks(): Promise<{
        taskId: string;
    }[]>;
    private waitForMultiAgentRecovery;
    abandonMultiAgentPreparation(input: {
        requestSource: 'user' | 'agent' | 'scheduler';
        taskId: string;
        expectedMarker: TaskMultiAgentPreparation;
        delivery?: {
            authority: HostDeliveryRecoveryAuthority;
            record: HostDeliveryRecord;
        };
        /** Main recovery owner records original IO, never an outward abort waiter. */
        trackPending?: (raw: Promise<unknown>) => void;
    }): Promise<void>;
    private abandonMultiAgentPreparationSourceOwned;
    isExecutingForTest(taskId: string): boolean;
    private invokeOriginalRunner;
    private executeTask;
    private finishExplicitDelivery;
    private settleExplicitDelivery;
    private requestExecutionAbort;
    private isEmptyDelivery;
    private appendRuntimeEvent;
    private appendUsage;
    private bufferAssistantDelta;
    private flushPendingAssistantDelta;
    private flushRuntimeEvents;
    private throwRuntimeEventError;
    private clearPendingAssistantDelta;
    private applyArtifactEvidenceGuard;
    private recoverStaleRunningTask;
    private appendEvent;
    private updateSnapshot;
    private flushPendingTerminalPersistedEvent;
    private schedulePersistedEvent;
    private enqueueMutation;
    private flushMutations;
    /** Metadata-only monotonic protection, including terminal tasks. Does not reactivate execution. */
    publishGroupObservationReference(ticket: GroupObservationReferenceTicket): Promise<void>;
    private publishGroupObservationReferenceSourceOwned;
    private persistObservationSnapshot;
    private registerCompoundFinalPublication;
    private clearSourceActiveTask;
    private saveSnapshot;
    private requireSnapshot;
    private rehydrateWaitingQuestion;
    private addSubscriber;
    private removeSubscriber;
    private pushLiveEvent;
    private closeSubscribers;
    private createTaskId;
    private createSessionId;
    private now;
}
