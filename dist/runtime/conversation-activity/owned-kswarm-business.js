import { randomBytes } from 'node:crypto';
import { types } from 'node:util';
import { createIntrinsicSet, appendIntrinsic, aggregateIntrinsicErrors } from '../verification/intrinsic-async-collection.js';
import { scanTaskStoreSdkChildren } from '../task-host/source-sdk-children.js';
import { assertStandardIpcPromise } from '../verification/native-ipc-promise.js';
import { captureDispatchBusinessData, dispatchBusinessProtocolTag } from './dispatch-business-data.js';
const protocol = 'kswarm_dispatch_business_v1', cfg1 = 'kswarm_owned_desktop_control_v1', cfg2 = 'kswarm_owned_desktop_control_v2';
const NativePromise = Promise, then = Promise.prototype.then, apply = Reflect.apply, freeze = Object.freeze, create = Object.create;
const objectPrototype = Object.prototype, ownKeys = Reflect.ownKeys, isFrozen = Object.isFrozen;
const descriptor = Object.getOwnPropertyDescriptor, descriptors = Object.getOwnPropertyDescriptors, prototype = Object.getPrototypeOf, own = Object.hasOwn, keys = Object.keys, assign = Object.assign, define = Object.defineProperty;
const isProxy = types.isProxy, isAsync = types.isAsyncFunction, isPromise = types.isPromise, asyncPrototype = prototype(async () => { }), integer = Number.isSafeInteger;
const weakGet = WeakMap.prototype.get, weakSet = WeakMap.prototype.set, charCode = String.prototype.charCodeAt;
const setPrototype = Object.setPrototypeOf, promisePrototype = NativePromise.prototype, species = Symbol.species, originalSpecies = descriptor(NativePromise, species);
const ownedPromises = new WeakSet(), weakAdd = WeakSet.prototype.add, weakHas = WeakSet.prototype.has;
const inert = (value) => setPrototype(value, null);
function ownPromise(raw) { define(raw, 'constructor', { __proto__: null, value: NativePromise, configurable: false }); apply(weakAdd, ownedPromises, [raw]); return raw; }
function promise(executor) {
    let resolve, reject;
    const result = ownPromise(new NativePromise((yes, no) => { resolve = yes; reject = no; }));
    try {
        executor(resolve, reject);
    }
    catch (error) {
        reject(error);
    }
    return result;
}
const signalAborted = descriptor(AbortSignal.prototype, 'aborted').get, signalReason = descriptor(AbortSignal.prototype, 'reason').get;
const addSignal = EventTarget.prototype.addEventListener, removeSignal = EventTarget.prototype.removeEventListener;
const clients = new WeakMap();
const dshReplies = new WeakMap();
/** Actual same-client response membership and SDK fate, not a B validity or
 * Native grant. Copies and user/preparation replies have no membership. */
export function readOwnedKSwarmDshReply(client, admission, reply) {
    const birth = reader(client), row = apply(weakGet, dshReplies, [reply]);
    if (!row || row.client !== client || row.admission !== admission || birth.dshAdmission !== admission)
        throw Error('DSH_BUSINESS_ORIGINAL_REPLY_REQUIRED');
    return row.view;
}
const acceptedPreparationWorks = new WeakMap();
/** Same original client/Work identity; no Source callback and no new Work. */
export function readOwnedKSwarmPreparationWorkBinding(client, source, admission, work) {
    const birth = reader(client), row = work && typeof work === 'object' ? (apply(weakGet, acceptedPreparationWorks, [work]) ?? birth.readPreparationProof(work)) : undefined;
    if (!row || row.client !== client || row.source !== source || row.admission !== admission)
        throw Error('DISPATCH_PREPARATION_ORIGINAL_WORK_REQUIRED');
    return freeze(inert({ scope: row.scope, assertCurrent: row.assertCurrent, waitKnown: row.waitKnown, assertKnown: row.assertKnown }));
}
const remoteFailures = new WeakMap();
/** Data projection only: a copied Error or caller SDK hint cannot assert the
 * original remote endpoint's durable outcome. No local Native brand is minted. */
export function readOwnedKSwarmBusinessRemoteError(error) {
    if (!error || typeof error !== 'object')
        return;
    return apply(weakGet, remoteFailures, [error]);
}
const children = new WeakMap();
function sync(fn) { return typeof fn === 'function' && !isProxy(fn) && !isAsync(fn) && prototype(fn) !== asyncPrototype; }
function method(object, name) { let cursor = object; for (let n = 0; cursor && n < 16; n++) {
    if (isProxy(cursor))
        return;
    const row = descriptor(cursor, name);
    if (row)
        return own(row, 'value') ? row.value : undefined;
    cursor = prototype(cursor);
} return; }
function hex(value) { if (typeof value !== 'string' || value.length !== 64)
    return false; for (let i = 0; i < 64; i++) {
    const c = apply(charCode, value, [i]);
    if (!(c >= 48 && c <= 57 || c >= 97 && c <= 102))
        return false;
} return true; }
function nonce() { const value = randomBytes(32), alphabet = '0123456789abcdef'; let out = ''; for (let i = 0; i < value.length; i++)
    out += alphabet[value[i] >>> 4] + alphabet[value[i] & 15]; return out; }
function exact(value, names) { if (!value || typeof value !== 'object' || Array.isArray(value) || keys(value).length !== names.length)
    return false; for (let i = 0; i < names.length; i++)
    if (!own(value, names[i]))
        return false; return true; }
function invalid() { throw Error('DISPATCH_BUSINESS_PROTOCOL_INVALID'); }
function reader(client) { const row = apply(weakGet, clients, [client]); if (!row)
    throw Error('DISPATCH_BUSINESS_ORIGINAL_CLIENT_REQUIRED'); return row; }
export function readOwnedKSwarmPreparationFacet(client, source, admission) {
    const row = reader(client);
    if (!row.preparationFacet || source !== row.preparationSource || admission !== row.preparationAdmission)
        throw Error('DISPATCH_PREPARATION_ORIGINAL_SOURCE_REQUIRED');
    return row.preparationFacet;
}
/** Exact constructor admission identity only, never a user/preparation grant. */
export function readOwnedKSwarmDshFacet(client, admission) {
    const row = reader(client);
    if (row.dshAdmission !== admission || !row.dshFacet)
        throw Error('DSH_BUSINESS_ORIGINAL_SOURCE_REQUIRED');
    return row.dshFacet;
}
/** Fixed normal-seal current read; this cannot mint a work or bypass its Source. */
export function assertOwnedKSwarmPreparationHelloCurrent(client, source, admission, hello) {
    const row = reader(client);
    if (!row.preparationFacet || source !== row.preparationSource || admission !== row.preparationAdmission)
        throw Error('DISPATCH_PREPARATION_ORIGINAL_SOURCE_REQUIRED');
    row.assertPreparationCurrent(hello);
}
export function prepareOwnedKSwarmBusinessHello(client) { return reader(client).prepare(); }
export function assertOwnedKSwarmBusinessHelloCurrent(client, value) { reader(client).assertCurrent(value); }
/** Private factory birth association, used only to route the fixed sibling
 * tag. No supplied property is read and it grants no business admission. */
export function hasOwnedKSwarmBusinessSibling(child, scope) {
    const rows = apply(weakGet, children, [child]);
    if (!rows)
        return false;
    const values = rows.snapshot();
    for (let i = 0; i < values.length; i++)
        if (values[i].scope.profileId === scope.profileId && values[i].scope.workspaceId === scope.workspaceId)
            return true;
    return false;
}
/** No SDK calls at construction. The original service stores this facade
 * before any prepare/call starts its owned setup future. No HTTP fallback. */
