import { type StructuralValidationResult } from '../../quality/artifact-structure.js';
import type { EvidenceEffect } from './completion-evidence.js';
type FileEffect = Exclude<EvidenceEffect, {
    kind: 'current-completion';
}>;
type FileResult = boolean | string | StructuralValidationResult;
export interface OriginalCompletionFileOptions {
    signal: AbortSignal;
    assertActive?(): void;
    trackPending(raw: Promise<unknown>, originalFileOperation?: object): void;
}
/** Physical fate only. No file path, DTO or caller verifier can mint membership. */
export declare function readOriginalCompletionFileOperation(raw: unknown, proof: unknown): Readonly<{
    waitKnown(): Promise<void>;
    assertKnown(): void;
}>;
/** Fixed original FS producer. No generic operation/callback registration. */
export declare function executeOriginalCompletionFileEffect(effect: FileEffect, options: OriginalCompletionFileOptions): Promise<FileResult>;
export {};
