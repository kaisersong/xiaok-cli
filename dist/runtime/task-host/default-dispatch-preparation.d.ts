import type { TaskCreateInput, TaskSnapshot } from './types.js';
/** Canonical input data digest only; never a preparation capability. */
export declare function originalChildPreparationInputDigest(input: Readonly<TaskCreateInput>): string;
export interface OriginalChildPreparation {
    version: 1;
    contract: 'ordinary_default_dispatch_task_preparation_v1';
    scope: {
        profileId: string;
        workspaceId: string;
    };
    projectId: string;
    kswarmTaskId: string;
    runId: string;
    businessExecutionGeneration: number;
    childKey: string;
    payloadHash: string;
    bindingDigest: string;
    hostId: string;
    inputDigest: string;
    taskId: string;
    sessionId: string;
    preparationId: string;
    preparedContentDigest?: string;
}
export type DefaultDispatchPreparationPurpose = 'prepare' | 'observe';
export interface TaskDefaultDispatchPreparationSource {
    resolve(proof: unknown, purpose: DefaultDispatchPreparationPurpose): unknown;
}
interface ObservationTicket {
    purpose: 'observe';
    store: object;
    marker: Readonly<OriginalChildPreparation>;
    input: Readonly<TaskCreateInput>;
    assertCurrent(): void;
}
interface Ticket extends Omit<ObservationTicket, 'purpose'> {
    purpose: 'prepare';
    capture(raw: unknown): TaskSnapshot;
    build(): TaskSnapshot | Promise<TaskSnapshot>;
}
export declare function captureOriginalChildPreparation(raw: unknown): Readonly<OriginalChildPreparation>;
/** Digest the original immutable prepared content; runtime status/usage and
 * later event suffixes do not rewrite its first preparation facts. */
export declare function originalPreparedContentDigest(snapshot: TaskSnapshot, inputDigest: string): string;
export declare function originalChildPreparationSourceData(marker: Readonly<OriginalChildPreparation>): Readonly<OriginalChildPreparation>;
export declare function isOriginalChildPreparationTaskId(raw: unknown): raw is string;
/** Data recognition/restriction only. A marker never grants a launch. */
export declare function assertOriginalChildPreparationSnapshot(snapshot: TaskSnapshot): void;
/** Verify the original requested execution inputs on both birth and replay.
 * Derived material/context facts remain part of the prepared-content digest. */
export declare function assertOriginalChildPreparationInput(snapshot: TaskSnapshot, input: Readonly<TaskCreateInput>): void;
export declare function assertOriginalChildPreparationTransition(previous: TaskSnapshot | undefined, next: TaskSnapshot, birth?: Readonly<OriginalChildPreparation>): void;
/** Internal constructor composition port. It authenticates only its fixed
 * original source's opaque proofs; it is not a NativeMain/B/launch grant. */
export declare function createTaskDefaultDispatchPreparationIssuer(store: object, source: TaskDefaultDispatchPreparationSource, exitSource?: <T>(work: () => T) => T): Readonly<{
    open(proof: unknown, requestSource: "user" | "agent" | "scheduler", purpose?: DefaultDispatchPreparationPurpose): Readonly<{
        marker: Readonly<OriginalChildPreparation>;
        input: TaskCreateInput;
        assertCurrent: () => void;
        sdk(receiver: object, name: string, args: unknown[], thisArgument?: unknown): unknown;
        capture(raw: unknown): unknown;
        issueObservation(): any;
        issue(build: Ticket["build"]): any;
    }>;
    seal(): void;
    drain(): Promise<void>;
}>;
/** Membership is checked before reading any candidate property. */
export declare function readOriginalChildPreparationTicket(ticket: unknown, store: object): Ticket;
/** Read-cut membership only. Neither a preparation nor a launch capability. */
export declare function readOriginalChildPreparationObservationTicket(ticket: unknown, store: object): ObservationTicket;
export {};
