import type { processBirthContext } from './source-supervisor.js';
export declare function readProcessBirth(pid: number, timeoutMs: number, context: processBirthContext): Promise<string>;
