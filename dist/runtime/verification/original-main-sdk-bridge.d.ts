import type { OriginalProcessSourceRequest } from './original-process-source-types.js';
export interface OriginalMainSdkPhysicalBridge {
    acquireModel(context: object, attemptId: string, requestDigest: string): Promise<object>;
    consumeModel(permit: object): void;
    assertModelCurrent(permit: object): void;
    assertModelLocal(permit: object): void;
    settleModel(permit: object, receipt: object): Promise<void>;
    cancelModel(permit: object): Promise<void>;
    acquireProcess(context: object, invocationId: string, specHash: string): Promise<object>;
    consumeProcess(permit: object): void;
    settleProcess(permit: object, receipt: object): Promise<void>;
    cancelProcess(permit: object): Promise<void>;
    assertProcessCurrent(permit: object): void;
    assertProcessLocal(permit: object): void;
    readProcessSourceRequest(ticket: unknown): OriginalProcessSourceRequest | null;
    prepareReadonlyLeaf(permit: object, specCanonical: string): Promise<void>;
    waitReadonlyLeafReady(permit: object): Promise<object>;
    bindReadonlyLeaf(permit: object, ready: object): Promise<void>;
    goReadonlyLeaf(permit: object): Promise<void>;
    cancelReadonlyLeaf(permit: object): Promise<void>;
    waitReadonlyLeafClosed(permit: object): Promise<{
        stdout: string;
        stderr: string;
        exitCode: number;
        signal: number;
        timedOut: boolean;
    }>;
}
/** The Native key pins this exact port and original Main session. It is never
 * returned in a public port, DTO, or caller-supplied verifier registration. */
export declare function installOriginalMainSdkBridge(key: unknown, port: unknown): void;
/** Null means no genuine Main installation has occurred. An installed bridge
 * that loses its identity remains closed, including after attempted recovery. */
export declare function readOptionalOriginalMainSdkBridge(): OriginalMainSdkPhysicalBridge | null;
/** Pure installation fact for choosing the existing ordinary ABI. Retirement
 * stays installed: loss of identity must never revive the ordinary path. */
export declare function hasOriginalMainSdkBridgeInstallation(): boolean;
/** Passive membership lookup must precede any role SDK or candidate property.
 * Reading historical identity cannot revive retired positive M/P methods. */
export declare function readOptionalOriginalMainProcessSourceRequest(ticket: unknown): OriginalProcessSourceRequest | null;
