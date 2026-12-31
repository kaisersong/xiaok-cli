import { mergeProtectedObservationClosures } from '../../ai/runtime/protected-observation-closure.js';
import { freezeCapturedData } from '../verification/captured-source-json.js';
import { parseNativeApprovalOwner } from './native-approval-owner.js';
function invalid() { throw Error('captured_task_declaration'); }
function object(value) { if (!value || typeof value !== 'object' || Array.isArray(value))
    invalid(); return value; }
const text = value => { if (typeof value !== 'string')
    invalid(); };
const bool = value => { if (typeof value !== 'boolean')
    invalid(); };
const number = value => { if (typeof value !== 'number' || !Number.isFinite(value))
    invalid(); };
const integer = value => { if (!Number.isSafeInteger(value) || Number(value) < 0)
    invalid(); };
const positive = value => { integer(value, ''); if (Number(value) < 1)
    invalid(); };
const array = (validate) => (value, path) => { if (!Array.isArray(value))
    invalid(); value.forEach((entry, index) => validate(entry, `${path}[${index}]`)); };
const optional = (validate) => (value, path) => { if (value !== undefined)
    validate(value, path); };
const enumeration = (...allowed) => value => { if (!allowed.includes(value))
    invalid(); };
const shape = (fields) => (value, path) => { const row = object(value); if (Object.keys(row).some(key => !Object.hasOwn(fields, key)))
    invalid(); for (const [key, validate] of Object.entries(fields))
    validate(row[key], `${path}.${key}`); };
