import { type ActivityClientRole } from './owner-protocol.js';
import type { ActivityChange } from './service.js';
import { type ProjectForwardStamp } from './project-forward-snapshot-data.js';
import type { ConversationWorkView } from './types.js';
import type { AttentionDismiss } from './attention-work-reader.js';
export type ActivityNativeConnection = Readonly<{
    ownerEpoch: string;
    connectionIncarnation: string;
}>;
/** Authenticated attachment. A lost mutation response is never replayed. */
export declare class ConversationActivityOwnerClient {
    #private;
    private readonly role;
    private readonly instanceId?;
    readonly address: import("./owner-protocol.js").ActivityOwnerAddress;
    ownerEpoch?: string;
    private socket?;
    private connecting?;
    private connectionIncarnation?;
    private nativeAuthorization?;
    private readonly nativeConnections;
    private readonly projectControls;
    private readonly projectThreads;
    private readonly projectViews;
    private projectProtocol?;
    private readonly projectUnsupported;
    private buffer;
    private disposed;
    /** Negative admission cut. */
    seal(): void;
    private trackSocket;
    private readonly disconnectListeners;
    onDisconnect(listener: (ownerEpoch: string) => void): () => void;
    private readonly pending;
    private readonly subscriptions;
    constructor(dataRoot: string, role: ActivityClientRole, instanceId?: string | undefined);
    connect(): Promise<void>;
    request<T>(method: string, params?: Record<string, unknown>): Promise<T>;
    private captureConnection;
    private assertConnection;
    private requestOnSocket;
    private projectControl;
    private requireProjectProtocol;
    /** Known local invalidation is synchronous. It never creates Source proof. */
    invalidateProjectReads(projectId?: string): void;
    isProjectForwardUnsupported(error: unknown): boolean;
    projectConnectionChanged(status: 'connected' | 'disconnected' | 'reconnecting'): Promise<void>;
    hintProject(projectId: string): Promise<void>;
    /** Only this dedicated actual pending response path can mint a project view
     * receipt. Generic request JSON never enters this receive callback. */
    private decodeProjectResponse;
    readProjectWork(watchId: string, projectId: string, current?: () => void, dismiss?: AttentionDismiss): Promise<ConversationWorkView>;
    assertProjectWorkReadCurrent(raw: unknown): ProjectForwardStamp | null;
    /** Fixed to this actual socket. A reconnect never replays a Native request. */
    requestNative<T>(method: string, params?: Record<string, unknown>, current?: () => void): Promise<{
        value: T;
        connection: ActivityNativeConnection;
    }>;
    authorizeNativeSource(): Promise<ActivityNativeConnection>;
    assertNativeConnectionCurrent(frame: ActivityNativeConnection): void;
    subscribe(threadId: string, handler: (change: ActivityChange) => void): Promise<() => void>;
    subscribeOverview(handler: (change: ActivityChange) => void): Promise<() => void>;
    close(): Promise<void>;
    dispose(): void;
}
