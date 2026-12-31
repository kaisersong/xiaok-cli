import type { ToolExecutionFact } from '../../types.js';
/** Host-only facts; caller must bind tool and invocation before retaining one. Failure is sticky. */
export declare function retainCommandResult(previous: ToolExecutionFact | undefined, fact: ToolExecutionFact): ToolExecutionFact;
export declare function commandResultVerdict(fact: ToolExecutionFact | undefined): boolean | undefined;
