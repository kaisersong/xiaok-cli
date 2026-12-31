import { getSearchScope, withSearchScope } from '../../ai/tools/search-scope-context.js';
import { inheritNativeReadonlyExecutionContext, isNativeReadonlyExecutionContext } from '../../ai/tools/native-readonly-context.js';
import { isReadonlySandboxEnforcer } from './enforcer.js';
const scopes = new WeakMap();
/** Per-invocation host binding. Model input and same-named context properties
 * cannot install a search policy or bypass an existing one. */
export function withSandboxSearchScope(context, enforcer) {
    let derived = context
        ? Object.create(Object.getPrototypeOf(context), Object.getOwnPropertyDescriptors(context)) : {};
    const originalScope = getSearchScope(context);
    if (originalScope)
        derived = withSearchScope(derived, originalScope);
    inheritNativeReadonlyExecutionContext(context, derived);
    const readonly = isNativeReadonlyExecutionContext(context);
    scopes.set(derived, path => {
        context?.signal?.throwIfAborted();
        context?.assertPermissionApproval?.();
        // Recheck after every worker await, before invoking possibly changed code.
        if (readonly && !isReadonlySandboxEnforcer(enforcer))
            throw Error('native_readonly_sandbox_changed');
        return enforcer.enforceFile(path).allowed;
    });
    if (context && Object.isFrozen(context))
        Object.freeze(derived);
    return derived;
}
export function getSandboxSearchGuard(context) {
    return context && scopes.get(context);
}
