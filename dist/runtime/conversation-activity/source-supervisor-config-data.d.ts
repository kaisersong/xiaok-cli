import type { ConfigScope } from './source-supervisor-types.js';
export declare function configHex(raw: unknown): raw is string;
export declare function configScope(raw: unknown): ConfigScope | undefined;
export declare function sameConfigScope(a: ConfigScope, b: ConfigScope): boolean;
export declare function configNonce(): string;
export declare function configPathSame(left: string, right: string): boolean;
