interface YzjCliOptions {
    configDir?: string;
    packageRoot?: string;
    platform?: NodeJS.Platform;
    arch?: string;
}
export interface BundledYzjCli {
    binaryPath: string;
    binDir: string;
}
export declare function getYzjCliLaunchArgs(cli: BundledYzjCli, packageRoot?: string): string[];
/** Seed once. The native CLI updates this user copy, never the signed app or npm package. */
export declare function ensureBundledYzjCli(options?: YzjCliOptions): BundledYzjCli;
/** Process-local PATH only: no shell startup files, registry, credentials or permissions. */
export declare function configureBundledYzjCli(options?: YzjCliOptions & {
    env?: NodeJS.ProcessEnv;
    warn?: (message: string) => void;
}): BundledYzjCli | null;
export {};
