import { FileTaskSnapshotStore } from './snapshot-store.js';
import type { MaterialRegistry } from './material-registry.js';
import type { TaskCreateInput, TaskSnapshot } from './types.js';
export interface PendingTaskInputIdentity {
    taskId: string;
    sessionId: string;
    revision: string;
}
export interface ContinuityInputReservation {
    readonly taskId: string;
    readonly reservationId: string;
    readonly sessionId?: string;
}
export interface ContinuityInputSourceOptions {
    readPendingInputIdentity?: (id: string) => PendingTaskInputIdentity | null;
    authorizeInputPreparation?: (id: string, identity: PendingTaskInputIdentity, input: TaskCreateInput) => void;
    authorizeInputAdmission?: (snapshot: TaskSnapshot) => void;
}
/** Private per-Host journal bridge. This source conveys no Native/role authority. */
export declare class ContinuityInputSource {
    #private;
    private readonly options;
    private readonly store;
    private readonly materials;
    private readonly current;
    private readonly reserve;
    private readonly valid;
    private readonly occupied;
    private readonly invoke;
    constructor(options: ContinuityInputSourceOptions, store: FileTaskSnapshotStore, materials: MaterialRegistry, current: () => void, reserve: (taskId: string, sessionId: string) => ContinuityInputReservation, valid: (r: ContinuityInputReservation) => boolean, occupied: (id: string) => boolean, invoke: (fn: Function, args: unknown[]) => unknown);
    private call;
    private inspect;
    private read;
    assertDependencies(store: FileTaskSnapshotStore, materials: MaterialRegistry): void;
    bind(id: string, reservation: ContinuityInputReservation): Promise<void>;
    restore(id: string): Promise<ContinuityInputReservation>;
    begin(reservation: ContinuityInputReservation | undefined, input: TaskCreateInput): void;
    assertPreparation(reservation: ContinuityInputReservation | undefined, input: TaskCreateInput): void;
    marker(reservation: ContinuityInputReservation | undefined): {
        inputId: string;
        inputRevision: string;
    } | undefined;
    writeEntered(reservation: ContinuityInputReservation | undefined): void;
    finish(reservation: ContinuityInputReservation | undefined, failed: boolean): void;
    admit(snapshot: TaskSnapshot): void;
    consumeFailed(id: string, r: ContinuityInputReservation, revision: string, digest: string): void;
    waitKnown(): Promise<void>;
    assertKnown(): void;
}
