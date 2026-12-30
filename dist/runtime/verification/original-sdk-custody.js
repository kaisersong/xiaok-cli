import { types } from 'node:util';
import { retainSourceErrorTails } from './source-error-tails.js';
import { createIntrinsicSet, appendIntrinsic } from './intrinsic-async-collection.js';
import { assertStandardIpcPromise } from './native-ipc-promise.js';
const NativeWeakMap = WeakMap, NativeWeakSet = WeakSet;
const NativePromise = Promise, nativeThen = Promise.prototype.then, apply = Reflect.apply, define = Object.defineProperty, create = Object.create, freeze = Object.freeze;
const prototype = Object.getPrototypeOf;
const descriptor = Object.getOwnPropertyDescriptor, keys = Reflect.ownKeys, own = Object.hasOwn, isProxy = types.isProxy, isPromise = types.isPromise, isMap = types.isMap, isSet = types.isSet, isError = types.isNativeError;
const add = WeakSet.prototype.add, has = WeakSet.prototype.has, remove = WeakSet.prototype.delete, weakGet = WeakMap.prototype.get, weakSet = WeakMap.prototype.set;
const mapEntries = Map.prototype.entries, mapNext = Object.getPrototypeOf(new Map().entries()).next, setValues = Set.prototype.values, setNext = Object.getPrototypeOf(new Set().values()).next;
const stack = descriptor(new Error(), 'stack'), members = new NativeWeakSet();
const unconfirmed = () => Error('ROOM_TURN_SOURCE_SDK_UNCONFIRMED');
export function assertRoomTurnCustody(value) {
    if (!value || typeof value !== 'object' || !apply(has, members, [value]))
        throw unconfirmed();
}
/** Original composition bookkeeping only. Resource scanning inventories visible
 * slots; fixed body settlement does not certify hidden Native algorithms. */
