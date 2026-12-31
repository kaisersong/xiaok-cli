export interface DecisionArtifact {
    mode: 'analysis' | 'report';
    items: Array<{
        id: string;
        source: string;
        risk: string;
    }>;
}
/** Pilot output gate shared by the actual generation exit and regression tests. */
export declare function validateDecisionArtifact(value: any, facts: Array<{
    id: string;
    text: string;
}>, mode: string): DecisionArtifact;
export declare function renderDecisionArtifact(value: DecisionArtifact): string;
