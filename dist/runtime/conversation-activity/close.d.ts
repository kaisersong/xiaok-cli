import type { ConversationActivityApi } from './service.js';
import type { ConversationActivityStore } from './store.js';
import type { ConversationMcpActivities } from './mcp.js';
/** Seal the original ingress, await every original physical read/coordination
 * tail, then close its original database. Never own or close the MCP transport. */
export declare function closeConversationActivity(input: {
    mcp?: ConversationMcpActivities;
    service?: ConversationActivityApi;
    sources?: {
        dispose(): void;
        close?(): Promise<void> | void;
    };
    store?: ConversationActivityStore;
    presentationTails?: readonly Promise<unknown>[];
}): Promise<void>;
