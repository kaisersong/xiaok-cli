/** Inspect only own descriptors. The Store retains/observes returned originals;
 * this pure inventory neither grants custody nor calls a getter/then/toJSON. */
export declare function scanTaskStoreSdkChildren(root: unknown, rootPromise?: boolean): {
    promises: unknown[];
    unknowns: unknown[];
};
