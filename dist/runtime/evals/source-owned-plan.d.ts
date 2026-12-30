export interface SourceFact {
    id: string;
    text: string;
    chapter?: string;
    kind?: string;
}
/** Reject a transport-successful but incomplete or internally inconsistent audit. */
export declare function validateSourceAudit(verdict: any, rubric: any): void;
/** Contiguous, complete source groups; no model decides which facts survive. */
export declare function groupSourceFacts(facts: SourceFact[], count: number): SourceFact[][];
/** Experimental immutable source binding. The planner never supplies body facts. */
export declare function bindSourceOwnedPlan(template: any, facts: SourceFact[], plan: any): any;
