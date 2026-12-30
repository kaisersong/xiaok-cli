import { hashA2Data, hashEvidenceManifest, hashEvaluationSnapshot, hashMandateProjection, hashPreflightSnapshot, hashSemanticAssessment, timeStates } from './hash.js';
import type * as T from './types.js';
export { hashA2Data, hashEvidenceManifest, hashEvaluationSnapshot, hashMandateProjection, hashPreflightSnapshot, hashSemanticAssessment, timeStates };
export declare function preflightAdmission(value: unknown): T.PreflightResult;
export declare function evaluateAdmission(value: unknown): T.AdmissionSuggestion | T.ShadowSuggestion;
export declare function classifySourceControl(value: unknown): T.SourceControlResult;