const freeObject = value => { object(value); };
/** Pure fixed-schema aggregation; never reads a path or issues ownership. */
export function createCapturedTaskDeclarationAccumulator() {
    const contexts = [], executionScopeDeclarations = [];
    const references = [], executionScopes = [], multiAgentPreparations = [], protectedObservationClosures = [];
    const ref = (namespace) => (value, path) => { if (typeof value !== 'string' || !value || /[\x00-\x1f\x7f]/.test(value))
        invalid(); references.push({ namespace, relation: path, id: value }); };
    const role = enumeration('customer_material', 'product_material', 'template_material', 'unknown'), parseStatus = enumeration('pending', 'parsed', 'unsupported', 'failed');
    const planStep = shape({ id: ref('plan-step'), label: text, status: enumeration('planned', 'running', 'completed', 'blocked', 'failed') });
    const material = shape({ materialId: ref('material'), originalName: text, role, parseStatus, parseSummary: optional(text) });
    const understanding = shape({ goal: text, deliverable: text, taskType: enumeration('sales_deck', 'unknown'), audience: text, inputs: array(shape({ materialId: ref('material'), name: text, role, parseStatus, parseSummary: optional(text) })), missingInfo: array(text), assumptions: array(text), riskLevel: enumeration('low', 'medium', 'high'), suggestedPlan: array(planStep), nextAction: text });
    const artifact = shape({ artifactId: ref('artifact'), sourceTaskId: optional(ref('task')), kind: enumeration('pptx', 'pdf', 'docx', 'xlsx', 'html', 'image', 'text', 'a2ui', 'other'), title: text, createdAt: text, previewAvailable: bool, filePath: optional(text), mimeType: optional(text), sizeBytes: optional(integer), sourceMaterialIds: optional(array(ref('material'))), creator: optional(text) });
    const result = shape({ summary: text, artifacts: array(artifact), structuredOutput: optional(freeObject), assumptions: optional(array(text)), nextSteps: optional(array(text)), degraded: optional(bool) });
    const nativeOwner = (value, path) => { const owner = parseNativeApprovalOwner(value); ref('session')(owner.taskSessionId, path + '.taskSessionId'); ref('codex-native-session')(owner.nativeSessionId, path + '.nativeSessionId'); ref('codex-native-thread')(owner.nativeThreadId, path + '.nativeThreadId'); ref('codex-native-turn')(owner.nativeTurnId, path + '.nativeTurnId'); ref('codex-native-approval')(owner.approvalToken, path + '.approvalToken'); };
    const questionShape = shape({ questionId: ref('question'), taskId: ref('task'), kind: enumeration('confirm_understanding', 'missing_material', 'material_role_correction', 'assumption_approval', 'freeform'), prompt: text, choices: optional(array(shape({ id: ref('choice'), label: text }))), expectedAttachments: optional(array(role)), staleAfterEventId: optional(ref('event')), owner: optional(nativeOwner) });
    const question = (value, path) => { questionShape(value, path); const row = object(value); if (row.owner !== undefined && parseNativeApprovalOwner(row.owner).approvalToken !== row.questionId)
        invalid(); };
    const salvage = shape({ summary: array(text), reason: optional(text) });
    const eventShapes = {
        execution_health: { state: enumeration('running', 'waiting', 'recovering', 'cleanup_pending') }, task_started: { taskId: ref('task') }, task_execution_started: { taskId: ref('task') }, task_terminal: { status: enumeration('completed', 'failed', 'cancelled') }, understanding_updated: { understanding }, plan_updated: { plan: array(planStep) }, progress: { message: text, stage: optional(text), eventId: ref('event') }, assistant_delta: { delta: text, eventId: ref('event') }, needs_user: { question }, question_resolved: { questionId: ref('question'), answerText: optional(text) }, task_cancelled: { taskId: ref('task'), reason: text, partialText: optional(text) }, result: { result }, artifact_recorded: { artifactId: ref('artifact'), kind: text, label: text, filePath: text, previewAvailable: bool, turnId: ref('artifact-turn'), creator: optional(text), mimeType: optional(text) }, salvage: { salvage }, error: { message: text }, canvas_tool_call: { toolName: text, input: () => { }, toolUseId: ref('tool-use'), eventId: ref('event'), ts: optional(number), displayInputSummary: optional(text) }, canvas_tool_result: { toolName: text, toolUseId: ref('tool-use'), ok: bool, response: text, eventId: ref('event'), ts: optional(number) }, canvas_file_changed: { filePath: text, change: enumeration('add', 'change', 'unlink'), eventId: ref('event') }, progress_plan_reported: { steps: array(planStep) }, usage_recorded: { inputTokens: integer, outputTokens: integer }, goal_tool_fact: { invocationId: ref('invocation'), toolName: text, factKind: enumeration('command_result', 'file_mutation'), exitCode: optional(value => { if (value !== null && (!Number.isSafeInteger(value)))
                invalid(); }), normalizedFilePaths: optional(array(text)) }, goal_tool_finished: { invocationId: ref('invocation'), toolName: text, ok: bool },
    };
    const event = (value, path) => { const row = object(value); if (typeof row.type !== 'string' || !Object.hasOwn(eventShapes, row.type))
        invalid(); if (row.type === 'canvas_tool_call' && !Object.hasOwn(row, 'input'))
        invalid(); shape({ type: enumeration(row.type), ...eventShapes[row.type] })(value, path); };
    const contextShape = shape({ threadId: optional(ref('thread')), taskIds: array(ref('task')), loadedTaskIds: array(ref('task')), skipped: array(shape({ taskId: ref('task'), reason: enumeration('missing', 'invalid', 'non_terminal', 'self', 'too_old', 'unsettled', 'before_unsettled') })) });
    const context = (value, path) => { contextShape(value, path); contexts.push(structuredClone(value)); };
    const target = shape({ workspaceId: ref('workspace'), nodeId: ref('workspace-node'), placeholderId: optional(ref('workspace-placeholder')), sourceArtifactVersionId: optional(ref('artifact-version')), generationRequestId: ref('generation-request'), leaseId: ref('workspace-lease'), expectedStructureRevision: integer, requestedKind: enumeration('image', 'html', 'markdown', 'slides'), width: optional(number), height: optional(number), referenceVersionIds: array(ref('artifact-version')) });
    const scope = (value, path) => { const begin = references.length, row = object(value); if (row.kind === 'goal_turn')
        shape({ kind: enumeration('goal_turn'), origin: enumeration('user', 'continuation'), goalId: ref('goal'), epoch: positive, goalTurnId: ref('goal-turn'), threadId: ref('thread') })(value, path);
    else if (row.kind === 'artifact_workspace_generation')
        shape({ kind: enumeration('artifact_workspace_generation'), generationRequestId: ref('generation-request'), leaseId: ref('workspace-lease'), target: optional(target) })(value, path);
    else
        invalid(); const captured = structuredClone(value); executionScopes.push(captured); executionScopeDeclarations.push({ path, scope: captured }); for (const reference of references.slice(begin)) {
        reference.scopePath = path;
        reference.executionScope = captured;
    } };
    const preparation = (value, path) => { shape({ groupId: ref('group'), rootEpoch: positive, rootTurnId: ref('root-turn'), preparationId: ref('preparation'), bootId: ref('boot') })(value, path); multiAgentPreparations.push(structuredClone(value)); };
    const stage = enumeration('flush', 'snapshot', 'verify', 'settle', 'cleanup');
    const delivery = shape({ version: enumeration(1), revision: positive, status: enumeration('checking', 'passed', 'failed', 'unknown'), stage, verification: enumeration('pending', 'passed', 'failed'), hostSettlement: enumeration('pending', 'committed', 'unknown'), readerCleanup: enumeration('none', 'pending', 'settled'), storeCleanup: enumeration('none', 'pending', 'settled'), startedAt: integer, deadlineAt: integer, decisionAt: optional(integer), finishedAt: optional(integer), hostTerminalStatus: optional(enumeration('completed', 'failed')), guardFailure: optional(shape({ code: enumeration('delivery_timeout', 'snapshot_read_failed', 'snapshot_write_failed', 'verifier_start_failed', 'verifier_crashed', 'verifier_protocol_error', 'verifier_internal_error', 'verifier_capacity', 'validation_limit', 'deliverables_incomplete', 'artifact_evidence_failed', 'app_shutdown', 'recovery_unconfirmed', 'settlement_unconfirmed'), stage, needsExplicitFollowup: enumeration(true) })) });
    const fields = { taskId: ref('task'), sessionId: ref('session'), status: enumeration('understanding', 'running', 'waiting_user', 'completed', 'failed', 'cancelled'), prompt: text, materials: array(material), events: array(event), createdAt: integer, updatedAt: integer, understanding: optional(understanding), result: optional(result), salvage: optional(salvage), context: optional(context), executionScope: optional(scope), multiAgentPreparation: optional(preparation), hostDelivery: optional(delivery), usage: optional(shape({ inputTokens: integer, outputTokens: integer, known: bool })), executionProtected: optional(enumeration(true)), protectedObservationClosure: optional(value => { const closure = mergeProtectedObservationClosures(undefined, value); if (closure)
            protectedObservationClosures.push(closure); }) };
    return {
        capture(value, path) { const row = object(value); for (const [key, value] of Object.entries(row)) {
            if (!Object.hasOwn(fields, key))
                invalid();
            fields[key](value, `${path}.${key}`);
        } },
        finish(taskId, sessionIdentities) { return freezeCapturedData({ kind: 'captured-task-declarations', taskId, sessionIdentities: [...sessionIdentities], references, contexts, executionScopes, executionScopeDeclarations, multiAgentPreparations, protectedObservationClosures }); },
    };
}
