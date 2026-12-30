export declare function getInstalledVersion(): string;
export declare function getVersionInfo(): {
    version: string;
    build: {
        flavor: "normal";
        id: "xiaok-normal-kimi-k3-d8";
        version: string | null;
        commit: string | null;
        branch: string | null;
        dirty: boolean | null;
        sourceDate: string | null;
        builtAt: string | null;
        buildType: "normal" | "release" | "rollback" | null;
        node: string | null;
        platform: string | null;
        arch: string | null;
    };
    runtime: {
        node: string;
        platform: NodeJS.Platform;
        arch: NodeJS.Architecture;
        entry: string;
        packageRoot: string;
    };
};
export declare function formatVersionInfo(info?: {
    version: string;
    build: {
        flavor: "normal";
        id: "xiaok-normal-kimi-k3-d8";
        version: string | null;
        commit: string | null;
        branch: string | null;
        dirty: boolean | null;
        sourceDate: string | null;
        builtAt: string | null;
        buildType: "normal" | "release" | "rollback" | null;
        node: string | null;
        platform: string | null;
        arch: string | null;
    };
    runtime: {
        node: string;
        platform: NodeJS.Platform;
        arch: NodeJS.Architecture;
        entry: string;
        packageRoot: string;
    };
}): string;
