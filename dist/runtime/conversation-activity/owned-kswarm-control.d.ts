import type { ChildProcess } from 'node:child_process';
export type KSwarmOwnedControlOperation = 'prepare_initial_plan_writer' | 'inspect_writer' | 'migrate_default_dispatch_writer';
export interface KSwarmOwnedControlContext {
    requestSource: 'user' | 'agent' | 'scheduler';
    admission: object;
    signal: AbortSignal;
}
export interface KSwarmOwnedControlAudience {
    readonly operation: KSwarmOwnedControlOperation;
    readonly scope: Readonly<{
        profileId: string;
        workspaceId: string;
    }>;
    readonly serviceOwner: object;
}
export type KSwarmOwnedControlAdmission = (proof: object, audience: KSwarmOwnedControlAudience) => unknown;
/** Pure bounded wire data, not a Source, peer or execution grant. */
export declare function captureOwnedConfigurationData(raw: unknown): Record<string, unknown>;
/** Private child of the original configuration owner. No automatic start/retry
 * and no renderer/agent endpoint. An ACK never grants business execution. */
export interface KSwarmPrefixHelloAudience {
    readonly scope: Readonly<{
        profileId: string;
        workspaceId: string;
    }>;
    readonly boot: string;
}
/** Non-business handshake observation for a genuine original transport only.
 * Its data projection is not Native authority or a replacement for the binder. */
export declare function prepareOwnedKSwarmPrefixV2Hello(client: object): Promise<KSwarmPrefixHelloAudience>;
export declare function assertOwnedKSwarmPrefixV2HelloCurrent(client: object, audience: object): void;
interface ControlOptions {
    child: ChildProcess;
    scope: {
        profileId: string;
        workspaceId: string;
    };
    serviceOwner: object;
    isCurrent: () => boolean;
    admit?: KSwarmOwnedControlAdmission;
}
export declare function createKSwarmOwnedControl(options: ControlOptions): Readonly<{
    call: (operation: KSwarmOwnedControlOperation, raw: KSwarmOwnedControlContext) => Promise<unknown>;
    seal: (error?: unknown) => void;
    drainGuardTails: () => Promise<void>;
    sealAndDrainTransport: () => Promise<void>;
}>;
/** Fixed transport facade for the original supervisor's actual child. This is
 * not Native user authority: the endpoint binder must authorize before calling.
 * Caller options cannot replace its protocol, guard, owner or operation set. */
export declare function createOwnedKSwarmPrefixV2Client({ child, scope }: Pick<ControlOptions, 'child' | 'scope'>): Readonly<{
    inspectWriter: () => Promise<unknown>;
    prepareInitialPlanWriter: () => Promise<unknown>;
    sealAndDrainPrefix: () => Promise<void>;
}>;
export {};
