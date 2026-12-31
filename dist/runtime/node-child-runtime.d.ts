export interface NodeChildRuntime {
    command: string;
    env: Record<string, string>;
    argsPrefix: readonly string[];
}
/** Launch configuration only. Original parent/IPC/source qualification is separate. */
export declare function resolveNodeChildRuntime(env?: NodeJS.ProcessEnv, developmentOverride?: boolean): NodeChildRuntime;
export declare function nodeChildPath(entry: string): string;
export declare function nodeChildArgs(runtime: NodeChildRuntime, args: readonly string[]): string[];
/** A failed close stays unknown; shutdown must not certify that inventory closed. */
export declare function assertNodeChildRuntimeFilesKnown(): void;
