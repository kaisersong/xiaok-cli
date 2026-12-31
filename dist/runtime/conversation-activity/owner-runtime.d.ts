import { ConversationActivityOwnerHost } from './owner-host.js';
import { ActivitySourceSupervisor, type ActivityManagedSource } from './source-supervisor.js';
import { type CanonicalDesktopBusinessEndpoint } from './canonical-dispatch-business.js';
export interface ActivityOwnerConfig {
    schemaVersion: 1;
    dataRoot: string;
    profileId: string;
    actorId: string;
    /** Desktop only: the data root Main hashed into profileId (before realpath). */
    profileRoot?: string;
    identity: {
        kind: 'desktop' | 'cli';
        path: string;
        workspaceRoot?: string;
    };
    managedSources?: ActivityManagedSource[];
    kswarm?: {
        url: string;
        mutationToken: string;
        brokerUrl: string;
        roomToken: string;
    };
}
export { activityOwnerConfigDigest } from './owner-config.js';
/** Private configuration is supplied by the verified native bootstrap owner. */
export declare function startConversationActivityOwner(config: ActivityOwnerConfig, options?: {
    idle?(): void;
    businessBirth?: object;
    configFile?: string;
}): Promise<{
    host: ConversationActivityOwnerHost;
    supervisor: ActivitySourceSupervisor;
    businessEndpoint: CanonicalDesktopBusinessEndpoint | undefined;
    stop: () => Promise<void>;
}>;
export declare function serveConversationActivityOwner(configFile: string): Promise<void>;
export declare function serveCanonicalConversationActivityOwner(configFile: string): Promise<void>;
