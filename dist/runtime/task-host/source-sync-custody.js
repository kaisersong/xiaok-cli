/** Internal custody plumbing. This context confers no filesystem permission,
 * Native membership, writer readiness or task receipt. */
const get = WeakMap.prototype.get, set = WeakMap.prototype.set, has = WeakMap.prototype.has, apply = Reflect.apply;
const create = Object.create, freeze = Object.freeze;
const owners = new WeakMap(), contexts = new WeakMap();
export function registerSourceSyncCustodyOwner(owner, consumer) {
    if (apply(has, owners, [owner]))
        throw Error('SOURCE_SYNC_OWNER_ALREADY_REGISTERED');
    apply(set, owners, [owner, consumer]);
}
export function createSourceSyncCustodyContext(owner, key) {
    if (!apply(has, owners, [owner]))
        throw Error('SOURCE_SYNC_OWNER_REQUIRED');
    const context = freeze(create(null));
    apply(set, contexts, [context, { owner, key }]);
    return context;
}
export function assertSourceSyncCustodyContext(context) {
    if (!context || typeof context !== 'object' || !apply(has, contexts, [context]))
        throw Error('SOURCE_SYNC_CONTEXT_REQUIRED');
}
const currentNoop = () => undefined;
export function assertSourceSyncCustodyCurrent(context) {
    invokeSourceSyncSdk(context, 'current', currentNoop, []);
}
export function invokeSourceSyncSdk(context, kind, method, args, receiver) {
    const record = context && typeof context === 'object' ? apply(get, contexts, [context]) : undefined;
    if (!record)
        throw Error('SOURCE_SYNC_CONTEXT_REQUIRED');
    const consumer = apply(get, owners, [record.owner]);
    if (!consumer)
        throw Error('SOURCE_SYNC_OWNER_REQUIRED');
    // The actual Store rechecks its private key before consulting any arguments.
    return consumer(record.key, kind, method, args, receiver);
}
