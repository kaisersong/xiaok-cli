import type { McpClientConnection } from '../../platform/mcp/transport.js';
import type { McpTaskObserver } from '../../platform/mcp/tasks.js';
import type { SerializedTaskReference } from '@modelcontextprotocol/ext-tasks/client';
import type { ConversationActivityStore } from './store.js';
import type { ConversationActivityApi } from './service.js';
import type { WorkWatch, McpInputForm } from './types.js';
import type { ActivityActor } from './service.js';
import { type AttentionInventory } from './attention-canonical-state.js';
import type { AttentionReaderSlot } from './attention-reader-owner.js';
/** Host-owned connections and serialized handles, independent of renderer lifetime. */
export declare class ConversationMcpActivities {
    private readonly options;
    private readonly connections;
    private readonly preparations;
    private readonly readerIncarnations;
    private readonly readerBindings;
    private readonly endpoints;
    private readonly reads;
    private readonly readRequests;
    private readonly retries;
    private readonly delays;
    private readonly restorations;
    private readonly controllers;
    private disposed;
    private closing?;
    private readonly callbackWork;
    /** Reserve before calling any observer/read producer that may reenter close. */
    private ownCallback;
    constructor(options: {
        store: ConversationActivityStore;
        service: ConversationActivityApi;
        actorId: string;
        assertLocalUserRead?(watch: WorkWatch, actor: ActivityActor): void;
        endpointReady?(connection: McpClientConnection): Promise<void>;
        externalObserver?(connection: McpClientConnection): boolean;
        originThread(taskId: string): Promise<string | null>;
        onError?(error: unknown): void;
    });
    register(connection: McpClientConnection): void;
    canObserve(watch: WorkWatch): boolean;
    private userWork;
    private assertCurrentUserWork;
    private authorizeCurrentUserWork;
    inputs(watchId: string, actor: ActivityActor): Promise<McpInputForm[]>;
    assertAttentionInventoryCurrent(slot: AttentionReaderSlot, actor: ActivityActor): {
        connection: McpClientConnection;
        reference: SerializedTaskReference;
        watch: WorkWatch;
        incarnation: string;
    };
    hasAttentionReaderBinding(watchId: string): boolean;
    collectAttentionInventory(slot: AttentionReaderSlot, actor: ActivityActor): Promise<AttentionInventory>;
    answerInput(watchId: string, input: {
        inputId: string;
        expectedDigest: string;
        action: 'accept' | 'decline' | 'cancel';
        content?: Record<string, unknown>;
    }, actor: ActivityActor): Promise<void>;
    cancel(watchId: string, actor: ActivityActor): Promise<{
        requested: true;
    }>;
    private reportAcknowledgedObservationError;
    private observeAcknowledgedUserEffect;
    observer(taskId: string, invocationId: string, connection: McpClientConnection): Promise<McpTaskObserver | undefined>;
    private createObserver;
    private observe;
    private schedule;
    private restore;
    private drive;
    stopWatch(watchId: string): void;
    close(): Promise<void>;
    dispose(): void;
}
