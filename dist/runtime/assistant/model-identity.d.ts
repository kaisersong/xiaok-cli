import type { AdapterCredentialResolver } from '../../ai/providers/model-harness-profile.js';
import type { Config } from '../../types.js';
/** Fixed user file, public view and original selected-provider credential port.
 * Identity reads never hydrate a vault or repair config. Secret resolution is
 * deferred to the owned adapter; unavailable stores stay unavailable. */
export declare function readAssistantModelConfiguration(): {
    config: Config;
    identity: {
        modelEpoch: number;
        configFingerprint: string;
    };
    transportForModel: (modelId: string) => Readonly<{
        resolve: AdapterCredentialResolver;
        knownSecrets: () => readonly string[];
    }>;
};
/** No secret-bearing transport or standalone key hash crosses this boundary. */
export declare function readAssistantModelIdentity(): {
    modelEpoch: number;
    configFingerprint: string;
};