export function createOwnedKSwarmBusiness(options) {
    const child = options.child, scope = captureDispatchBusinessData(options.scope), owner = options.serviceOwner, admit = options.admit, isCurrent = options.isCurrent;
    const preparationSource = options.preparationSource, preparationAdmission = options.preparationAdmission;
    const dshOption = descriptor(options, 'dshAdmission');
    if (dshOption && !own(dshOption, 'value'))
        throw Error('DSH_BUSINESS_FIXED_ADMISSION_REQUIRED');
    const dshAdmission = dshOption?.value;
    if (dshAdmission !== undefined && !sync(dshAdmission))
        throw Error('DSH_BUSINESS_FIXED_ADMISSION_REQUIRED');
    const hostSource = options.hostSettlementSource;
    let resolveRegistration, resolveNoEffect;
    if (hostSource !== undefined) {
        if (!hostSource || isProxy(hostSource))
            throw Error('DISPATCH_PREPARATION_HOST_SOURCE_REQUIRED');
        const rows = descriptors(hostSource);
        for (const name of ['resolveRegistration', 'resolveNoEffectSettlement'])
            if (!rows[name] || !own(rows[name], 'value') || !sync(rows[name].value))
                throw Error('DISPATCH_PREPARATION_HOST_SOURCE_REQUIRED');
        resolveRegistration = rows.resolveRegistration.value;
        resolveNoEffect = rows.resolveNoEffectSettlement.value;
    }
    let resolveWork, observeWork, sealWork;
    if (preparationSource !== undefined || preparationAdmission !== undefined) {
        if (!preparationSource || isProxy(preparationSource) || !sync(preparationAdmission))
            throw Error('DISPATCH_PREPARATION_FIXED_SOURCE_REQUIRED');
        const rows = descriptors(preparationSource);
        for (const name of ['resolveWork', 'observeWork', 'sealWork'])
            if (!rows[name] || !own(rows[name], 'value') || !sync(rows[name].value))
                throw Error('DISPATCH_PREPARATION_FIXED_SOURCE_REQUIRED');
        resolveWork = rows.resolveWork.value;
        observeWork = rows.observeWork.value;
        sealWork = rows.sealWork.value;
    }
    if (apply(weakGet, children, [child]))
        throw Error('DISPATCH_BUSINESS_CHILD_ALREADY_BOUND');
    if (!exact(scope, ['profileId', 'workspaceId']) || !hex(scope.profileId) || !hex(scope.workspaceId))
        throw Error('DISPATCH_BUSINESS_SCOPE_INVALID');
    const roots = createIntrinsicSet(), wires = createIntrinsicSet(), tails = createIntrinsicSet(), unknowns = createIntrinsicSet();
    const helloPhysical = createIntrinsicSet();
    const cleanups = [], errors = [];
    const sessionNonce = nonce();
    let sealed = false, terminal = false, disconnected = false, closeStarted = false, guardActive = false, setupStarted = false, setupDone = false, disposed = false;
    let instance, sequence = 0, pending, prefix, helloPromise, helloValue, closing;
    let send, on, off;
    function notify(row) { const callbacks = row.listeners; row.listeners = []; for (let i = 0; i < callbacks.length; i++)
        callbacks[i](); }
    function markUnknown(row) { row.unknown = true; notify(row); }
    function fail(error) { terminal = true; appendIntrinsic(errors, error); const all = wires.snapshot(); for (let i = 0; i < all.length; i++) {
        const row = all[i];
        if (row.timer)
            clearTimeout(row.timer);
        if (!row.reply) {
            markUnknown(row);
            unknowns.add(row);
        }
        reject(row, row.failure ?? error);
    } }
    function standard(raw) {
        try {
            if (!raw || typeof raw !== 'object' || isProxy(raw) || descriptor(raw, 'then'))
                return false;
            if (apply(weakHas, ownedPromises, [raw])) {
                const currentSpecies = descriptor(NativePromise, species), ctor = descriptor(raw, 'constructor');
                return isPromise(raw) && !isProxy(raw) && prototype(raw) === promisePrototype && !!ctor && own(ctor, 'value') && ctor.value === NativePromise && !!currentSpecies && !!originalSpecies && !own(currentSpecies, 'value') && currentSpecies.get === originalSpecies.get && currentSpecies.set === originalSpecies.set;
            }
            assertStandardIpcPromise(raw, 'DISPATCH_BUSINESS_TAIL_UNKNOWN');
            return true;
        }
        catch {
            return false;
        }
    }
    function checked(raw) { if (!standard(raw)) {
        retain(raw);
        throw Error('DISPATCH_BUSINESS_INTERNAL_TAIL_UNKNOWN');
    } return raw; }
    function reservation() { let complete; const row = inert({ raw: undefined, completion: promise(yes => { complete = yes; }), unknown: false, finishedRoot: false, listeners: [], complete() { if (row.finishedRoot)
            return; row.finishedRoot = true; complete(); notify(row); } }); return row; }
    function tail(raw) { const row = reservation(); row.raw = raw; const complete = row.complete; row.complete = () => { tails.delete(row); complete(); }; tails.add(row); return row; }
    function retain(raw, settled) {
        // Retain the original before constructor/species/observer classification.
        const row = tail(raw);
        if (!standard(raw)) {
            markUnknown(row);
            unknowns.add(raw);
            return row;
        }
        try {
            apply(then, raw, [() => { row.complete(); settled?.(); }, (error) => { fail(error); row.complete(); settled?.(); }]);
        }
        catch (error) {
            markUnknown(row);
            unknowns.add(raw);
            fail(error);
        }
        return row;
    }
    function root() { const row = reservation(), complete = row.complete; row.complete = () => { roots.delete(row); complete(); }; roots.add(row); return row; }
    function observe(row, work) {
        try {
            const raw = work();
            row.raw = raw;
            // Only this lexical async function's return is an owned internal promise;
            // SDK/caller returns always go through retain's strict external classifier.
            if (!isPromise(raw) || isProxy(raw) || prototype(raw) !== promisePrototype)
                throw Error('DISPATCH_BUSINESS_ROOT_UNKNOWN');
            ownPromise(raw);
            if (!standard(raw)) {
                markUnknown(row);
                unknowns.add(raw);
                fail(Error('DISPATCH_BUSINESS_ROOT_UNKNOWN'));
                return;
            }
            apply(then, raw, [() => row.complete(), (error) => { fail(error); row.complete(); }]);
        }
        catch (error) {
            markUnknown(row);
            unknowns.add(row.raw);
            fail(error);
        }
    }
    function local(closingOnly = false) { if (terminal || disconnected || !closingOnly && sealed)
        throw Error('DISPATCH_BUSINESS_CLOSED'); }
    function active(closingOnly = false, physical) {
        local(closingOnly);
        if (!sync(isCurrent))
            throw Error('DISPATCH_BUSINESS_SYNCHRONOUS_CURRENT_REQUIRED');
        const current = apply(isCurrent, undefined, []);
        if (current !== true) {
            if (current !== false) {
                const tail = retain(current);
                physical?.add(tail);
                fail(Error('DISPATCH_BUSINESS_CURRENT_UNKNOWN'));
            }
            throw Error('DISPATCH_BUSINESS_CLOSED');
        }
        local(closingOnly);
    }
    const data = (value, physical) => captureDispatchBusinessData(value, raw => { const tail = retain(raw); physical?.add(tail); fail(Error('DISPATCH_BUSINESS_DATA_UNCONFIRMED')); });
    function setup() {
        if (setupDone)
            return;
        if (setupStarted)
            throw Error('DISPATCH_BUSINESS_SETUP_REENTRY');
        setupStarted = true;
        // The caller invoke/hello Root already owns every setup SDK and future off.
        try {
            const sendMethod = method(child, 'send'), onMethod = method(child, 'on'), offMethod = method(child, 'off');
            if (!sync(sendMethod) || !sync(onMethod) || !sync(offMethod))
                throw Error('DISPATCH_BUSINESS_SYNCHRONOUS_SDK_REQUIRED');
            send = sendMethod;
            on = onMethod;
            off = offMethod;
            const rows = [['message', onMessage], ['disconnect', onDisconnect], ['exit', onDisconnect], ['close', onClose], ['error', onError]];
            for (let i = 0; i < rows.length; i++) {
                const [name, handler] = rows[i];
                appendIntrinsic(cleanups, () => { const raw = apply(off, child, [name, handler]); if (raw !== child) {
                    retain(raw);
                    fail(Error('DISPATCH_BUSINESS_OFF_UNKNOWN'));
                } });
                const raw = apply(on, child, [name, handler]);
                if (raw !== child) {
                    helloPhysical.add(retain(raw));
                    throw Error('DISPATCH_BUSINESS_ON_UNKNOWN');
                }
                local(closeStarted);
            }
            setupDone = true;
        }
        catch (error) {
            fail(error);
            throw error;
        }
    }
    function reject(row, error) { if (row.delivered)
        return; row.delivered = true; row.reject(error); }
    function finish(row) {
        if (row.done || !row.returned || !row.rawDone || row.sent && (!row.callback || !row.reply && !disconnected))
            return;
        row.done = true;
        if (row.timer)
            clearTimeout(row.timer);
        wires.delete(row);
        row.complete();
        if (pending === row)
            pending = undefined;
        if (prefix === row)
            prefix = undefined;
        if (row.delivered)
            return;
        try {
            if (row.failure)
                throw row.failure;
            if (!row.reply)
                throw Error('DISPATCH_BUSINESS_CLOSED');
            row.guard();
            if (row.reply.type === 'hello_ack') {
                instance = row.reply.instance;
                row.delivered = true;
                row.resolve(undefined);
            }
            else if (own(row.reply, 'error'))
                throw row.failure;
            else {
                row.delivered = true;
                row.resolve(row.reply.result);
            }
        }
        catch (error) {
            reject(row, error);
        }
    }
    function wire(frame, guard, closingOnly = false, registered) {
        let resolve, rejectValue;
        const value = promise((yes, no) => { resolve = yes; rejectValue = no; });
        const reservation = root(), row = assign(reservation, { frame, sent: false, returned: false, callback: false, rawDone: true, done: false, delivered: false, resolve, reject: rejectValue, guard });
        wires.add(row);
        if (frame.type === 'seal_prefix')
            prefix = row;
        else if (pending) {
            row.returned = true;
            row.failure = Error('DISPATCH_BUSINESS_BUSY');
            finish(row);
            return value;
        }
        else
            pending = row;
        try {
            row.frame = data(frame);
            // Timer/refcount SDK work can revoke the original admission synchronously.
            // Complete it before the last command proof and pure signal/local fence.
            row.timer = setTimeout(() => { fail(Error('DISPATCH_BUSINESS_OUTCOME_UNCONFIRMED')); }, 30_000);
            row.timer.unref?.();
            guard();
            local(closingOnly);
            if (row.delivered)
                throw Error('DISPATCH_BUSINESS_CLOSED');
            registered?.(row);
            if (frame.type === 'request')
                sequence = frame.id;
            row.sent = true;
            const callbackTail = tail(row);
            let raw;
            try {
                raw = apply(send, child, [row.frame, (error) => { row.callback = true; callbackTail.complete(); if (error) {
                        row.failure ??= error;
                        fail(error);
                    } finish(row); }]);
            }
            catch (error) {
                throw error;
            }
            if (raw !== true && raw !== false) {
                row.raw = raw;
                row.rawDone = false;
                if (!standard(raw))
                    markUnknown(row);
                fail(Error('DISPATCH_BUSINESS_SEND_RETURN_UNCONFIRMED'));
                retain(raw, () => { row.rawDone = true; finish(row); });
            }
            row.returned = true;
            finish(row);
        }
        catch (error) {
            row.failure ??= error;
            row.returned = true;
            if (row.sent) {
                markUnknown(row);
                fail(error);
                unknowns.add(row);
            }
            reject(row, row.failure);
            finish(row);
        }
        return value;
    }
    function errorShape(error, depth = 0) {
        if (depth > 4 || !exact(error, own(error ?? {}, 'cause') ? ['name', 'message', 'code', 'durableCommitted', 'cause'] : ['name', 'message', 'code', 'durableCommitted']))
            return false;
        return typeof error.name === 'string' && typeof error.message === 'string' && typeof error.code === 'string' && error.name.length <= 2048 && error.message.length <= 2048 && error.code.length <= 2048 && typeof error.durableCommitted === 'boolean' && (!own(error, 'cause') || errorShape(error.cause, depth + 1));
    }
    function remoteError(value) { const error = new Error('DISPATCH_BUSINESS_REMOTE_ERROR', { cause: value }); define(error, 'remoteError', { __proto__: null, value, enumerable: true }); apply(weakSet, remoteFailures, [error, value]); return error; }
    function onMessage(raw, handle) {
        if (handle !== null && handle !== undefined) {
            retain(handle);
            fail(Error('DISPATCH_BUSINESS_TRANSFER_HANDLE_UNCONFIRMED'));
            return;
        }
        const tag = dispatchBusinessProtocolTag(raw);
        if (tag === cfg1 || tag === cfg2)
            return;
        try {
            const frame = data(raw);
            if (disposed)
                throw Error('DISPATCH_BUSINESS_CLOSING');
            if (frame.protocol === protocol && frame.type === 'fault') {
                if (!exact(frame, ['protocol', 'type', 'error']) || !errorShape(frame.error))
                    invalid();
                throw remoteError(frame.error);
            }
            if (closeStarted && !pending && !prefix)
                throw Error('DISPATCH_BUSINESS_CLOSING');
            const row = frame.type === 'prefix_drained' ? prefix : pending;
            if (!row || !row.sent || row.reply)
                invalid();
            if (frame.protocol !== protocol || frame.nonce !== sessionNonce || !exact(frame.scope, ['profileId', 'workspaceId']) || frame.scope.profileId !== scope.profileId || frame.scope.workspaceId !== scope.workspaceId)
                invalid();
            if (row.frame.type === 'hello') {
                if (!exact(frame, ['protocol', 'type', 'scope', 'nonce', 'instance']) || frame.type !== 'hello_ack' || !hex(frame.instance))
                    invalid();
            }
            else if (row.frame.type === 'seal_prefix') {
                if (!exact(frame, ['protocol', 'type', 'scope', 'nonce', 'instance', 'throughId', 'sealNonce']) || frame.type !== 'prefix_drained' || frame.instance !== instance || frame.throughId !== row.frame.throughId || frame.sealNonce !== row.frame.sealNonce)
                    invalid();
            }
            else {
                const field = own(frame, 'result') ? 'result' : 'error';
                const fields = ['protocol', 'type', 'scope', 'nonce', 'instance', 'id', 'op', 'projectId', field];
                if (row.frame.family === 'preparation') {
                    fields.push('family', 'workId', 'sourceIncarnation');
                    if (frame.family !== 'preparation' || frame.workId !== row.frame.workId || frame.sourceIncarnation !== row.frame.sourceIncarnation)
                        invalid();
                }
                if (row.frame.family === 'dsh') {
                    fields.push('family');
                    if (frame.family !== 'dsh')
                        invalid();
                }
                if (!exact(frame, fields) || frame.type !== 'response' || frame.instance !== instance || frame.id !== row.frame.id || frame.op !== row.frame.op || frame.projectId !== row.frame.projectId)
                    invalid();
                if (field === 'error') {
                    if (!errorShape(frame.error))
                        invalid();
                    const error = remoteError(frame.error);
                    row.failure = error;
                    appendIntrinsic(errors, error);
                }
                else if (!frame.result || typeof frame.result !== 'object' || typeof frame.result.ok !== 'boolean')
                    invalid();
            }
            row.reply = frame;
            finish(row);
        }
        catch (error) {
            fail(error);
        }
    }
    function onDisconnect() { disconnected = true; fail(Error('DISPATCH_BUSINESS_DISCONNECTED')); const all = wires.snapshot(); for (let i = 0; i < all.length; i++)
        finish(all[i]); }
    function onClose() { onDisconnect(); }
    function onError(error) { fail(error); }
    function preparationHelloCurrent(value) { if (value !== helloValue || !helloValue || helloValue.boot !== instance)
        throw Error('DISPATCH_BUSINESS_ORIGINAL_HELLO_REQUIRED'); if (terminal && errors.length)
        throw errors[0]; if (disposed)
        throw Error('DISPATCH_BUSINESS_CLOSED'); try {
        active(true);
    }
    catch (error) {
        if (terminal && errors.length)
            throw errors[0];
        throw error;
    } }
    function currentHello(value) { if (value !== helloValue || !helloValue || helloValue.boot !== instance)
        throw Error('DISPATCH_BUSINESS_ORIGINAL_HELLO_REQUIRED'); active(); }
    function prepareHello(closingOnly = false) {
        if (helloPromise)
            return helloPromise;
        let resolve, rejectValue;
        const result = promise((yes, no) => { resolve = yes; rejectValue = no; });
        helloPromise = result;
        const row = root();
        helloPhysical.add(row);
        observe(row, async () => {
            try {
                active(closingOnly, helloPhysical);
                setup();
                active(closingOnly, helloPhysical);
                const guard = () => active(closingOnly, helloPhysical);
                const response = wire({ protocol, type: 'hello', scope, nonce: sessionNonce }, guard, closingOnly, row => helloPhysical.add(row));
                await checked(response);
                active(closingOnly, helloPhysical);
                if (!instance)
                    throw Error('DISPATCH_BUSINESS_HELLO_UNKNOWN');
                helloValue = data({ scope, boot: instance });
                resolve(helloValue);
            }
            catch (error) {
                rejectValue(error);
                throw error;
            }
        });
        return result;
    }
    function contextGuard(operation, projectId, input, raw) {
        if (!raw || typeof raw !== 'object' || isProxy(raw) || !sync(admit))
            throw Error('DISPATCH_BUSINESS_USER_AUTHORITY_REQUIRED');
        const rows = descriptors(raw);
        if (!exact(rows, ['requestSource', 'admission', 'signal']))
            throw Error('DISPATCH_BUSINESS_USER_AUTHORITY_REQUIRED');
        const fields = ['requestSource', 'admission', 'signal'];
        for (let i = 0; i < fields.length; i++)
            if (!own(rows[fields[i]], 'value'))
                throw Error('DISPATCH_BUSINESS_USER_AUTHORITY_REQUIRED');
        const proof = rows.admission.value, signal = rows.signal.value;
        if (rows.requestSource.value !== 'user' || !proof || typeof proof !== 'object' || isProxy(signal))
            throw Error('DISPATCH_BUSINESS_USER_AUTHORITY_REQUIRED');
        // Apply captured native brand getter; caller instance methods are never read.
        apply(signalAborted, signal, []);
        const audience = freeze({ operation, scope, serviceOwner: owner, projectId, input });
        const checkSignal = () => { if (apply(signalAborted, signal, []))
            throw apply(signalReason, signal, []); };
        const guard = () => {
            active();
            checkSignal();
            if (guardActive)
                throw Error('DISPATCH_BUSINESS_ADMISSION_REENTRY');
            guardActive = true;
            let returned;
            try {
                returned = apply(admit, undefined, [proof, audience]);
            }
            finally {
                guardActive = false;
            }
            if (returned !== undefined) {
                retain(returned);
                fail(Error('DISPATCH_BUSINESS_ADMISSION_UNCONFIRMED'));
                throw Error('DISPATCH_BUSINESS_ADMISSION_UNCONFIRMED');
            }
            checkSignal();
            local();
        };
        guard();
        return { guard, signal };
    }
    function call(operation, projectId, input, context) {
        let resolve, rejectValue;
        const result = promise((yes, no) => { resolve = yes; rejectValue = no; });
        const row = root();
        observe(row, async () => {
            let signal, abort;
            try {
                // A refused new entry owns no producer future. In particular it cannot
                // add a new input tail after close has selected its admitted frontier.
                local();
                if (guardActive)
                    throw Error('DISPATCH_BUSINESS_ADMISSION_REENTRY');
                if (typeof projectId !== 'string' || !projectId || projectId.length > 256 || projectId.trim() !== projectId || projectId.includes('\0'))
                    throw Error('DISPATCH_BUSINESS_PROJECT_INVALID');
                const closed = data(input), contextData = contextGuard(operation, projectId, closed, context);
                signal = contextData.signal;
                abort = () => rejectValue(apply(signalReason, signal, []));
                apply(addSignal, signal, ['abort', abort, { once: true }]);
                contextData.guard();
                const hello = prepareHello();
                await checked(hello);
                contextData.guard();
                const outgoing = { protocol, type: 'request', scope, nonce: sessionNonce, instance, id: sequence + 1, op: operation, projectId, input: closed };
                const response = wire(outgoing, contextData.guard);
                const value = await checked(response);
                contextData.guard();
                resolve(value);
            }
            catch (error) {
                rejectValue(error);
            }
            finally {
                if (signal && abort)
                    try {
                        const returned = apply(removeSignal, signal, ['abort', abort]);
                        if (returned !== undefined) {
                            retain(returned);
                            fail(Error('DISPATCH_BUSINESS_SIGNAL_OFF_UNKNOWN'));
                        }
                    }
                    catch (error) {
                        fail(error);
                    }
            }
        });
        return result;
    }
    // These records own future ACK publishers, independently of each short RPC.
    function dshCall(operation, input, context) {
        let resolve, rejectValue;
        const result = promise((yes, no) => { resolve = yes; rejectValue = no; }), row = root(), physical = createIntrinsicSet();
        physical.add(row);
        observe(row, async () => {
            let signal, abort;
            try {
                local();
                if (guardActive)
                    throw Error('DSH_BUSINESS_ADMISSION_REENTRY');
                if (!sync(dshAdmission) || !context || typeof context !== 'object' || isProxy(context))
                    throw Error('DSH_BUSINESS_SOURCE_REQUIRED');
                const rows = descriptors(context);
                if (!exact(rows, ['requestSource', 'admission', 'signal']))
                    throw Error('DSH_BUSINESS_SOURCE_REQUIRED');
                for (const name of ['requestSource', 'admission', 'signal'])
                    if (!own(rows[name], 'value'))
                        throw Error('DSH_BUSINESS_SOURCE_REQUIRED');
                const proof = rows.admission.value;
                signal = rows.signal.value;
                if (rows.requestSource.value !== 'scheduler' || !proof || typeof proof !== 'object' || isProxy(proof) || isProxy(signal))
                    throw Error('DSH_BUSINESS_SOURCE_REQUIRED');
                apply(signalAborted, signal, []);
                const closed = data(input, physical);
                if (operation === 'prepare_dsh_owner') {
                    if (closed !== null)
                        throw Error('DSH_BUSINESS_INPUT_INVALID');
                }
                else {
                    if (!closed || typeof closed !== 'object' || !exact(closed, ['data', 'budget']))
                        throw Error('DSH_BUSINESS_INPUT_INVALID');
                    const budget = closed.budget;
                    if (operation !== 'apply_dsh_command' && operation !== 'prepare_dsh_slot' && operation !== 'stage_dsh_draft' && operation !== 'commit_dsh_draft' && budget !== null)
                        throw Error('DSH_BUSINESS_INPUT_INVALID');
                }
                const checkSignal = () => { if (apply(signalAborted, signal, []))
                    throw apply(signalReason, signal, []); };
                const guard = () => { active(false, physical); checkSignal(); if (guardActive)
                    throw Error('DSH_BUSINESS_ADMISSION_REENTRY'); guardActive = true; let returned; try {
                    returned = apply(dshAdmission, undefined, [proof, freeze({ operation, scope, serviceOwner: owner, projectId: '@dsh-domain', input: closed, sessionNonce, instance: instance ?? null })]);
                }
                finally {
                    guardActive = false;
                } if (returned !== undefined) {
                    physical.add(retain(returned));
                    fail(Error('DSH_BUSINESS_ADMISSION_UNCONFIRMED'));
                    throw Error('DSH_BUSINESS_ADMISSION_UNCONFIRMED');
                } checkSignal(); local(); };
                abort = () => rejectValue(apply(signalReason, signal, []));
                apply(addSignal, signal, ['abort', abort, { once: true }]);
                guard();
                await checked(prepareHello());
                guard();
                const value = await checked(wire({ protocol, type: 'request', scope, nonce: sessionNonce, instance, id: sequence + 1, op: operation, projectId: '@dsh-domain', input: closed, family: 'dsh' }, guard, false, wire => physical.add(wire)));
                guard();
                if (!value || typeof value !== 'object')
                    throw Error('DSH_BUSINESS_REPLY_INVALID');
                const relevant = () => { const rows = physical.snapshot(), hello = helloPhysical.snapshot(); for (let i = 0; i < hello.length; i++)
                    appendIntrinsic(rows, hello[i]); return rows; };
                const assertKnown = () => { const rows = relevant(); for (let i = 0; i < rows.length; i++)
                    if (!rows[i].finishedRoot || rows[i].unknown)
                        throw Error('DSH_BUSINESS_REPLY_UNCONFIRMED'); };
                const view = freeze(inert({ kind: 'kswarm_dsh_reply_v1', scope, operation, input: closed, output: value, instance: instance, assertCurrent() { const checking = root(); try {
                        guard();
                    }
                    finally {
                        checking.complete();
                    } }, assertKnown, waitKnown() { return promise((yes, no) => { afterKnown([row], () => afterKnown(relevant(), () => { try {
                        assertKnown();
                        yes();
                    }
                    catch (error) {
                        no(error);
                    } })); }); } }));
                apply(weakSet, dshReplies, [value, { client, admission: dshAdmission, view }]);
                resolve(value);
            }
            catch (error) {
                rejectValue(error);
            }
            finally {
                if (signal && abort)
                    try {
                        const returned = apply(removeSignal, signal, ['abort', abort]);
                        if (returned !== undefined) {
                            physical.add(retain(returned));
                            fail(Error('DSH_BUSINESS_SIGNAL_OFF_UNKNOWN'));
                        }
                    }
                    catch (error) {
                        markUnknown(row);
                        fail(error);
                    }
            }
        });
        return result;
    }
    const dshFacet = dshAdmission ? freeze({ prepareOwner: (context) => dshCall('prepare_dsh_owner', null, context), readDomain: (input, context) => dshCall('read_dsh_domain', input, context), applyControl: (input, context) => dshCall('apply_dsh_control', input, context), applyCommand: (input, context) => dshCall('apply_dsh_command', input, context), prepareSlot: (input, context) => dshCall('prepare_dsh_slot', input, context), readBasis: (input, context) => dshCall('read_dsh_basis', input, context), readWork: (input, context) => dshCall('read_dsh_work', input, context), readSlot: (input, context) => dshCall('read_dsh_slot', input, context), stageDraft: (input, context) => dshCall('stage_dsh_draft', input, context), commitDraft: (input, context) => dshCall('commit_dsh_draft', input, context), readDraft: (input, context) => dshCall('read_dsh_draft', input, context) }) : undefined;
    const workProofs = new WeakMap(), preparationWorks = createIntrinsicSet();
    const acceptedPreparationProofs = new WeakMap();
    let preparationGuardActive = false;
    function preparationUnknown(work, raw) { work.unknown = true; unknowns.add(raw); fail(raw); }
    function producerCut(work, raw) {
        if (work.sourceDepth) {
            appendIntrinsic(work.cuts, raw);
            return;
        }
        try {
            const cut = data(raw);
            if (!exact(cut, cut?.disposition === 'unconfirmed' ? ['disposition', 'error'] : ['disposition']))
                throw Error('DISPATCH_PREPARATION_CUT_INVALID');
            if (cut.disposition === 'unconfirmed') {
                preparationUnknown(work, cut.error);
                return;
            }
            if (cut.disposition === 'no_ack' && work.hostRef)
                throw Error('DISPATCH_PREPARATION_HOST_UNSETTLED');
            if (cut.disposition === 'host_no_effect_registered' && !work.hostFinishWire?.sent)
                throw Error('DISPATCH_PREPARATION_HOST_FINISH_NOT_REGISTERED');
            if (cut.disposition !== 'host_no_effect_registered' && cut.disposition !== 'no_ack' && (cut.disposition !== 'ack_registered' || !work.ackWire?.sent))
                throw Error('DISPATCH_PREPARATION_ACK_NOT_REGISTERED');
            if (work.closed) {
                if (work.cut !== cut.disposition)
                    preparationUnknown(work, Error('DISPATCH_PREPARATION_CUT_CONFLICT'));
                return;
            }
            if (work.unknown)
                return;
            work.cut = cut.disposition;
            work.closed = true;
            work.producer.complete();
        }
        catch (error) {
            preparationUnknown(work, error);
        }
    }
    function sourceVoid(work, fn, args) {
        work.sourceDepth++;
        let returned, valid = false;
        try {
            returned = apply(fn, preparationSource, args);
            if (returned !== undefined) {
                trackPreparationPhysical(work, retain(returned));
                throw Error('DISPATCH_PREPARATION_SOURCE_RETURN_UNCONFIRMED');
            }
            valid = true;
        }
        catch (error) {
            preparationUnknown(work, error);
            throw error;
        }
        finally {
            work.sourceDepth--;
            if (valid && !work.sourceDepth) {
                const cuts = work.cuts;
                work.cuts = [];
                for (let i = 0; i < cuts.length; i++)
                    producerCut(work, cuts[i]);
            }
        }
    }
    function preparationSignal(work) { if (apply(signalAborted, work.signal, []))
        throw apply(signalReason, work.signal, []); }
    function preparationGuard(work, operation, input, continuation, sent) {
        const check = () => { local(continuation); if (work.hostEffectStopped && !sent() && operation !== 'read_prepare_call' && operation !== 'ack_prepared')
            throw Error('DISPATCH_PREPARATION_HOST_EFFECT_STOPPED'); if (work.unknown || work.closed && !sent())
            throw Error('DISPATCH_PREPARATION_WORK_CLOSED'); preparationSignal(work); };
        return () => {
            check();
            active(continuation, work.physical);
            if (preparationGuardActive || !sync(preparationAdmission))
                throw Error('DISPATCH_PREPARATION_ADMISSION_REENTRY');
            preparationGuardActive = true;
            let returned;
            try {
                returned = apply(preparationAdmission, undefined, [work.proof, freeze({ operation, scope, serviceOwner: owner, projectId: work.projectId, input, workId: work.workId, sourceIncarnation: work.sourceIncarnation })]);
            }
            finally {
                preparationGuardActive = false;
            }
            if (returned !== undefined) {
                trackPreparationPhysical(work, retain(returned));
                preparationUnknown(work, returned);
                throw Error('DISPATCH_PREPARATION_ADMISSION_UNCONFIRMED');
            }
            check();
        };
    }
    function preparationCall(work, operation, input) {
        let resolve, rejectValue;
        const result = promise((yes, no) => { resolve = yes; rejectValue = no; }), row = root();
        trackPreparationPhysical(work, row);
        observe(row, async () => {
            let abort;
            try {
                const continuation = operation === 'read_prepare_call' || operation === 'ack_prepared';
                local(continuation);
                if (work.closed || work.unknown)
                    throw Error('DISPATCH_PREPARATION_WORK_CLOSED');
                let ackReservation;
                if (operation === 'ack_prepared') {
                    if (work.hostRef)
                        throw Error('DISPATCH_PREPARATION_HOST_EFFECT_PERMISSION_UNAVAILABLE');
                    if (work.ackReservation || work.hostFinishReservation)
                        throw Error('DISPATCH_PREPARATION_ACK_ALREADY_REGISTERED');
                    ackReservation = inert({});
                    work.ackReservation = ackReservation;
                }
                const closed = data(input, work.physical);
                let sent = false;
                const guard = preparationGuard(work, operation, closed, continuation, () => sent);
                guard();
                abort = () => rejectValue(apply(signalReason, work.signal, []));
                apply(addSignal, work.signal, ['abort', abort, { once: true }]);
                guard();
                await checked(prepareHello(continuation));
                guard();
                const value = await checked(wire({ protocol, type: 'request', scope, nonce: sessionNonce, instance, id: sequence + 1, op: operation, projectId: work.projectId, input: closed, family: 'preparation', workId: work.workId, sourceIncarnation: work.sourceIncarnation }, guard, continuation, wire => { trackPreparationPhysical(work, wire); if (operation === 'ack_prepared') {
                    if (work.ackReservation !== ackReservation || work.ackWire)
                        throw Error('DISPATCH_PREPARATION_ACK_ALREADY_REGISTERED');
                    work.ackWire = wire;
                } sent = true; }));
                guard();
                resolve(value);
            }
            catch (error) {
                rejectValue(error);
            }
            finally {
                if (abort)
                    try {
                        const returned = apply(removeSignal, work.signal, ['abort', abort]);
                        if (returned !== undefined) {
                            trackPreparationPhysical(work, retain(returned));
                            preparationUnknown(work, returned);
                        }
                    }
                    catch (error) {
                        preparationUnknown(work, error);
                    }
            }
        });
        return result;
    }
    function hostChildren(work, raw) {
        const seen = createIntrinsicSet(), pending = [raw];
        if (!work.hostObserved)
            work.hostObserved = createIntrinsicSet();
        for (let at = 0; at < pending.length; at++) {
            const value = pending[at];
            if (!value || typeof value !== 'object' && typeof value !== 'function' || seen.has(value))
                continue;
            seen.add(value);
            if (seen.size > 65536) {
                unknowns.add(value);
                work.unknown = true;
                return;
            }
            const inventory = scanTaskStoreSdkChildren(value, isPromise(value));
            if (isPromise(value) && !isProxy(value) && !work.hostObserved.has(value)) {
                work.hostObserved.add(value);
                const row = tail(value);
                trackPreparationPhysical(work, row);
                if (!standard(value)) {
                    markUnknown(row);
                    unknowns.add(value);
                    work.unknown = true;
                }
                else
                    try {
                        apply(then, value, [(settled) => { try {
                                hostChildren(work, value);
                                hostChildren(work, settled);
                                row.complete();
                            }
                            catch (error) {
                                markUnknown(row);
                                preparationUnknown(work, error);
                            } }, (error) => { try {
                                hostChildren(work, value);
                                hostChildren(work, error);
                                row.complete();
                                preparationUnknown(work, error);
                            }
                            catch (cause) {
                                markUnknown(row);
                                preparationUnknown(work, cause);
                            } }]);
                    }
                    catch (error) {
                        markUnknown(row);
                        preparationUnknown(work, error);
                    }
            }
            for (let i = 0; i < inventory.promises.length; i++)
                appendIntrinsic(pending, inventory.promises[i]);
            for (let i = 0; i < inventory.unknowns.length; i++) {
                unknowns.add(inventory.unknowns[i]);
                work.unknown = true;
            }
        }
    }
    function hostSourceCall(work, fn, receiver, args) {
        work.sourceDepth++;
        let valid = false;
        try {
            const raw = apply(fn, receiver, args);
            valid = true;
            return raw;
        }
        catch (error) {
            hostChildren(work, error);
            throw error;
        }
        finally {
            work.sourceDepth--;
            if (valid && !work.sourceDepth) {
                const cuts = work.cuts;
                work.cuts = [];
                for (let i = 0; i < cuts.length; i++)
                    producerCut(work, cuts[i]);
            }
        }
    }
    function hostCall(work, settling) {
        let yes, no;
        const result = promise((resolve, reject) => { yes = resolve; no = reject; });
        // Reserve once before a Source can reenter. Missing Source owns no HostRef.
        if (!resolveRegistration || !resolveNoEffect) {
            no(Error('DISPATCH_PREPARATION_HOST_SOURCE_REQUIRED'));
            return result;
        }
        try {
            local(settling);
            if (work.unknown || work.closed)
                throw Error('DISPATCH_PREPARATION_WORK_CLOSED');
            if (settling) {
                if (work.hostFinishReservation || work.ackReservation)
                    throw Error('DISPATCH_PREPARATION_HOST_FINISH_ALREADY_REGISTERED');
                if (!work.hostRef)
                    throw Error('DISPATCH_PREPARATION_HOST_REQUIRED');
                work.hostFinishReservation = inert({});
                work.hostEffectStopped = true;
            }
            else {
                if (work.hostRef || work.hostEffectStopped)
                    throw Error('DISPATCH_PREPARATION_HOST_ALREADY_REGISTERED');
                preparationSignal(work);
                work.hostRef = inert({});
            }
        }
        catch (error) {
            no(error);
            return result;
        }
        const prior = work.physical.snapshot(), hello = helloPhysical.snapshot();
        for (let i = 0; i < hello.length; i++)
            appendIntrinsic(prior, hello[i]);
        const row = root();
        trackPreparationPhysical(work, row);
        observe(row, async () => {
            let entered = false;
            try {
                if (settling) {
                    await checked(join(prior));
                    for (let i = 0; i < prior.length; i++)
                        if (prior[i].unknown || !prior[i].finishedRoot)
                            throw Error('DISPATCH_PREPARATION_HOST_PRIOR_UNCONFIRMED');
                }
                const operation = settling ? 'finish_host_no_effect' : 'register_host';
                const localHost = () => { local(settling); if (work.unknown || work.closed && !work.hostFinishWire?.sent || !work.hostRef && !work.hostFinished)
                    throw Error('DISPATCH_PREPARATION_HOST_UNCONFIRMED'); if (!settling) {
                    if (!entered && work.hostEffectStopped)
                        throw Error('DISPATCH_PREPARATION_HOST_EFFECT_STOPPED');
                    preparationSignal(work);
                } };
                localHost();
                const audience = freeze({ operation, scope, serviceOwner: owner, projectId: work.projectId, input: null, workId: work.workId, sourceIncarnation: work.sourceIncarnation });
                const sourceFn = settling ? resolveNoEffect : resolveRegistration;
                const raw = hostSourceCall(work, sourceFn, hostSource, [work.custody, audience]);
                // Scan raw siblings before checking the closed envelope. Never invoke a getter.
                if (!raw || typeof raw !== 'object' || isProxy(raw) || isPromise(raw) || prototype(raw) !== null && prototype(raw) !== objectPrototype) {
                    hostChildren(work, raw);
                    trackPreparationPhysical(work, retain(raw));
                    throw Error('DISPATCH_PREPARATION_HOST_SOURCE_UNCONFIRMED');
                }
                const fields = descriptors(raw), names = ownKeys(fields);
                for (let i = 0; i < names.length; i++) {
                    const field = fields[names[i]];
                    if (!own(field, 'value')) {
                        trackPreparationPhysical(work, retain(raw));
                        continue;
                    }
                    if (!(names[i] === 'assertCurrent' && sync(field.value)))
                        try {
                            data(field.value, work.physical);
                        }
                        catch { }
                }
                if (!exact(fields, ['data', 'assertCurrent']) || !own(fields.data, 'value') || !own(fields.assertCurrent, 'value') || !sync(fields.assertCurrent.value))
                    throw Error('DISPATCH_PREPARATION_HOST_SOURCE_UNCONFIRMED');
                const input = data(fields.data.value, work.physical);
                const expected = settling ? ['scope', 'projectId', 'registrationDigest', 'hostLeaseKey', 'sourceIncarnation', 'reason'] : ['scope', 'projectId', 'childKey', 'payloadHash', 'admissionId', 'preparationIntentDigest', 'sourceIncarnation', 'hostLeaseKey'];
                if (!exact(input, expected) || !exact(input.scope, ['profileId', 'workspaceId']) || input.scope.profileId !== scope.profileId || input.scope.workspaceId !== scope.workspaceId || input.projectId !== work.projectId || input.sourceIncarnation !== work.sourceIncarnation || !hex(input.hostLeaseKey))
                    throw Error('DISPATCH_PREPARATION_HOST_DATA_INVALID');
                const lookup = work.lookup;
                if (settling) {
                    if (input.hostLeaseKey !== work.hostRegistration?.hostLeaseKey || !hex(input.registrationDigest) || input.reason !== 'cancelled' && input.reason !== 'revoked' && input.reason !== 'final_gate_denied')
                        throw Error('DISPATCH_PREPARATION_HOST_DATA_INVALID');
                }
                else if (input.childKey !== lookup.childKey || input.payloadHash !== lookup.payloadHash || typeof input.admissionId !== 'string' || !input.admissionId || !hex(input.preparationIntentDigest))
                    throw Error('DISPATCH_PREPARATION_HOST_DATA_INVALID');
                const guard = () => {
                    localHost();
                    active(settling, work.physical);
                    if (!settling)
                        preparationGuard(work, operation, input, false, () => entered)();
                    const returned = hostSourceCall(work, fields.assertCurrent.value, raw, []);
                    if (returned !== undefined) {
                        hostChildren(work, returned);
                        trackPreparationPhysical(work, retain(returned));
                        throw Error('DISPATCH_PREPARATION_HOST_SOURCE_UNCONFIRMED');
                    }
                    localHost();
                };
                guard();
                await checked(prepareHello(settling));
                guard();
                const value = await checked(wire({ protocol, type: 'request', scope, nonce: sessionNonce, instance, id: sequence + 1, op: operation, projectId: work.projectId, input, family: 'preparation', workId: work.workId, sourceIncarnation: work.sourceIncarnation }, guard, settling, wire => { trackPreparationPhysical(work, wire); if (settling)
                    work.hostFinishWire = wire; entered = true; }));
                guard();
                if (!value || typeof value !== 'object' || value.ok !== true)
                    throw Error('DISPATCH_PREPARATION_HOST_RESULT_UNCONFIRMED');
                if (settling) {
                    work.hostFinished = true;
                    work.hostRef = undefined;
                }
                else
                    work.hostRegistration = input;
                yes(value);
            }
            catch (error) {
                preparationUnknown(work, error);
                no(error);
            }
        });
        return result;
    }
    function trackPreparationPhysical(work, row) {
        work.physical.add(row);
        const done = () => { if (row.finishedRoot && !row.unknown)
            work.physical.delete(row); };
        appendIntrinsic(row.listeners, done);
        done();
    }
    function assertPreparationKnown(work) {
        if (work.unknown)
            throw Error('DISPATCH_PREPARATION_PHYSICAL_UNCONFIRMED');
        const check = (rows) => { for (let i = 0; i < rows.length; i++)
            if (rows[i].unknown || !rows[i].finishedRoot)
                throw Error('DISPATCH_PREPARATION_PHYSICAL_PENDING'); };
        check(work.physical.snapshot());
        check(helloPhysical.snapshot());
    }
    /** Current actual frontier only. The fixed Source must stop producing new
     * operations before using this cut; the future producer itself is excluded. */
    function waitPreparationKnown(work) {
        return promise(resolve => {
            const watched = createIntrinsicSet();
            const check = () => {
                const rows = work.physical.snapshot(), hello = helloPhysical.snapshot();
                for (let i = 0; i < hello.length; i++)
                    appendIntrinsic(rows, hello[i]);
                let known = !work.unknown;
                for (let i = 0; i < rows.length; i++) {
                    const row = rows[i];
                    if (row.unknown || !row.finishedRoot)
                        known = false;
                    if (!row.finishedRoot && !row.unknown && !watched.has(row)) {
                        watched.add(row);
                        appendIntrinsic(row.listeners, check);
                    }
                }
                if (known)
                    resolve();
            };
            check();
        });
    }
    function openPreparationWork(projectId, lookup, context) {
        local();
        if (!resolveWork || !observeWork || !sealWork || preparationGuardActive)
            throw Error('DISPATCH_PREPARATION_FIXED_SOURCE_REQUIRED');
        if (!context || typeof context !== 'object' || isProxy(context))
            throw Error('DISPATCH_PREPARATION_SCHEDULER_REQUIRED');
        const rows = descriptors(context);
        if (!exact(rows, ['requestSource', 'preparationProof', 'signal']))
            throw Error('DISPATCH_PREPARATION_SCHEDULER_REQUIRED');
        for (const name of ['requestSource', 'preparationProof', 'signal'])
            if (!own(rows[name], 'value'))
                throw Error('DISPATCH_PREPARATION_SCHEDULER_REQUIRED');
        const proof = rows.preparationProof.value, signal = rows.signal.value;
        if (rows.requestSource.value !== 'scheduler' || !proof || typeof proof !== 'object' || isProxy(proof) || isProxy(signal))
            throw Error('DISPATCH_PREPARATION_SCHEDULER_REQUIRED');
        apply(signalAborted, signal, []);
        if (apply(weakGet, workProofs, [proof]))
            throw Error('DISPATCH_PREPARATION_WORK_ALREADY_OPEN');
        if (typeof projectId !== 'string' || !projectId || projectId.length > 256 || projectId.trim() !== projectId || projectId.includes('\0'))
            throw Error('DISPATCH_BUSINESS_PROJECT_INVALID');
        const closed = data(lookup);
        if (!exact(closed, ['childKey', 'payloadHash']) || typeof closed.childKey !== 'string' || closed.childKey.length !== 87 || closed.childKey.slice(0, 23) !== 'default-dispatch-child:' || !hex(closed.childKey.slice(23)) || !hex(closed.payloadHash))
            throw Error('DISPATCH_PREPARATION_LOOKUP_INVALID');
        const work = inert({ physical: createIntrinsicSet(), producer: root(), projectId, lookup: closed, proof, signal, workId: '', sourceIncarnation: '', custody: inert({}), closed: false, sealed: false, unknown: false, sourceDepth: 0, observed: false, sealInvoked: false, cuts: [] });
        apply(weakSet, workProofs, [proof, work]);
        preparationWorks.add(work);
        apply(weakSet, acceptedPreparationProofs, [proof, freeze({ client, source: preparationSource, admission: preparationAdmission, scope, assertKnown() { assertPreparationKnown(work); }, waitKnown() { return waitPreparationKnown(work); }, assertCurrent() { if (terminal && errors.length)
                    throw errors[0]; if (disposed || work.unknown || work.closed)
                    throw Error('DISPATCH_PREPARATION_WORK_CLOSED'); preparationSignal(work); try {
                    active(true, work.physical);
                }
                catch (error) {
                    if (terminal && errors.length)
                        throw errors[0];
                    throw error;
                } preparationSignal(work); if (disposed || work.unknown || work.closed)
                    throw Error('DISPATCH_PREPARATION_WORK_CLOSED'); } })]);
        let observing = false;
        try {
            active(false, work.physical);
            preparationSignal(work);
            const raw = apply(resolveWork, preparationSource, [proof, freeze({ operation: 'open_work', scope, serviceOwner: owner, projectId, input: closed })]);
            work.producer.raw = raw;
            if (!raw || typeof raw !== 'object' || isProxy(raw) || isPromise(raw) || prototype(raw) !== null && prototype(raw) !== objectPrototype || ownKeys(raw).length !== 3) {
                retain(raw);
                preparationUnknown(work, raw);
                throw Error('DISPATCH_PREPARATION_WORK_UNKNOWN');
            }
            const fields = descriptors(raw);
            if (!exact(fields, ['workId', 'sourceIncarnation', 'custody']) || !own(fields.workId, 'value') || !own(fields.sourceIncarnation, 'value') || !own(fields.custody, 'value') || !hex(fields.workId.value) || !hex(fields.sourceIncarnation.value) || !fields.custody.value || typeof fields.custody.value !== 'object' || isProxy(fields.custody.value)) {
                retain(raw);
                preparationUnknown(work, raw);
                throw Error('DISPATCH_PREPARATION_WORK_UNKNOWN');
            }
            const custody = fields.custody.value;
            if (isPromise(custody) || prototype(custody) !== null || ownKeys(custody).length !== 0 || !isFrozen(custody)) {
                retain(custody);
                preparationUnknown(work, custody);
                throw Error('DISPATCH_PREPARATION_CUSTODY_UNKNOWN');
            }
            work.workId = fields.workId.value;
            work.sourceIncarnation = fields.sourceIncarnation.value;
            work.custody = custody;
            observing = true;
            sourceVoid(work, observeWork, [work.custody, (cut) => producerCut(work, cut)]);
            work.observed = true;
            if (work.sealed && !work.sealInvoked) {
                work.sealInvoked = true;
                sourceVoid(work, sealWork, [work.custody]);
            }
            preparationGuard(work, 'open_work', closed, false, () => false)();
            local();
            preparationSignal(work);
            const facade = freeze({ registerHost: () => hostCall(work, false), finishHostNoEffect: () => hostCall(work, true), readBasis: () => preparationCall(work, 'read_preparation_basis', closed), prepareIntent: (input) => preparationCall(work, 'prepare_intent', input), admitSend: (input) => preparationCall(work, 'admit_send', input), readCall: (input) => preparationCall(work, 'read_prepare_call', input), acknowledge: (input) => preparationCall(work, 'ack_prepared', input) });
            apply(weakSet, acceptedPreparationWorks, [facade, apply(weakGet, acceptedPreparationProofs, [proof])]);
            return facade;
        }
        catch (error) {
            if (!observing && !work.unknown) {
                work.closed = true;
                work.producer.complete();
            }
            throw error;
        }
    }
    const preparationFacet = preparationSource ? freeze({ openWork: openPreparationWork }) : undefined;
    function seal() {
        if (sealed)
            return;
        sealed = true;
        const works = preparationWorks.snapshot();
        for (let i = 0; i < works.length; i++) {
            const work = works[i];
            if (work.sealed)
                continue;
            work.sealed = true;
            if (!work.observed)
                continue;
            work.sealInvoked = true;
            try {
                sourceVoid(work, sealWork, [work.custody]);
            }
            catch { /* The producer remains strongly pending on an unconfirmed Source. */ }
        }
    }
    function afterKnown(rows, done) {
        let remaining = rows.length;
        if (!remaining) {
            done();
            return;
        }
        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            let counted = false;
            const check = () => { if (!counted && (row.finishedRoot || row.unknown)) {
                counted = true;
                if (--remaining === 0)
                    done();
            } };
            if (!row.finishedRoot && !row.unknown)
                appendIntrinsic(row.listeners, check);
            check();
        }
    }
    function join(rows) {
        // Private callback bookkeeping joins known native callbacks even if a SDK
        // poisoned ambient Promise constructors. No external then or accessor runs.
        return promise(resolve => {
            let remaining = rows.length;
            if (!remaining) {
                resolve();
                return;
            }
            for (let i = 0; i < rows.length; i++) {
                const row = rows[i];
                let counted = false;
                const check = () => { if (!counted && (row.finishedRoot || row.unknown)) {
                    counted = true;
                    if (--remaining === 0)
                        resolve();
                } };
                if (!row.finishedRoot && !row.unknown)
                    appendIntrinsic(row.listeners, check);
                check();
            }
        });
    }
    function cleanup() { if (disposed)
        return; disposed = true; for (let i = 0; i < cleanups.length; i++)
        try {
            cleanups[i]();
        }
        catch (error) {
            fail(error);
        } }
    function sealAndDrainPrefix() {
        if (closing)
            return closing;
        let resolve, rejectValue;
        const result = promise((yes, no) => { resolve = yes; rejectValue = no; });
        closing = result;
        closeStarted = true;
        seal();
        const initial = roots.snapshot(), drainRoot = root();
        observe(drainRoot, async () => {
            try {
                // Every pre-seal call includes its hello-to-request continuation. They
                // cannot issue fresh requests after seal; their existing sends stay owned.
                await checked(join(initial));
                // A producer can register a genuine continuation while close is waiting.
                // Its cut closes new publishers; join those actual late RPC roots too.
                await checked(join(roots.snapshot().filter(row => row !== drainRoot)));
                if (!terminal) {
                    const hello = prepareHello(true);
                    await checked(hello);
                    active(true);
                    const response = wire({ protocol, type: 'seal_prefix', scope, nonce: sessionNonce, instance, throughId: sequence, sealNonce: nonce() }, () => active(true), true);
                    await checked(response);
                }
                await checked(join(wires.snapshot()));
                await checked(join(tails.snapshot()));
                cleanup();
                await checked(join(tails.snapshot()));
                if (unknowns.size)
                    throw Error('DISPATCH_BUSINESS_CLOSE_UNCONFIRMED', { cause: errors[0] });
                if (errors.length)
                    throw aggregateIntrinsicErrors(errors, 'DISPATCH_BUSINESS_CLOSE_FAILED');
                resolve();
            }
            catch (error) {
                // An invalid Promise observer is not a completed callback frontier. This
                // fallback uses only private notifications and owns its future off SDKs.
                const fallback = root();
                afterKnown(initial, () => afterKnown(wires.snapshot(), () => afterKnown(tails.snapshot(), () => {
                    cleanup();
                    afterKnown(tails.snapshot(), () => { rejectValue(error); fallback.complete(); });
                })));
            }
        });
        return result;
    }
    const client = freeze({ readPlan: (projectId, context) => call('read_plan', projectId, null, context),
        captureDefaultDispatch: (projectId, input, context) => call('capture_default_dispatch', projectId, input, context),
        readOperation: (projectId, input, context) => call('read_operation', projectId, input, context), seal, sealAndDrainPrefix });
    function deliverHello() {
        let resolve, rejectValue;
        const result = promise((yes, no) => { resolve = yes; rejectValue = no; }), row = root();
        observe(row, async () => { try {
            active();
            const hello = await checked(prepareHello());
            currentHello(hello);
            resolve(hello);
        }
        catch (error) {
            rejectValue(error);
        } });
        return result;
    }
    apply(weakSet, clients, [client, freeze({ readPreparationProof(proof) { return proof && typeof proof === 'object' ? apply(weakGet, acceptedPreparationProofs, [proof]) : undefined; }, prepare: deliverHello, assertCurrent: currentHello, assertPreparationCurrent: preparationHelloCurrent, preparationSource, preparationAdmission, preparationFacet, dshAdmission, dshFacet })]);
    let childClients = apply(weakGet, children, [child]);
    if (!childClients) {
        childClients = createIntrinsicSet();
        apply(weakSet, children, [child, childClients]);
    }
    childClients.add({ scope, client });
    return client;
}
