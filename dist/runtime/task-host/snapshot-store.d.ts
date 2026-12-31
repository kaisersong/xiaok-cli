import { DesktopTaskObservationStore } from './protected-observation-store.js';
import type { OriginalHostWorkerContext, OriginalHostWorkerRequest } from './original-host-worker-types.js';
import type { ActiveTaskRef, TaskSnapshot } from './types.js';
export interface OriginalTaskHostIdentity {
    readonly version: 1;
    readonly hostId: string;
}
export interface OriginalTaskStoreHostIdentityIO {
    initialize(): Promise<Readonly<OriginalTaskHostIdentity>>;
    read(): Promise<Readonly<OriginalTaskHostIdentity> | null>;
}
/** Same original Store membership only. UUID metadata is never a permission. */
export declare function readOriginalTaskStoreHostIdentityIO(store: unknown): Readonly<OriginalTaskStoreHostIdentityIO>;
export interface OriginalTaskStorePhysicalCut {
    waitKnown(): Promise<void>;
    assertKnown(): void;
}
export interface OriginalTaskStorePhysicalIO {
    capture(): OriginalTaskStorePhysicalCut;
}
/** Component-only physical inventory, never a writer or execution permission. */
export declare function readOriginalTaskStorePhysicalIO(store: unknown): OriginalTaskStorePhysicalIO;
export declare function readOptionalOriginalTaskStoreProtectionWorkerContext(ticket: unknown, store: unknown): Readonly<OriginalHostWorkerContext> | undefined;
export declare function readOptionalOriginalTaskStoreProtectionWorkerRequest(ticket: unknown, provider?: unknown, taskId?: unknown): Readonly<OriginalHostWorkerRequest> | undefined;
export interface TaskSnapshotWriteReceipt {
    readonly opaqueTaskSnapshotWriteReceipt: never;
}
export interface TaskSnapshotWriteFacts {
    readonly taskId: string;
    readonly sessionId: string;
    readonly status: TaskSnapshot['status'];
    readonly sequence: number;
    readonly snapshotDigest: string;
}
export declare function getTaskSnapshotWriteReceipt(receipt: TaskSnapshotWriteReceipt, store: FileTaskSnapshotStore): Readonly<TaskSnapshotWriteFacts>;
/** Source data from the original retained files, never a permission receipt.
 * Scope remains untrusted data until the original Main source owner checks it. */
export interface OriginalTaskUserInput {
    taskId: string;
    sessionId: string;
    threadId: string | null;
    prompt: string;
    executionScope?: unknown;
    executionProtected?: true;
    protectedObservationClosure?: TaskSnapshot['protectedObservationClosure'];
}
export interface TaskSnapshotStoreDiagnostics {
    onWrite?: (operation: 'checkpoint' | 'journal' | 'index', bytes: number) => void;
}
/** Internal delivery continuation only; tracking is of unmodified physical IO. */
export interface TaskSnapshotReadOptions {
    signal: AbortSignal;
    trackPending(raw: Promise<unknown>): void;
}
export interface OriginalPreparationStoreBinding {
    readonly store: FileTaskSnapshotStore;
    readonly identity: object;
}
export interface OriginalPreparationStoreIO {
    drain(): Promise<void>;
    prepare(ticket: unknown): ReturnType<FileTaskSnapshotStore['prepareDefaultDispatchSnapshot']>;
    observe(ticket: unknown): ReturnType<FileTaskSnapshotStore['readDefaultDispatchPreparation']>;
}
/** Passive construction identity only. This neither observes a checkpoint nor
 * grants a ticket, write, Native readiness or physical-drain qualification. */
export declare function readOriginalPreparationStoreBinding(store: unknown): Readonly<OriginalPreparationStoreBinding>;
/** Original store membership and birth identity precede candidate properties.
 * The fixed closures enter the same original private queue and IO state. */
