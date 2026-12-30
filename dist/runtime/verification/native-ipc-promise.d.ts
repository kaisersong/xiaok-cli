/** Node IPC precondition immediately before applying intrinsic Promise.then. */
export declare function assertStandardIpcPromise(value: unknown, error: string): asserts value is Promise<unknown>;
