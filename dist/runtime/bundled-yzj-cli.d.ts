interface YzjCliOptions {
    configDir?: string;
    packageRoot?: string;
    platform?: NodeJS.Platform;
    arch?: string;
    pathEnv?: NodeJS.ProcessEnv;
}
export interface BundledYzjCli {
    binaryPath: string;
    binDir: string;
}
export declare function getYzjCliLaunchArgs(cli: BundledYzjCli, packageRoot?: string): string[];
/** Seed once from an optional package binary or a user-installed PATH copy. */
export declare function ensureBundledYzjCli(options?: YzjCliOptions): BundledYzjCli;
/** Process-local PATH only: no shell startup files, registry, credentials or permissions. */
export declare function configureBundledYzjCli(options?: YzjCliOptions & {
    env?: NodeJS.ProcessEnv;
    warn?: (message: string) => void;
}): BundledYzjCli | null;
export {};
