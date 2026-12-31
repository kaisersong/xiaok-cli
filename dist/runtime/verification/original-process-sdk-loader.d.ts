import type * as OriginalProcessSdk from './original-process-sdk.js';
/** Fixed module loading, not a verifier or a caller-selected SDK. The Registry
 * and Host have already reserved their invocation; the actual Worker reserves
 * its own original P only after this component's visible loader tails close. */
export declare function loadOriginalProcessSdk(): Promise<typeof OriginalProcessSdk>;
