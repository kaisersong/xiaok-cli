import type { Config, ModelAdapter } from '../types.js';
/** No secrets, migrations, keyring access or writes occur while opening chat. */
export declare function loadRuntimeConfig(): {
    config: Config;
    hasModelCredentials: boolean;
    hasCredentials: boolean;
    resolveTransport: () => {
        apiKey: string;
        headers: Record<string, string>;
    };
    selectModel: (next: Config) => {
        config: Config;
        hasModelCredentials: boolean;
        hasCredentials: boolean;
        resolveTransport: () => {
            apiKey: string;
            headers: Record<string, string>;
        };
        selectModel: /*elided*/ any;
    };
};
export type RuntimeConfig = ReturnType<typeof loadRuntimeConfig>;
export declare function createRuntimeAdapter(runtime: RuntimeConfig): ModelAdapter;
