import type { A2SnapshotV1, A2TimeStateV1 } from './types.js';
/** A data digest is an integrity value, never an authority or a producer proof. */
export declare function hashA2Data(value: unknown): string;
export declare function hashEvidenceManifest(value: unknown): string;
export declare function hashMandateProjection(value: unknown): string | null;
export declare function hashSemanticAssessment(value: unknown): string;
export declare function timeStates(snapshot: A2SnapshotV1): A2TimeStateV1;
export declare function coreSnapshot(value: unknown): unknown;
export declare function hashPreflightSnapshot(value: unknown): string;
export declare function hashEvaluationSnapshot(value: unknown): string;
