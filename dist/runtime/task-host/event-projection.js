import { isModelTextRepetitionError } from '../../ai/runtime/model-text-repetition.js';
import { formatTaskToolResultResponse } from './tool-result-response.js';
import { parseNativeApprovalOwner } from './native-approval-owner.js';
export function projectRuntimeEventToDesktopEvent(input) {
    const { event, taskId } = input;
    if (event.type === 'ui_preview')
        return { type: 'ui_preview', turnId: event.turnId, toolUseId: event.toolUseId, preview: event.preview };
    if (event.type === 'execution_health')
        return { type: 'execution_health', state: event.state };
    if (event.type === 'turn_started') {
        return { type: 'task_started', taskId };
    }
    if (event.type === 'intent_created') {
        return input.understanding
            ? { type: 'understanding_updated', understanding: input.understanding }
            : {
                type: 'progress',
                eventId: `${event.turnId}:${event.intentId}:created`,
                message: `已识别任务：${event.deliverable}`,
                stage: 'intent',
            };
    }
    if (event.type === 'stage_activated') {
        return {
            type: 'plan_updated',
            plan: [{
                    id: event.stageId,
                    label: event.label,
                    status: 'running',
                }],
        };
    }
    if (event.type === 'step_activated') {
        return {
            type: 'progress',
            eventId: `${event.turnId}:${event.stepId}:activated`,
            message: `正在执行步骤 ${event.stepId}`,
            stage: 'step',
        };
    }
    if (event.type === 'breadcrumb_emitted') {
        return {
            type: 'progress',
            eventId: `${event.turnId}:${event.stepId}:breadcrumb`,
            message: event.message,
            stage: event.status,
        };
    }
    if (event.type === 'assistant_delta') {
        return {
            type: 'assistant_delta',
            eventId: `${event.turnId}:${event.stepId}:assistant:${event.delta.length}`,
            delta: event.delta,
        };
    }
    if (event.type === 'approval_resolved')
        return { type: 'question_resolved', questionId: event.approvalId };
    if (event.type === 'approval_required') {
        const descriptor = Object.getOwnPropertyDescriptor(event, 'owner');
        if (descriptor && !('value' in descriptor))
            throw Error('native_approval_owner_invalid');
        const owner = descriptor?.value === undefined ? undefined : parseNativeApprovalOwner(descriptor.value);
        if (owner && (owner.taskSessionId !== event.sessionId || owner.approvalToken !== event.approvalId))
            throw Error('native_approval_owner_mismatch');
        return {
            type: 'needs_user',
            question: {
                questionId: event.approvalId,
                taskId,
                kind: 'assumption_approval',
                prompt: event.prompt ?? '需要用户确认后继续。',
                choices: event.choices ?? [
                    { id: 'approve', label: '继续' },
                    { id: 'deny', label: '暂停' },
                ],
                ...(owner ? { owner } : {}),
            },
        };
    }
    if (event.type === 'artifact_recorded') {
        const kind = normalizeArtifactKind(event.kind);
        return {
            type: 'artifact_recorded',
            artifactId: event.artifactId,
            kind,
            label: event.label,
            filePath: event.path ?? '',
            previewAvailable: isPreviewableArtifactKind(kind),
            turnId: event.turnId,
            creator: event.creator ?? 'agent',
            ...(event.mimeType ? { mimeType: event.mimeType } : {}),
        };
    }
    if (event.type === 'receipt_emitted') {
        const result = resultFromReceipt(event.note, event.turnId);
        return {
            type: 'result',
            result,
        };
    }
    if (event.type === 'salvage_emitted') {
        return {
            type: 'salvage',
            salvage: {
                summary: [...event.summary],
                reason: event.reason,
            },
        };
    }
    if (event.type === 'tool_started' || event.type === 'pre_tool_use') {
        const toolName = event.toolName;
        if (event.type === 'pre_tool_use' && toolName === 'render_ui')
            return null;
        const toolInput = event.toolInput;
        return {
            type: 'progress',
            eventId: `${event.turnId}:tool:${toolName}:${Date.now()}`,
            message: `🔧 ${toolName}${toolInput?.path ? `: ${String(toolInput.path).slice(0, 50)}` : ''}`,
            stage: 'tool',
        };
    }
    if (event.type === 'tool_finished' || event.type === 'post_tool_use') {
        const toolName = event.toolName;
        if (event.type === 'post_tool_use' && event.toolName === 'render_ui') {
            const artifact = artifactFromToolResponse(event.toolUseId, event.turnId, event.toolResponse);
            if (artifact)
                return artifact;
        }
        const ok = event.type === 'tool_finished' ? event.ok : true;
        return {
            type: 'progress',
            eventId: `${event.turnId}:tool-done:${toolName}:${Date.now()}`,
            message: ok ? `✓ ${toolName} 完成` : `✗ ${toolName} 失败`,
            stage: ok ? 'completed' : 'failed',
        };
    }
    if (event.type === 'post_tool_use_failure') {
        return {
            type: 'progress',
            eventId: `${event.turnId}:tool-fail:${event.toolName}:${Date.now()}`,
            message: `✗ ${event.toolName}: ${summarizeToolFailure(event.error)}`,
            stage: 'failed',
        };
    }
    if (event.type === 'progress_plan_reported') {
        return {
            type: 'progress_plan_reported',
            steps: event.steps,
        };
    }
    if (event.type === 'turn_aborted') {
        return {
            type: 'task_cancelled',
            taskId,
            reason: 'user_aborted',
            ...(event.partialText ? { partialText: event.partialText } : {}),
        };
    }
    if (event.type === 'turn_stop') {
        return null;
    }
    if (event.type === 'turn_failed') {
        return {
            type: 'error',
            message: event.error.message,
            ...(isModelTextRepetitionError(event.error)
                ? { retryable: false, code: 'MODEL_TEXT_REPETITION_DETECTED' } : {}),
        };
    }
    return null;
}
export function projectRuntimeEventsToDesktopEvents(input) {
    const projected = [];
    for (const event of input.events) {
        const desktopEvent = projectRuntimeEventToDesktopEvent({
            taskId: input.taskId,
            event,
            understanding: input.understanding,
        });
        if (desktopEvent) {
            projected.push(desktopEvent);
        }
        // Canvas events: emit alongside existing progress events (not replacing them)
        const canvasEvents = projectRuntimeEventToCanvasEvents(event);
        projected.push(...canvasEvents);
        projected.push(...projectRuntimeEventToInternalEvents(event));
    }
    return projected;
}
function projectRuntimeEventToInternalEvents(event) {
    if (event.type === 'tool_execution_fact') {
        return [{
                type: 'goal_tool_fact',
                invocationId: event.invocationId,
                toolName: event.toolName,
                factKind: event.factKind,
                ...(event.exitCode !== undefined ? { exitCode: event.exitCode } : {}),
                ...(event.normalizedFilePaths ? { normalizedFilePaths: event.normalizedFilePaths } : {}),
            }];
    }
    if (event.type === 'tool_finished' && event.invocationId) {
        return [{
                type: 'goal_tool_finished',
                invocationId: event.invocationId,
                toolName: event.toolName,
                ok: event.ok,
            }];
    }
    return [];
}
/**
 * Extract canvas-specific structured events from runtime events.
 * These are emitted in addition to the existing progress events (backward compatible).
 */
