import { observeInstalledCompletion } from '../verification/installed-completion-observation.js';
import { executeOriginalCompletionFileEffect } from './original-completion-file-io.js';
import { completionEvidenceFlow, } from './completion-evidence.js';
export function throwEvidenceAbort(signal) {
    if (signal.aborted)
        throw signal.reason ?? new DOMException('Aborted', 'AbortError');
}
export function assertEvidenceActive(options) {
    throwEvidenceAbort(options.signal);
    options.assertActive?.();
    throwEvidenceAbort(options.signal);
}
export async function validateCompletionEvidenceAsync(input, options) {
    assertEvidenceActive(options);
    const flow = completionEvidenceFlow(input);
    let step = flow.next();
    while (!step.done) {
        assertEvidenceActive(options);
        let value;
        try {
            value = await executeEffect(step.value, options);
        }
        catch (error) {
            // Cancellation must not enter the ordinary missing-file/fail-open catches.
            assertEvidenceActive(options);
            step = flow.throw(error);
            continue;
        }
        assertEvidenceActive(options);
        step = flow.next(value);
    }
    assertEvidenceActive(options);
    return step.value;
}
async function executeEffect(effect, options) {
    switch (effect.kind) {
        case 'current-completion':
            return raw(observeInstalledCompletion(effect.owner, options.signal), options);
        case 'lstat': {
            const symbolic = await executeOriginalCompletionFileEffect(effect, options);
            return { isSymbolicLink: () => symbolic === true };
        }
        case 'exists':
        case 'realpath':
        case 'structure':
            return executeOriginalCompletionFileEffect(effect, options);
    }
}
function raw(promise, options) {
    options.trackPending(promise);
    return promise;
}
