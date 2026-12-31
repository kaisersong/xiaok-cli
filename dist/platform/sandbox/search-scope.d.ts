import type { ToolExecutionContext } from '../../types.js';
import { type createSandboxEnforcer } from './enforcer.js';
export type SearchPathGuard = (path: string) => boolean;
/** Per-invocation host binding. Model input and same-named context properties
 * cannot install a search policy or bypass an existing one. */
export declare function withSandboxSearchScope(context: ToolExecutionContext | undefined, enforcer: ReturnType<typeof createSandboxEnforcer>): ToolExecutionContext;
export declare function getSandboxSearchGuard(context?: ToolExecutionContext): SearchPathGuard | undefined;
