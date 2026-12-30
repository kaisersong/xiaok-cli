import { isAuthorizedDelegatedObservationHandoff } from './delegated-session-owner.js';
import { AsyncLocalStorage } from 'node:async_hooks';
import { createTransportAuthorizationError } from './transport-lease.js';
function authorizationFailure(reason) {
    const error = createTransportAuthorizationError();
    error.message += `:${reason}`;
    return error;
}
const executionOwner = new AsyncLocalStorage();
const executionOwnerRows = new WeakMap();
function currentExecutionOwner() {
    const token = executionOwner.getStore();
    if (!token)
        return undefined;
    const row = executionOwnerRows.get(token);
    if (!row)
        throw authorizationFailure('SOL_PI_DISCLOSURE_OWNER_MISMATCH');
    return row.owner;
}
/** Wrap the entire awaited run/iterator consumption, not just iterator creation. */
export function withObservationExecutionOwner(owner, operation) {
    const inherited = currentExecutionOwner();
    if (inherited && inherited !== owner && inherited.hasDependencies()
        && (!owner || !isAuthorizedDelegatedObservationHandoff(inherited, owner))) {
        throw authorizationFailure('SOL_PI_PROTECTED_HANDOFF_NOT_READY');
    }
    // Preserve the same original owner privately. Node 22 Promise metadata
    // must not expose its callable/resource graph to Source SDK inventory.
    const token = Object.freeze(Object.create(null));
    executionOwnerRows.set(token, Object.freeze({ owner }));
    return executionOwner.run(token, operation);
}
export function hasObservationExecutionOwner() { return currentExecutionOwner() !== undefined; }
export function resolveObservationProviderDisclosure(explicit) {
    const owner = currentExecutionOwner();
    if (!owner)
        return explicit;
    if (explicit !== undefined) {
        if (explicit === null || typeof explicit !== 'object' || !owner.ownsDisclosure(explicit)) {
            throw authorizationFailure('SOL_PI_DISCLOSURE_OWNER_MISMATCH');
        }
        return explicit;
    }
    return owner.prepareProviderDisclosure();
}
