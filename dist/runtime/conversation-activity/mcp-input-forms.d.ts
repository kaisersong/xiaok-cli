import type { McpInputForm } from './types.js';
export declare const canonicalMcpInput: (value: unknown) => unknown;
/** Complete representable forms only. Bounds admit an already read snapshot;
 * they are not a transport pre-read limit or an authorization proof. */
export declare function parseMcpInputForms(raw: unknown): McpInputForm[];
