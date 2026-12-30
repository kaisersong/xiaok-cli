import { getEnterpriseCliArtifact, type EnterpriseCliArtifact, type EnterpriseCliProvider } from './enterprise-cli-catalog.js';
/** Decode only fixed entries into memory; archive paths are never filesystem targets. */
export declare function extractCliArchive(archive: Buffer, artifact: EnterpriseCliArtifact): {
    binary: Buffer;
    license?: Buffer;
    notice?: Buffer;
};
export interface InstalledEnterpriseCli {
    binaryPath: string;
    binDir: string;
    version: string;
}
interface Options {
    rootDir?: string;
    platform?: NodeJS.Platform;
    arch?: string;
    fetch?: typeof fetch;
    artifactFor?: typeof getEnterpriseCliArtifact;
}
export declare class ManagedEnterpriseCliRuntime {
    private readonly options;
    private readonly root;
    private readonly platform;
    private readonly arch;
    private readonly pending;
    constructor(options?: Options);
    private artifact;
    supported(provider: EnterpriseCliProvider): boolean;
    private location;
    find(provider: EnterpriseCliProvider): InstalledEnterpriseCli | null;
    install(provider: EnterpriseCliProvider, signal: AbortSignal, progress?: (value: number) => void): Promise<InstalledEnterpriseCli>;
    private download;
    private downloadAndInstall;
    configurePath(env?: NodeJS.ProcessEnv): void;
}
export declare function configureInstalledEnterpriseClis(): void;
export {};