export declare function readOriginalPreparationStoreIO(store: unknown, identity: object): Readonly<OriginalPreparationStoreIO>;
export declare class FileTaskSnapshotStore {
    #private;
    get observations(): DesktopTaskObservationStore;
    constructor(rootDir: string, diagnostics?: TaskSnapshotStoreDiagnostics);
    save(snapshot: TaskSnapshot, expectedPrevious?: TaskSnapshot): Promise<void>;
    /** Permanently rejects new writes, then waits for accepted physical IO. */
    closeAndDrain(): Promise<void>;
    /** User-only cooperative fence; it grants no all-writer or migration authority. */
    fenceKnownWriter(requestSource: 'user' | 'agent' | 'scheduler'): Promise<void>;
    /** Main-only exact-write receipt; it grants no completion/verification authority. */
    saveWithReceipt(snapshot: TaskSnapshot, expectedPrevious?: TaskSnapshot): Promise<TaskSnapshotWriteReceipt>;
    /** Internal opaque birth ticket only. The checkpoint is the sole prepare
     * index; no random retry identity or second journal is created. */
    prepareDefaultDispatchSnapshot(ticket: unknown): Promise<{
        fact: NonNullable<TaskSnapshot['originalChildPreparation']>;
        receipt: TaskSnapshotWriteReceipt;
    }>;
    /** Strict uncached read-cut metadata. No mkdir, lock creation, index repair,
     * cache resurrection, fsync or receipt. Absence grants no retry permission. */
    readDefaultDispatchPreparation(ticket: unknown): Promise<Readonly<NonNullable<TaskSnapshot['originalChildPreparation']>> | null>;
    getActiveTasks(): Promise<ActiveTaskRef[]>;
    /** @deprecated Use getActiveTasks() — kept for backward compat */
    getActiveTask(): Promise<ActiveTaskRef | null>;
    recoverTask(taskId: string, options?: TaskSnapshotReadOptions): Promise<TaskSnapshot | null>;
    /** Uncached durable DATA only. This does not observe execution completion,
     * mint a Source receipt, repair journals, or populate the runtime cache. */
    inspectPersistedTask(taskId: string): Promise<TaskSnapshot | null>;
    /** Complete durable-file inventory, including terminal tasks and orphan
     * journals. Rows are DATA, not an atomic cross-file snapshot or authority. */
    inspectPersistedTaskIds(): Promise<string[]>;
    inspectPersistedInventory(): Promise<TaskSnapshot[]>;
    /** Uncached source reconstruction only. Never revives purged input from the
     * runtime cache, observes completion, repairs journals, or grants execution. */
    readOriginalUserInput(taskId: string, options?: TaskSnapshotReadOptions): Promise<OriginalTaskUserInput | null>;
    /** Read-only legacy ownership check, including terminal tasks absent from the active index. */
    hasThreadHistory(threadId: string): Promise<boolean>;
    /** Main-only confirmation history; caller-supplied task lists are never authority. */
    readPreviousUserTask(threadId: string, currentTaskId: string): Promise<TaskSnapshot | null>;
    clearActiveTask(taskId: string): Promise<void>;
}
/**
 * Compatibility reader for synchronous call sites that previously parsed the
 * checkpoint JSON directly. New runtime paths should prefer recoverTask().
 */
export declare function recoverTaskSnapshotSync(rootDir: string, taskId: string): TaskSnapshot | null;
/** Narrow facts from captured bytes only. Actual full-source custody, retained
 * history and cross-owner relationships must be checked by the source collector. */
export declare function readCapturedTaskSessions(checkpointRaw: string, journalRaw: string, taskId: string): Readonly<{
    taskId: string;
    sessionIdentities: readonly string[];
}>;
/** Captured declarations only: references remain in their original namespace. */
export declare function readCapturedTaskDeclarations(checkpointRaw: string, journalRaw: string, taskId: string): Readonly<{
    kind: "captured-task-declarations";
    taskId: string;
    sessionIdentities: string[];
    references: import("./captured-task-declarations.js").CapturedTaskReference[];
    contexts: import("./types.js").TaskContextAudit[];
    executionScopes: import("./types.js").TaskExecutionScope[];
    executionScopeDeclarations: {
        path: string;
        scope: import("./types.js").TaskExecutionScope;
    }[];
    multiAgentPreparations: import("./types.js").TaskMultiAgentPreparation[];
    protectedObservationClosures: import("../../ai/runtime/protected-observation-closure.js").ProtectedObservationClosure[];
}>;
