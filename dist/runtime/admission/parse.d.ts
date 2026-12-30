import type * as T from './types.js';
export declare function invalid(): never;
type RecordData = Record<string, unknown>;
export declare function fields(value: unknown, required: readonly string[], optional?: readonly string[]): asserts value is RecordData;
export declare function instantMs(value: string): number;
/** Data rejection never observes or declares SDK tails drained. */
export declare function parseA2Snapshot(raw: unknown): T.A2SnapshotV1;
export declare function parseEvidenceManifest(raw: unknown): T.FrozenEvidenceManifest;
export declare function parseMandateProjection(raw: unknown): T.A2MandateProjectionV1;
export declare function parseSemanticAssessment(raw: unknown): T.FrozenSemanticAssessment;
export declare function parseSourceControl(raw: unknown): T.SourceControlInputV1;
export {};