// Preserve redaction for legacy render_ui events after removing the a2ui runtime.
function formatA2UIBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0)
        return '0 B';
    if (bytes < 1024)
        return `${bytes} B`;
    if (bytes < 1024 * 1024)
        return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function summarizeRenderUiInput(input) {
    const record = input != null && typeof input === 'object' && !Array.isArray(input)
        ? input
        : {};
    const title = typeof record.title === 'string' && record.title.trim()
        ? record.title.trim()
        : 'Untitled UI';
    const sectionCount = Array.isArray(record.sections) ? record.sections.length : 0;
    const payloadBytes = new TextEncoder().encode(JSON.stringify({
        title: record.title,
        sections: record.sections,
        data: record.data,
    })).length;
    const sectionLabel = sectionCount === 1 ? 'section' : 'sections';
    return {
        title,
        sectionCount,
        payloadBytes,
        summary: `[A2UI] ${title} - ${sectionCount} ${sectionLabel}, ${formatA2UIBytes(payloadBytes)}`,
    };
}
function projectRuntimeEventToCanvasEvents(event) {
    if (event.type === 'pre_tool_use') {
        const display = event.toolName === 'render_ui' ? summarizeRenderUiInput(event.toolInput) : null;
        return [{
                type: 'canvas_tool_call',
                toolName: event.toolName,
                input: display
                    ? { title: display.title, sectionCount: display.sectionCount, payloadBytes: display.payloadBytes, redacted: true }
                    : event.toolInput,
                toolUseId: event.toolUseId,
                eventId: `${event.turnId}:canvas:${event.toolUseId}:call`,
                ts: Date.now(),
                ...(display ? { displayInputSummary: display.summary } : {}),
            }];
    }
    if (event.type === 'post_tool_use') {
        const responseStr = formatTaskToolResultResponse(event.toolName, event.toolResponse);
        return [{
                type: 'canvas_tool_result',
                toolName: event.toolName,
                toolUseId: event.toolUseId,
                ok: true,
                response: responseStr,
                eventId: `${event.turnId}:canvas:${event.toolUseId}:result`,
                ts: Date.now(),
            }];
    }
    if (event.type === 'post_tool_use_failure') {
        return [{
                type: 'canvas_tool_result',
                toolName: event.toolName,
                toolUseId: event.toolUseId,
                ok: false,
                response: event.error.slice(0, 10000),
                eventId: `${event.turnId}:canvas:${event.toolUseId}:failure`,
                ts: Date.now(),
            }];
    }
    if (event.type === 'file_changed') {
        return [{
                type: 'canvas_file_changed',
                filePath: event.filePath,
                change: event.event,
                eventId: `canvas:file:${event.filePath}:${event.event}`,
            }];
    }
    return [];
}
// Recognize legacy a2ui artifacts without restoring the a2ui renderer.
const LEGACY_A2UI_MIME_TYPE = 'application/vnd.xiaok.a2ui+json';
function isLegacyA2UIMimeType(value) {
    return typeof value === 'string' && value.toLowerCase().split(';')[0]?.trim() === LEGACY_A2UI_MIME_TYPE;
}
function normalizeArtifactKind(kind) {
    const normalized = kind.toLowerCase();
    if (normalized === 'pptx')
        return 'pptx';
    if (normalized === 'pdf')
        return 'pdf';
    if (normalized === 'docx')
        return 'docx';
    if (normalized === 'xlsx')
        return 'xlsx';
    if (normalized === 'html')
        return 'html';
    if (normalized === 'a2ui')
        return 'a2ui';
    if (normalized === 'image' || normalized === 'png' || normalized === 'jpg' || normalized === 'jpeg')
        return 'image';
    if (normalized === 'text' || normalized === 'markdown' || normalized === 'md')
        return 'text';
    return 'other';
}
function artifactFromToolResponse(toolUseId, turnId, response) {
    const parsed = typeof response === 'string' ? parseJsonObject(response) : response;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
        return null;
    const record = parsed;
    if (record.ok !== true)
        return null;
    const mimeType = typeof record.mimeType === 'string' ? record.mimeType : '';
    const filePath = typeof record.artifactPath === 'string' && record.artifactPath.trim()
        ? record.artifactPath.trim()
        : typeof record.output_path === 'string' ? record.output_path.trim() : '';
    if (!filePath)
        return null;
    const declaredKind = typeof record.kind === 'string' ? record.kind : '';
    const kind = isLegacyA2UIMimeType(mimeType)
        ? 'a2ui'
        : mimeType === 'text/markdown'
            ? 'text'
            : mimeType === 'text/html'
                ? 'html'
                : mimeType.startsWith('image/')
                    ? 'image'
                    : mimeType.includes('xiaok.slides')
                        ? 'other'
                        : normalizeArtifactKind(declaredKind);
    const label = typeof record.title === 'string' && record.title.trim()
        ? record.title.trim()
        : filePath.split(/[\\/]/).pop() || 'Artifact';
    return {
        type: 'artifact_recorded',
        artifactId: typeof record.artifactId === 'string' && record.artifactId.trim()
            ? record.artifactId.trim()
            : `artifact_${toolUseId}`,
        kind,
        label,
        filePath,
        previewAvailable: true,
        turnId,
        creator: typeof record.creator === 'string' && record.creator.trim()
            ? record.creator.trim()
            : 'agent',
        mimeType: mimeType || (kind === 'a2ui' ? LEGACY_A2UI_MIME_TYPE : undefined),
    };
}
function parseJsonObject(value) {
    try {
        const parsed = JSON.parse(value);
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
            ? parsed
            : null;
    }
    catch {
        return null;
    }
}
// Desktop tools serialise failures as JSON, so slicing the raw error dumps a
// truncated payload into the user-visible progress stream.
function summarizeToolFailure(error) {
    const trimmed = error.trimStart();
    if (trimmed.startsWith('{')) {
        const payload = parseJsonObject(trimmed);
        if (payload) {
            for (const key of ['error', 'code', 'message', 'reason']) {
                const value = payload[key];
                if (typeof value === 'string' && value.trim())
                    return value.slice(0, 100);
            }
            const errors = payload.errors;
            if (Array.isArray(errors)) {
                const first = errors.find(entry => typeof entry === 'string' && entry.trim());
                if (typeof first === 'string')
                    return first.slice(0, 100);
            }
        }
    }
    return error.slice(0, 100);
}
function resultFromReceipt(note, turnId) {
    const parsed = parseJsonObject(note);
    const output = parsed && isRecord(parsed.output) ? parsed.output : parsed;
    if (!output) {
        return { summary: note, artifacts: [] };
    }
    const summary = readReceiptSummary(output, note);
    return {
        summary,
        structuredOutput: parsed && isRecord(parsed.reviewDecision) ? parsed : output,
        artifacts: artifactSummariesFromReceipt(output.artifacts, turnId),
    };
}
function artifactSummariesFromReceipt(value, turnId) {
    if (!Array.isArray(value)) {
        return [];
    }
    return value.flatMap((artifact, index) => {
        if (!isRecord(artifact)) {
            return [];
        }
        const filePath = readString(artifact.path) || readString(artifact.filePath);
        if (!filePath) {
            return [];
        }
        const kind = normalizeArtifactKind(readString(artifact.kind) || readString(artifact.type));
        const title = readString(artifact.label)
            || readString(artifact.title)
            || readString(artifact.filename)
            || filePath.split(/[\\/]/).pop()
            || `artifact-${index + 1}`;
        return [{
                artifactId: readString(artifact.artifactId) || `receipt_${turnId}_${index}`,
                kind,
                title,
                createdAt: turnId,
                previewAvailable: isPreviewableArtifactKind(kind),
                filePath,
                creator: readString(artifact.creator) || 'agent',
            }];
    });
}
function readReceiptSummary(output, note) {
    return readString(output.summary)
        || readString(output.analysis)
        || readString(output.message)
        || truncateReceiptNote(note);
}
function truncateReceiptNote(note) {
    const trimmed = note.trim();
    return trimmed.length <= 1000 ? trimmed : `${trimmed.slice(0, 1000)}...`;
}
function isPreviewableArtifactKind(kind) {
    return kind === 'html' || kind === 'image' || kind === 'text' || kind === 'a2ui';
}
function readString(value) {
    return typeof value === 'string' ? value.trim() : '';
}
function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
export function planStepFromStage(id, label) {
    return { id, label, status: 'running' };
}
