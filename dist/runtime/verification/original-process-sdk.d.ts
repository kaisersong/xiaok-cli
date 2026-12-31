import { spawnSync, ChildProcess, type SpawnOptions, type SpawnSyncOptions } from 'node:child_process';
import { Worker, type WorkerOptions } from 'node:worker_threads';
type Endpoint = 'child' | 'stdout' | 'stderr' | 'stdin';
export declare function spawnOriginalToolProcess(command: string, argv: readonly string[], options: SpawnOptions): Promise<Readonly<{
    handle: ChildProcess;
    attempt: object;
}>>;
export declare function createOriginalSourceProcess(ticket: unknown): Promise<Readonly<{
    handle: ChildProcess;
    attempt: object;
}>>;
export declare function createOriginalSourceWorker(ticket: unknown): Promise<Readonly<{
    handle: Worker;
    attempt: object;
}>>;
/** Only the fixed original readonly producer may use this P-only path. */
export declare function createOriginalHostWorker(ticket: unknown): Promise<Readonly<{
    handle: Worker;
    attempt: object;
}>>;
/** Passive identity only during the original constructor's synchronous SDK
 * segment. The ALS contains the empty original ticket, never Row/job/raws. */
export declare function readCurrentOriginalHostWorkerTicket(): object | null;
export declare function postOriginalHostWorkerRequest(attempt: unknown): Promise<void>;
/** Private component fate is independent of the business first cause. A
 * missing/failed constructor result never supplies this fact by itself. */
export declare function readOriginalHostWorkerPhysicalFate(ticket: unknown): Readonly<{
    waitKnown(): Promise<void>;
    assertKnown(): void;
}>;
export declare function readOriginalSourceProcessPhysicalFate(ticket: unknown): Readonly<{
    waitKnown(): Promise<void>;
    assertKnown(): void;
}>;
/** Inventory only: this cannot declare success or erase an unknown child. */
export declare function retainOriginalToolProcessValue(attempt: unknown, raw: unknown): void;
/** A fixed completion-file owner keeps its actual descriptor/Stats resources.
 * Only its exact private raw/proof pair may replace generic value inventory. */
export declare function retainOriginalToolProcessFileOperation(attempt: unknown, raw: unknown, proof: unknown): void;
export declare function createOriginalToolWorker(entry: string | URL, options: WorkerOptions): Promise<Readonly<{
    handle: Worker;
    attempt: object;
}>>;
export declare function runOriginalBoundedReadonlyLeaf(options: WorkerOptions, signal?: AbortSignal): Promise<unknown>;
export declare function spawnSyncOriginalToolProcess(command: string, argv: readonly string[], options: SpawnSyncOptions): Promise<Readonly<{
    result: ReturnType<typeof spawnSync>;
    attempt: object;
}>>;
export declare function listenOriginalToolProcess(attempt: unknown, endpoint: Endpoint, eventName: string, callback: Function): void;
export declare function sealOriginalToolProcessListeners(attempt: unknown): void;
export declare function waitOriginalToolProcessPhysical(attempt: unknown): Promise<object>;
/** An original SDK child association only. This is neither a live effect
 * permission nor a descendant/quiescence certificate, even after parent exit. */
export declare function readOriginalToolProcessKernelObservation(attempt: unknown): Readonly<{
    context: object | null;
    invocationId: string;
    specHash: string;
    pid: number;
    nativeMetered: boolean;
    assertLocal(): void;
}>;
export declare function readOriginalToolProcessPhysicalReceipt(context: unknown, permit: unknown, receipt: unknown): Readonly<{
    invocationId: string;
    specHash: string;
    nativeMetered: boolean;
    assertKnown(): void;
}>;
/** Only absence permits the fixed Owner to try another original receipt family.
 * A genuine member with the wrong context or permit remains a strict failure. */
export declare function readOptionalOriginalToolProcessPhysicalReceipt(context: unknown, permit: unknown, receipt: unknown): ReturnType<typeof readOriginalToolProcessPhysicalReceipt> | undefined;
/** Negative SDK controls on the exact acquired resource; no new process is
 * spawned here and no current effect permission is revived. */
export declare function terminateOriginalToolProcess(attempt: unknown, signal?: NodeJS.Signals): Promise<void>;
export {};
