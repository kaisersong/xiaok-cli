import { type Socket } from 'node:net';
import { type ActivityOwnerAddress, type ActivityClientRole } from './owner-protocol.js';
import type { ActivityChange } from './service.js';
type CapturedConnection = {
    socket: Socket;
    epoch: string;
    incarnation: string;
};
type ProjectControl = {
    nonce: string;
    dirty: boolean;
    sequence?: number;
    connection?: CapturedConnection;
    floor: number;
    barrier?: Promise<void>;
};
type ProjectNegative = {
    type: 'projectNegative';
    protocol: 1;
    ownerEpoch: string;
    projectId: string;
    sequence: number;
};
type ProjectSettled = Omit<ProjectNegative, 'type'> & {
    type: 'projectSettled';
};
interface DataParser<T> {
    parse(raw: unknown): T;
}
interface OwnerClientConnectionState {
    readonly address: ActivityOwnerAddress;
    readonly role: ActivityClientRole;
    readonly instanceId?: string;
    disposed: boolean;
    socket?: Socket;
    connecting?: Promise<void>;
    ownerEpoch?: string;
    connectionIncarnation?: string;
    nativeAuthorization?: CapturedConnection & {
        promise: Promise<Readonly<{
            ownerEpoch: string;
            connectionIncarnation: string;
        }>>;
    };
    projectProtocol?: CapturedConnection & {
        promise: Promise<void>;
    };
    buffer: string;
    readonly projectControls: Map<string, ProjectControl>;
    readonly projectThreads: Map<string, Map<string, string>>;
    request<T>(method: string, params?: Record<string, unknown>): Promise<T>;
    readonly pending: Map<string, {
        resolve(value: unknown): void;
        reject(error: unknown): void;
        timer: ReturnType<typeof setTimeout>;
        socket: Socket;
        validate?(value: unknown): void;
    }>;
    readonly subscriptions: Map<string, {
        threadId: string | null;
        handler: (change: ActivityChange) => void;
    }>;
    readonly disconnectListeners: Set<(ownerEpoch: string) => void>;
    trackSocket(socket: Socket): void;
    projectControl(projectId: string): ProjectControl;
    captureConnection(): CapturedConnection;
    assertConnection(connection: CapturedConnection): void;
}
/** Exact original handshake body, same receiver/fields/SDK order. */
export declare function connectOriginalActivityOwner(this: OwnerClientConnectionState, negativeSchema: DataParser<ProjectNegative>, settledSchema: DataParser<ProjectSettled>): Promise<void>;
/** Exact original bounded request send, same receiver and original guards. */
export declare function requestOriginalActivityOwner<T>(this: OwnerClientConnectionState, method: string, params: Record<string, unknown>, connection: CapturedConnection, current?: () => void, receive?: (value: unknown) => T, validate?: (value: unknown) => void): Promise<T>;
export {};
