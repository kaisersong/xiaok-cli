/** Shared by schema, direct/interactive bash and the isolated consumer. Never clamp approved input. */
export declare const BASH_TIMEOUT_MAX = 2147483647;
export declare const BASH_OUTPUT_MIN = 1024;
export declare const BASH_OUTPUT_MAX = 1048576;
export declare function validateBashLimits(timeout: unknown, maxChars: unknown): string | undefined;