export function createRoomTurnCustody() {
    const retained = createIntrinsicSet(), observed = new NativeWeakSet(), scanning = new NativeWeakSet(), unknown = createIntrinsicSet();
    const resources = new NativeWeakMap(), heldResources = createIntrinsicSet();
    const roots = createIntrinsicSet(), tails = createIntrinsicSet(), waiters = createIntrinsicSet();
    let sealed = false, failed = false, failure, closing;
    const internal = (raw) => {
        define(raw, 'constructor', { __proto__: null, value: NativePromise });
        return raw;
    };
    const notify = () => {
        const rows = waiters.snapshot();
        for (let i = 0; i < rows.length; i++)
            rows[i]();
    };
    const fail = (error) => {
        if (!failed) {
            failed = true;
            failure = error;
        }
    };
    const opaque = (raw) => {
        retained.add(raw);
        unknown.add(raw);
        fail(unconfirmed());
    };
    function local() {
        if (failed)
            throw failure;
        if (sealed)
            throw Error('ROOM_TURN_SOURCE_CLOSED');
    }
    function inventory(value) {
        retainSourceErrorTails(value, (raw, kind) => {
            if (kind === 'unknown')
                opaque(raw);
            if (isPromise(raw) && !isProxy(raw))
                retain(raw);
        });
    }
    function promiseChildren(raw) {
        if (apply(has, scanning, [raw]))
            return;
        apply(add, scanning, [raw]);
        try {
            const names = keys(raw);
            for (let i = 0; i < names.length; i++) {
                const key = names[i], row = descriptor(raw, key);
                if (key === 'constructor' && row && own(row, 'value') && row.value === NativePromise)
                    continue;
                if (!row || !own(row, 'value'))
                    opaque(raw);
                else
                    inventory(row.value);
            }
        }
        finally {
            apply(remove, scanning, [raw]);
        }
    }
    // A Response is an owned resource, not a plain DTO. Traverse its visible own
    // graph (also Native container slots) without invoking accessors. Do not skip
    // an entire Symbol(state), function, stream or HeadersList node by its name.
    function resourceInventory(root, strictProxyGraph = false) {
        const seen = createIntrinsicSet(), work = [];
        let nodes = 0;
        const push = (value, depth) => {
            if (value !== null && (typeof value === 'object' || typeof value === 'function')) {
                if (work.length >= 65536 || depth > 128) {
                    opaque(value);
                    return;
                }
                appendIntrinsic(work, { value, depth });
            }
        };
        const reflect = (fn, args, node) => {
            const reservation = create(null);
            roots.add(reservation);
            try {
                const raw = apply(fn, undefined, args);
                define(reservation, 'raw', { __proto__: null, value: raw });
                return { ok: true, value: raw };
            }
            catch (error) {
                define(reservation, 'failure', { __proto__: null, value: error });
                fail(error);
                inventory(error);
                opaque(node);
                return { ok: false };
            }
            finally {
                roots.delete(reservation);
                notify();
            }
        };
        push(root, 0);
        for (let index = 0; index < work.length; index++) {
            const { value, depth } = work[index];
            if (seen.has(value))
                continue;
            seen.add(value);
            if (++nodes > 65536) {
                opaque(value);
                continue;
            }
            if (strictProxyGraph && isProxy(value)) {
                opaque(value);
                continue;
            }
            // Only this already fixed-consumer-validated resource graph can contain
            // Node's Native Proxy state. Its reflection is SDK work, not a DTO read.
            if (!isProxy(value) && isPromise(value)) {
                retain(value);
                promiseChildren(value);
                continue;
            }
            if (!isProxy(value) && (isMap(value) || isSet(value))) {
                const map = isMap(value), iterator = apply(map ? mapEntries : setValues, value, []);
                for (;;) {
                    const row = apply(map ? mapNext : setNext, iterator, []);
                    if (row.done)
                        break;
                    if (map) {
                        const pair = row.value;
                        push(pair[0], depth + 1);
                        push(pair[1], depth + 1);
                    }
                    else
                        push(row.value, depth + 1);
                }
            }
            const listed = reflect(keys, [value], value);
            if (!listed.ok)
                continue;
            const names = listed.value;
            for (let i = 0; i < names.length; i++) {
                const name = names[i], found = reflect(descriptor, [value, name], value);
                if (!found.ok)
                    continue;
                const row = found.value;
                if (!row || !own(row, 'value')) {
                    if (!isProxy(value) && isError(value) && name === 'stack' && row && stack && typeof stack.get === 'function' && row.get === stack.get && row.set === stack.set)
                        continue;
                    opaque(value);
                    continue;
                }
                push(row.value, depth + 1);
            }
        }
    }
    function retain(raw, resource) {
        retained.add(raw);
        if (!raw || !isPromise(raw) || isProxy(raw)) {
            opaque(raw);
            return;
        }
        if (apply(has, observed, [raw])) {
            promiseChildren(raw);
            return;
        }
        apply(add, observed, [raw]);
        const row = create(null);
        define(row, 'raw', { __proto__: null, value: raw });
        tails.add(row);
        try {
            promiseChildren(raw);
            if (descriptor(raw, 'then'))
                throw unconfirmed();
            assertStandardIpcPromise(raw, 'ROOM_TURN_SOURCE_SDK_UNCONFIRMED');
            apply(nativeThen, raw, [(value) => settle(value, false), (error) => settle(error, true)]);
        }
        catch (error) {
            fail(error);
            inventory(error);
            opaque(raw);
            tails.delete(row);
            notify();
        }
        function settle(value, rejected) {
            define(row, 'value', { __proto__: null, value, writable: true, configurable: true });
            if (resource)
                retained.add(value);
            try {
                if (rejected)
                    fail(value);
                promiseChildren(raw);
                const selected = rejected ? resource?.failureResource : resource;
                if (selected && selected.accept(value))
                    resourceInventory(value, selected.strictProxyGraph === true);
                else
                    inventory(value);
            }
            catch (error) {
                fail(error);
                inventory(error);
                opaque(value);
            }
            finally {
                if (!unknown.has(raw))
                    retained.delete(raw);
                tails.delete(row);
                notify();
            }
        }
    }
    function assertResourceDelivery(value) {
        // Promise resolution itself reads `then`. A rejected/unknown resource
        // must never be handed to that implicit caller-controlled operation.
        if (failed)
            throw failure;
        let current = value;
        for (let depth = 0; current !== null; depth++) {
            if (depth > 128 || !current || typeof current !== 'object' && typeof current !== 'function' || isProxy(current)) {
                opaque(value);
                throw unconfirmed();
            }
            if (descriptor(current, 'then')) {
                opaque(value);
                throw unconfirmed();
            }
            current = prototype(current);
        }
    }
    function sdk(fn, receiver, args, resource, cleanup = false) {
        if (!cleanup)
            local();
        const reservation = create(null);
        roots.add(reservation);
        return internal(new NativePromise((yes, no) => {
            let raw;
            const finishResource = () => {
                if (cleanup && receiver && typeof receiver === 'object') {
                    resourceInventory(receiver, apply(weakGet, resources, [receiver])?.strictProxyGraph === true);
                    const contract = apply(weakGet, resources, [receiver]);
                    if (contract.consumer === fn) {
                        heldResources.delete(receiver);
                        if (!unknown.has(receiver))
                            retained.delete(receiver);
                    }
                }
            };
            const end = (value, rejected) => {
                try {
                    if (rejected) {
                        fail(value);
                        const contract = resource?.failureResource;
                        if (contract && contract.accept(value)) {
                            retained.add(value);
                            heldResources.add(value);
                            apply(weakSet, resources, [value, contract]);
                            resourceInventory(value, contract.strictProxyGraph === true);
                        }
                        else
                            inventory(value);
                        no(value);
                        return;
                    }
                    if (resource) {
                        retained.add(value);
                        if (!resource.accept(value)) {
                            inventory(value);
                            opaque(value);
                            throw unconfirmed();
                        }
                        heldResources.add(value);
                        apply(weakSet, resources, [value, resource]);
                        resourceInventory(value, resource.strictProxyGraph === true);
                    }
                    else
                        inventory(value);
                    if (!cleanup && !resource) {
                        try {
                            local();
                        }
                        catch (error) {
                            no(error);
                            return;
                        }
                    }
                    if (resource)
                        assertResourceDelivery(value);
                    yes(value);
                }
                catch (error) {
                    fail(error);
                    no(error);
                }
                finally {
                    try {
                        finishResource();
                    }
                    catch (error) {
                        opaque(receiver);
                        fail(error);
                    }
                    roots.delete(reservation);
                    notify();
                }
            };
            try {
                if (typeof fn !== 'function' || isProxy(fn))
                    throw unconfirmed();
                if (cleanup)
                    resourceInventory(receiver, apply(weakGet, resources, [receiver])?.strictProxyGraph === true);
                raw = apply(fn, receiver, args);
                define(reservation, 'raw', { __proto__: null, value: raw });
                if (isPromise(raw) && !isProxy(raw)) {
                    retain(raw, resource);
                    if (descriptor(raw, 'then'))
                        throw unconfirmed();
                    assertStandardIpcPromise(raw, 'ROOM_TURN_SOURCE_SDK_UNCONFIRMED');
                    apply(nativeThen, raw, [(value) => end(value, false), (error) => end(error, true)]);
                }
                else
                    end(raw, false);
            }
            catch (error) {
                define(reservation, 'failure', { __proto__: null, value: error });
                fail(error);
                inventory(error);
                roots.delete(reservation);
                notify();
                no(error);
            }
        }));
    }
    function syncVoid(fn, receiver, args) {
        local();
        const reservation = create(null);
        roots.add(reservation);
        try {
            const raw = apply(fn, receiver, args);
            define(reservation, 'raw', { __proto__: null, value: raw });
            inventory(raw);
            if (raw !== undefined) {
                opaque(raw);
                throw unconfirmed();
            }
            local();
        }
        catch (error) {
            define(reservation, 'failure', { __proto__: null, value: error });
            fail(error);
            inventory(error);
            throw error;
        }
        finally {
            roots.delete(reservation);
            notify();
        }
    }
    function root(work) {
        try {
            local();
        }
        catch (error) {
            return internal(new NativePromise((_yes, no) => no(error)));
        }
        const row = create(null);
        roots.add(row);
        return internal(new NativePromise((yes, no) => {
            try {
                const raw = work();
                define(row, 'raw', { __proto__: null, value: raw });
                internal(raw);
                assertStandardIpcPromise(raw, 'ROOM_TURN_SOURCE_ROOT_UNCONFIRMED');
                apply(nativeThen, raw, [(value) => {
                        inventory(value);
                        roots.delete(row);
                        notify();
                        yes(value);
                    }, (error) => {
                        inventory(error);
                        roots.delete(row);
                        notify();
                        no(error);
                    }]);
            }
            catch (error) {
                inventory(error);
                roots.delete(row);
                notify();
                no(error);
            }
        }));
    }
    const seal = () => {
        sealed = true;
    };
    function drain() {
        seal();
        if (closing)
            return closing;
        closing = internal(new NativePromise((yes, no) => {
            const check = () => {
                if (roots.size || tails.size)
                    return;
                waiters.delete(check);
                if (unknown.size || heldResources.size)
                    no(Error('ROOM_TURN_SOURCE_SDK_UNCONFIRMED', { cause: failure }));
                else if (failed)
                    no(failure);
                else
                    yes();
            };
            waiters.add(check);
            check();
        }));
        return closing;
    }
    // Joins only already-owned producers and raw tails. The resource owner
    // closes its fixed acquired Native resource next, then calls drain().
    const waitKnown = () => internal(new NativePromise((yes, no) => {
        const check = () => {
            if (roots.size || tails.size)
                return;
            waiters.delete(check);
            if (unknown.size)
                no(unconfirmed());
            else if (failed)
                no(failure);
            else
                yes();
        };
        waiters.add(check);
        check();
    }));
    // Read-only physical inventory. A known rejected business result keeps its
    // original first cause and effect fence, but is not an immortal resource.
    const assertPhysicalKnown = () => { if (roots.size || tails.size || heldResources.size || unknown.size)
        throw unconfirmed(); };
    const waitPhysicalKnown = () => internal(new NativePromise((yes, no) => {
        const check = () => {
            if (roots.size || tails.size)
                return;
            waiters.delete(check);
            if (unknown.size || heldResources.size)
                no(unconfirmed());
            else
                yes();
        };
        waiters.add(check);
        check();
    }));
    const result = freeze({ current: local, local, accepted: () => {
            if (failed)
                throw failure;
        }, root, sdk, syncVoid, waitPhysicalKnown, assertPhysicalKnown,
        consumeResource: (fn, resource, args) => {
            if (!apply(weakGet, resources, [resource]))
                throw unconfirmed();
            return sdk(fn, resource, args, undefined, true);
        }, inventory, seal, drain, waitKnown });
    apply(add, members, [result]);
    return result;
}
