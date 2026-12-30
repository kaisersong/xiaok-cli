import type { ArtifactSummary, TaskResult } from '../../../shared/task-types';
import { filePathIdentity, normalizeClipboardFilePath } from './file-path';

// render_ui / a2ui removed in simplification Phase 1: legacy a2ui artifacts are shown as ordinary artifacts.
export function isInlineUiArtifact(_artifact: ArtifactSummary): boolean {
  return false;
}

export function inlineUiKey(artifact: ArtifactSummary): string {
  return JSON.stringify([artifact.sourceTaskId ?? '', artifact.artifactId]);
}

/** Presentation only: durable artifacts stay with the main-owned task result. */
export function separateInlineUiOutputs<T extends { filePath: string }>(result: TaskResult | null, files: T[]) {
  const inlineArtifacts = result?.artifacts.filter(isInlineUiArtifact) ?? [];
  const paths = new Set(inlineArtifacts.flatMap(artifact => artifact.filePath
    ? [filePathIdentity(normalizeClipboardFilePath(artifact.filePath))] : []));
  return {
    inlineArtifacts,
    result: result ? { ...result, artifacts: result.artifacts.filter(artifact => !isInlineUiArtifact(artifact)) } : null,
    generatedFiles: files.filter(file => !paths.has(filePathIdentity(normalizeClipboardFilePath(file.filePath)))),
  };
}
