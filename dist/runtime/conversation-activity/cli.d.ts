import { ConversationActivityStore } from './store.js';
import { ConversationActivityOwnerClient } from './owner-client.js';
import { type ConversationActivityApi } from './service.js';
import { ConversationMcpActivities } from './mcp.js';
import type { PlatformRuntimeContext } from '../../platform/runtime/context.js';
/** Presentation is queued at terminal idle boundaries. The database remains
 * the source of unread/recovery truth, even if no terminal is attached. */
export declare class CliConversationActivities {
    private readonly options;
    readonly store: ConversationActivityStore;
    readonly service: ConversationActivityApi;
    readonly mcp: ConversationMcpActivities;
    private readonly actor;
    private readonly pending;
    private stopDisconnect?;
    private refreshPending?;
    private through;
    private disposed;
    private closing?;
    private pendingPresentation;
    private readonly profileId;
    static attach(options: {
        cwd: string;
        sessionId: string;
        instanceId: string;
        identityPath: string;
        platform: PlatformRuntimeContext;
        changed(): void;
        onLegacyOwner?(outcome: 'replaced' | 'reused_pending'): void;
        onOwnerReplaced?(): void;
        onError?(error: unknown): void;
    }): Promise<CliConversationActivities>;
    constructor(options: {
        cwd: string;
        sessionId: string;
        platform: PlatformRuntimeContext;
        changed(): void;
        onLegacyOwner?(outcome: 'replaced' | 'reused_pending'): void;
        onOwnerReplaced?(): void;
        onError?(error: unknown): void;
        ownerClient?: ConversationActivityOwnerClient;
        dataRoot?: string;
        identityPath?: string;
    });
    get hasPending(): boolean;
    refresh(): Promise<void>;
    flush(canWrite: boolean, write: (block: string) => void): void;
    close(): Promise<void>;
    dispose(): void;
}
/**
 * Fire-and-forget reaction to an owner disconnect. Neither the probe, the replacement
 * callback nor the diagnostics callback may turn it into an unhandled rejection (#145):
 * a throwing onOwnerReplaced goes to onError, and a throwing onError is dropped.
 */
export declare function handleOwnerDisconnect(probe: () => Promise<boolean>, disposed: () => boolean, callbacks: {
    onOwnerReplaced?(): void;
    onError?(error: unknown): void;
}): Promise<void>;
/** A short, read-only attachment provides positive evidence of replacement. */
export declare function probeReplacementOwner(dataRoot: string, disconnectedEpoch: string, cancelled?: () => boolean): Promise<boolean>;
