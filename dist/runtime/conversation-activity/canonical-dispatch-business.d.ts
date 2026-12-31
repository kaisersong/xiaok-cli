import { type ActivitySourceSupervisor } from './source-supervisor.js';
import type { ActivityOwnerConfig } from './owner-runtime.js';
import { type BusinessScope, type KSwarmBusinessAudience, type KSwarmBusinessOperation, type KSwarmPreparationAudience, type KSwarmPreparationWork } from './owned-kswarm-business.js';
export interface CanonicalBusinessTargetAudience {
    readonly scope: BusinessScope;
    readonly targetGeneration: number;
    readonly childBoot: string;
}
export interface CanonicalBusinessCommand {
    readonly op: KSwarmBusinessOperation;
    readonly projectId: string;
    readonly input: unknown;
    readonly signal: AbortSignal;
    assertCurrent(): void;
}
export type CanonicalPreparationOperation = 'read_preparation_basis' | 'prepare_intent' | 'admit_send' | 'read_prepare_call' | 'ack_prepared' | 'register_host' | 'finish_host_no_effect';
export interface CanonicalPreparationBinding {
    readonly workId: string;
    readonly sourceIncarnation: string;
    readonly projectId: string;
    readonly lookup: {
        childKey: string;
        payloadHash: string;
    };
    readonly signal: AbortSignal;
    readonly custody: object;
    assertAudience(audience: KSwarmPreparationAudience): void;
    resolveHost(audience: KSwarmPreparationAudience, settling: boolean): unknown;
    observeProducer(observer: (cut: unknown) => void): void;
    sealProducer(): void;
}
export interface CanonicalPreparationCommand {
    readonly workProof: object;
    readonly operation: CanonicalPreparationOperation;
    readonly input: unknown;
    assertCurrent(): void;
}
export interface CanonicalSupervisedBusinessPort {
    readonly ownerEpoch: string;
    prepare(scope: BusinessScope): Promise<CanonicalBusinessTargetAudience>;
    assertCurrent(audience: object): void;
    invoke(audience: object, command: object, requestSource: 'user' | 'agent' | 'scheduler'): Promise<unknown>;
    assertPreparationCurrent(audience: object): void;
    assertSettlementCurrent(audience: object): void;
    openPreparationWork(audience: object, workProof: object): KSwarmPreparationWork;
    invokePreparation(audience: object, command: object): Promise<unknown>;
    sealAndDrain(): Promise<void>;
    configBound(): boolean;
}
/** Canonical inherited-parent birth only. This is not NativeMain provenance
 * or a user action. A role DTO and an imported module cannot manufacture it. */
export declare function mintCanonicalDesktopBusinessBirth(): object | undefined;
/** Membership before candidate properties; used only by the original
 * supervisor binding, never to mint a command from wire/history data. */
export declare function assertCanonicalBusinessEndpoint(endpoint: object, supervisor: object): void;
export declare function readCanonicalBusinessCommand(endpoint: object, supervisor: object, command: object, target: object, audience?: KSwarmBusinessAudience): CanonicalBusinessCommand;
export declare function readCanonicalPreparationBinding(endpoint: object, supervisor: object, work: object, target: object): CanonicalPreparationBinding;
export declare function readCanonicalPreparationCommand(endpoint: object, supervisor: object, command: object, target: object): CanonicalPreparationCommand;
export interface CanonicalDesktopBusinessEndpoint {
    start(): void;
    seal(): void;
    sealAndDrain(): Promise<void>;
}
/** The original endpoint owns this physical completion, including future sends.
 * Caller Promise objects are never accepted as completion evidence. */
export declare function observeCanonicalDesktopBusinessClose(endpoint: object, settled: (error?: unknown) => void): void;
export declare function revokeCanonicalBusinessTarget(endpoint: object, supervisor: object): void;
export declare function observeCanonicalBusinessTargetClose(endpoint: object, supervisor: object, target: object | undefined, settled: () => void): void;
/** The owner stores this passive controller before start performs SDK work. */
export declare function bindCanonicalDesktopBusinessBirth(birth: object, supervisor: ActivitySourceSupervisor, configFile: string, config: ActivityOwnerConfig): CanonicalDesktopBusinessEndpoint;
