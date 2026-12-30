import { createIntrinsicSet } from '../verification/intrinsic-async-collection.js';
import { createRoomTurnCustody } from '../verification/original-sdk-custody.js';
import { request as httpsRequest } from 'node:https';
import { ClientRequest, IncomingMessage, request as httpRequest } from 'node:http';
import { EventEmitter } from 'node:events';
import { types } from 'node:util';
const NativePromise = Promise, then = Promise.prototype.then, resolvePromise = Promise.resolve;
const apply = Reflect.apply, own = Object.hasOwn, descriptor = Object.getOwnPropertyDescriptor;
const freezePhysical = Object.freeze, createPhysical = Object.create;
const mapEntries = Map.prototype.entries, mapNext = Object.getPrototypeOf(new Map().entries()).next;
const setValues = Set.prototype.values, setNext = Object.getPrototypeOf(new Set().values()).next;
const mapSize = Object.getOwnPropertyDescriptor(Map.prototype, 'size').get;
const keys = Reflect.ownKeys, proto = Object.getPrototypeOf, define = Object.defineProperty;
const objectPrototype = Object.prototype, functionPrototype = Function.prototype, isProxy = types.isProxy;
const isPromise = types.isPromise, isNativeMap = types.isMap, isNativeSet = types.isSet, isNativeError = types.isNativeError;
const nativeString = String;
const NativeError = Error, NativeDOMException = DOMException, NativeURL = URL, NativeRequest = Request;
const nativeDomPrototype = NativeDOMException.prototype;
const NativeResponse = Response, NativeHeaders = Headers, NativeStream = ReadableStream, NativeBytes = Uint8Array;
const requestNative = httpsRequest, requestHttpNative = httpRequest, nativeEnd = ClientRequest.prototype.end;
const destroyRequest = ClientRequest.prototype.destroy, destroyResponse = IncomingMessage.prototype.destroy;
const incomingOn = IncomingMessage.prototype.on;
const on = EventEmitter.prototype.on, remove = EventEmitter.prototype.removeListener;
const signalThrow = AbortSignal.prototype.throwIfAborted, signalAny = AbortSignal.any;
const addAbort = EventTarget.prototype.addEventListener, removeAbort = EventTarget.prototype.removeEventListener;
const deleteHeader = Headers.prototype.delete, setHeader = Headers.prototype.set, appendHeader = Headers.prototype.append;
const streamEnqueue = ReadableStreamDefaultController.prototype.enqueue, streamError = ReadableStreamDefaultController.prototype.error, streamClose = ReadableStreamDefaultController.prototype.close;
const setTimer = setTimeout, clearTimer = clearTimeout;
const NativeWeakMap = WeakMap, weakGet = WeakMap.prototype.get, weakSet = WeakMap.prototype.set;
const ownedFetches = new NativeWeakMap();
const ownedResponses = new NativeWeakMap();
const physicalReplies = new NativeWeakMap();
const fetchRequests = new NativeWeakMap();
/** Actual original response/body/close receipt. No copied status/closed DTO can
 * establish this membership or turn an unknown visible tail into completion. */
export function readOriginalSingleRequestPhysicalReceipt(receipt) {
    const row = apply(weakGet, physicalReplies, [receipt]);
    if (!row)
        throw new NativeError('SINGLE_REQUEST_ORIGINAL_PHYSICAL_RECEIPT_REQUIRED');
    const assertKnown = () => { if (!row.known())
        throw new NativeError('SINGLE_REQUEST_PHYSICAL_UNCONFIRMED'); };
    assertKnown();
    return freezePhysical({ kind: 'single_request_physical_receipt_v1', destination: row.destination, method: row.method, requestBody: row.requestBody, status: row.status, assertKnown });
}
const sourceFailures = new NativeWeakMap();
const responseStatus = descriptor(Response.prototype, 'status').get, responseHeaders = descriptor(Response.prototype, 'headers').get;
const responseBytes = Response.prototype.arrayBuffer, headerGet = Headers.prototype.get;
const NativeMap = Map, mapGet = Map.prototype.get, mapSet = Map.prototype.set;
const rejected = () => new NativeError('SEMANTIC_SINGLE_REQUEST_REJECTED');
const resolved = () => apply(resolvePromise, NativePromise, [undefined]);
const follow = (value, yes, no) => apply(then, value, [yes, no]);
function data(target, key, value) { define(target, key, { __proto__: null, value, enumerable: true, configurable: true, writable: true }); }
function hooksAtBirth(options) {
    if (isProxy(options))
        throw rejected();
    const option = descriptor(options, 'sourceHooks');
    if (!option)
        return;
    if (!own(option, 'value'))
        throw rejected();
    if (option.value === undefined)
        return;
    const value = option.value;
    if (!value || typeof value !== 'object' || isProxy(value) || proto(value) !== objectPrototype && proto(value) !== null)
        throw rejected();
    const names = keys(value);
    if (names.length !== 2)
        throw rejected();
    let before, observe;
    for (let i = 0; i < names.length; i++) {
        const key = names[i];
        if (key !== 'beforeTransport' && key !== 'observeRawFailure')
            throw rejected();
        const row = descriptor(value, key);
        if (!row || !own(row, 'value') || !row.enumerable || typeof row.value !== 'function' || isProxy(row.value)
            || types.isAsyncFunction(row.value) || proto(row.value) !== functionPrototype)
            throw rejected();
        if (key === 'beforeTransport')
            before = row.value;
        else
            observe = row.value;
    }
    if (!before || !observe)
        throw rejected();
    return { receiver: value, before, observe };
}
const resourceGateSetters = new NativeWeakMap();
/** Narrowing lifecycle hooks only. Presence is never a capacity or Source grant. */
export function attachOriginalSingleRequestResourceGate(fetch, gate) {
    const install = apply(weakGet, resourceGateSetters, [fetch]);
    if (!install)
        throw rejected();
    install(gate);
}
function captureResourceGate(value) {
    if (!value || typeof value !== 'object' || isProxy(value) || proto(value) !== objectPrototype && proto(value) !== null)
        throw rejected();
    const names = keys(value);
    if (names.length !== 3)
        throw rejected();
    let before, after, observe;
    for (let i = 0; i < names.length; i++) {
        const name = names[i], row = descriptor(value, name);
        if (!row || !own(row, 'value') || !row.enumerable || typeof row.value !== 'function' || isProxy(row.value) || types.isAsyncFunction(row.value) || proto(row.value) !== functionPrototype)
            throw rejected();
        if (name === 'beforeSource')
            before = row.value;
        else if (name === 'afterSourceLocal')
            after = row.value;
        else if (name === 'observeRawFailure')
            observe = row.value;
        else
            throw rejected();
    }
    if (!before || !after || !observe)
        throw rejected();
    return { receiver: value, before, after, observe };
}
const signalAborted = descriptor(AbortSignal.prototype, 'aborted').get;
const brokerOrigin = 'http://127.0.0.1:4318/rooms/admission-control/';
const brokerTokenHeader = 'x-intent-broker-room-token';
/** Fixed local control transport only. This factory does not authenticate a
 * Broker command or confer Main/Source authority. No URL/profile override. */
export function createBrokerAdmissionLoopbackFetch(options) {
    if (!options || typeof options !== 'object' || isProxy(options)
        || proto(options) !== objectPrototype && proto(options) !== null)
        throw rejected();
    const names = keys(options);
    if (names.length !== 3)
        throw rejected();
    const values = createPhysical(null);
    for (const name of names) {
        if (name !== 'action' && name !== 'expectedBody' && name !== 'signal')
            throw rejected();
        const row = descriptor(options, name);
        if (!row || !own(row, 'value') || !row.enumerable)
            throw rejected();
        data(values, name, row.value);
    }
    if (values.action !== 'baseline' && values.action !== 'apply' && values.action !== 'read'
        || typeof values.expectedBody !== 'string' || Buffer.byteLength(values.expectedBody) > 16 * 1024
        || !values.signal || typeof values.signal !== 'object' || isProxy(values.signal))
        throw rejected();
    // Native brand check only, without invoking caller properties.
    apply(signalAborted, values.signal, []);
    const fixed = createPhysical(null);
    data(fixed, 'destination', brokerOrigin + values.action);
    data(fixed, 'expectedBody', values.expectedBody);
    data(fixed, 'method', 'POST');
    data(fixed, 'signal', values.signal);
    data(fixed, 'timeoutMs', 30000);
    data(fixed, 'maxResponseBytes', 32 * 1024);
    return createSingleRequestFetch(fixed, true);
}
function captureBrokerInit(input, init, destination, body, signal) {
    if (typeof input !== 'string' || input !== destination || !init || typeof init !== 'object' || isProxy(init)
        || proto(init) !== objectPrototype && proto(init) !== null)
        throw rejected();
    const captured = createPhysical(null);
    for (const name of keys(init)) {
        if (name !== 'method' && name !== 'body' && name !== 'headers' && name !== 'signal' && name !== 'redirect' && name !== 'cache')
            throw rejected();
        const row = descriptor(init, name);
        if (!row || !own(row, 'value') || !row.enumerable)
            throw rejected();
        data(captured, name, row.value);
    }
    if (captured.method !== 'POST' || captured.body !== body
        || own(captured, 'signal') && captured.signal !== signal
        || own(captured, 'redirect') && captured.redirect !== 'error'
        || own(captured, 'cache') && captured.cache !== 'no-store')
        throw rejected();
    const headers = captured.headers;
    if (!headers || typeof headers !== 'object' || isProxy(headers)
        || proto(headers) !== objectPrototype && proto(headers) !== null || keys(headers).length !== 2)
        throw rejected();
    const copiedHeaders = createPhysical(null);
    for (const name of keys(headers)) {
        if (name !== brokerTokenHeader && name !== 'content-type')
            throw rejected();
        const row = descriptor(headers, name);
        if (!row || !own(row, 'value') || !row.enumerable || typeof row.value !== 'string')
            throw rejected();
        data(copiedHeaders, name, row.value);
    }
    if (!copiedHeaders[brokerTokenHeader] || copiedHeaders['content-type'] !== 'application/json')
        throw rejected();
    return { method: 'POST', body, signal, redirect: 'error', cache: 'no-store', headers: copiedHeaders };
}
/** One physical native HTTPS request. No redirects/retries; not an authorization issuer. */
export function createSingleRequestHttpsFetch(options) {
    return createSingleRequestFetch(options, false);
}
/** Shared physical engine. The local-control selector is never a public option. */
function createSingleRequestFetch(options, brokerControl) {
    const hooks = hooksAtBirth(options);
    const { destination: destinationInput, expectedBody, method: configuredMethod, signal, timeoutMs, maxResponseBytes, certificateAuthority: ca, trackPhysicalDrain, transportProfile } = options;
    const destination = new NativeURL(destinationInput);
    const modelStream = transportProfile === 'model_stream_v1';
    if (transportProfile !== undefined && !modelStream)
        throw rejected();
    if (destination.protocol !== 'https:' && (!(modelStream || brokerControl) || destination.protocol !== 'http:') || destination.username || destination.password || destination.hash || destination.href !== destinationInput
        || typeof expectedBody !== 'string' || Buffer.byteLength(expectedBody) > (modelStream ? 64 : 16) * 1024 * 1024 || !Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > (modelStream ? 2147483647 : 120000)
        || !Number.isSafeInteger(maxResponseBytes) || maxResponseBytes < 1 || maxResponseBytes > (modelStream ? 256 : 16) * 1024 * 1024)
        throw rejected();
    const expectedMethod = configuredMethod ?? 'POST';
    if (expectedMethod !== 'POST' && expectedMethod !== 'GET' || expectedMethod === 'GET' && expectedBody !== '')
        throw rejected();
    let claimed = false, resourceGate;
    const owner = {};
    const execute = async (input, init) => {
        if (claimed)
            throw rejected();
        claimed = true;
        if (brokerControl)
            init = captureBrokerInit(input, init, destination.href, expectedBody, signal);
        const tracked = brokerControl || !!hooks || !!resourceGate;
        if (input instanceof NativeRequest)
            throw rejected();
        const url = String(input), method = init?.method ?? 'GET';
        if (url !== destination.href || method !== expectedMethod)
            throw rejected();
        const signals = [];
        if (signal)
            signals[signals.length] = signal;
        if (init?.signal)
            signals[signals.length] = init.signal;
        const combined = apply(signalAny, AbortSignal, [signals]);
        apply(signalThrow, combined, []);
        const body = expectedMethod === 'GET' && init?.body === undefined ? '' : init?.body;
        apply(signalThrow, combined, []);
        if (typeof body !== 'string' || body !== expectedBody)
            throw rejected();
        const headers = new NativeHeaders(init?.headers), protectedNames = ['host', 'content-length', 'transfer-encoding', 'connection', 'expect', 'upgrade'];
        for (let i = 0; i < protectedNames.length; i++)
            apply(deleteHeader, headers, [protectedNames[i]]);
        apply(setHeader, headers, ['content-length', String(Buffer.byteLength(body))]);
        apply(setHeader, headers, ['accept-encoding', 'identity']);
        apply(setHeader, headers, ['connection', 'close']);
        return new NativePromise((resolve, reject) => {
            let request, response, controller;
            let done = false, bodyCancelled = false, received = 0, cleanupStarted = false, completion, generation = 0, requestEntered = false;
            let requestClosed = resolved(), socketClosed = resolved(), responseClosed = resolved();
            const sdk = tracked ? createRoomTurnCustody() : undefined;
            const sdkResources = [], publicResources = createIntrinsicSet();
            const nodeBirths = new NativeWeakMap();
            const accessorCandidates = [];
            const sdkCalls = [];
            const observedSdkPromises = createIntrinsicSet();
            const opaqueMarker = () => { };
            const localAbortErrors = new NativeWeakMap();
            const scanningLocalErrors = createIntrinsicSet();
            function transportAbort(message) {
                const error = new NativeDOMException(message, 'AbortError');
                apply(weakSet, localAbortErrors, [error, descriptor(error, 'stack')]);
                return error;
            }
            function inventoryFailure(raw) {
                if (raw !== null && (typeof raw === 'object' || typeof raw === 'function')) {
                    let held = false;
                    for (let i = 0; i < sdkResources.length; i++)
                        if (sdkResources[i] === raw)
                            held = true;
                    if (!held)
                        data(sdkResources, nativeString(sdkResources.length), raw);
                }
                const birth = apply(weakGet, localAbortErrors, [raw]);
                if (!birth || !raw || typeof raw !== 'object') {
                    if (raw && typeof raw === 'object' && !isProxy(raw) && proto(raw) === nativeDomPrototype)
                        opaqueSdk(raw);
                    else
                        sdk?.inventory(raw);
                    return;
                }
                if (scanningLocalErrors.has(raw))
                    return;
                scanningLocalErrors.add(raw);
                try {
                    const names = keys(raw);
                    for (let i = 0; i < names.length; i++) {
                        const key = names[i], row = descriptor(raw, key);
                        if (key === 'stack' && row && !own(row, 'value') && !own(birth, 'value') && sameAccessor(birth, row)) {
                            if (row.get)
                                scanResources([row.get]);
                            if (row.set)
                                scanResources([row.set]);
                        }
                        else if (row && own(row, 'value'))
                            sdk?.inventory(row.value);
                        else {
                            opaqueSdk(raw);
                            if (row?.get)
                                scanResources([row.get]);
                            if (row?.set)
                                scanResources([row.set]);
                        }
                    }
                    const current = descriptor(raw, 'stack');
                    if (!current || !own(birth, 'value') && !sameAccessor(birth, current))
                        opaqueSdk(raw);
                }
                finally {
                    scanningLocalErrors.delete(raw);
                }
            }
            let graphDrain;
            function opaqueSdk(raw) {
                sdk?.inventory(raw);
                sdk?.inventory(opaqueMarker);
            }
            function sameAccessor(a, b) {
                return !own(b, 'value') && a.get === b.get && a.set === b.set
                    && a.enumerable === b.enumerable && a.configurable === b.configurable;
            }
            // Fixed Node transport resources are not DTOs. Keep their original graph
            // and inventory data tails immediately, without reading any accessor.
            // An internal Native accessor is pending until the actual closed-resource
            // consumer proves that its node is no longer reachable from any of the
            // three original public transport roots. Public-root accessors never get
            // this treatment, even if the SDK later removes them.
            function scanResources(start, final = false) {
                const seen = createIntrinsicSet(), work = [];
                for (let i = 0; i < start.length; i++)
                    data(work, nativeString(work.length), { value: start[i], depth: 0 });
                for (let i = 0; i < work.length; i++) {
                    const { value, depth } = work[i];
                    if (value === null || typeof value !== 'object' && typeof value !== 'function')
                        continue;
                    if (seen.has(value))
                        continue;
                    seen.add(value);
                    if (seen.size > 100000 || depth > 128 || isProxy(value)) {
                        opaqueSdk(value);
                        continue;
                    }
                    if (isPromise(value)) {
                        observedSdkPromises.add(value);
                        sdk?.inventory(value);
                        continue;
                    }
                    if (isNativeError(value) || apply(weakGet, localAbortErrors, [value])) {
                        inventoryFailure(value);
                        continue;
                    }
                    let names;
                    try {
                        names = keys(value);
                    }
                    catch (error) {
                        opaqueSdk(error);
                        continue;
                    }
                    let birth = apply(weakGet, nodeBirths, [value]);
                    const first = !birth;
                    if (!birth) {
                        birth = new NativeMap();
                        apply(weakSet, nodeBirths, [value, birth]);
                    }
                    if (isNativeMap(value) || isNativeSet(value)) {
                        const iterator = apply(isNativeMap(value) ? mapEntries : setValues, value, []);
                        for (;;) {
                            const next = apply(isNativeMap(value) ? mapNext : setNext, iterator, []);
                            if (next.done)
                                break;
                            if (isNativeMap(value)) {
                                const pair = next.value;
                                data(work, nativeString(work.length), { value: pair[0], depth: depth + 1 });
                                data(work, nativeString(work.length), { value: pair[1], depth: depth + 1 });
                            }
                            else
                                data(work, nativeString(work.length), { value: next.value, depth: depth + 1 });
                        }
                    }
                    for (let j = 0; j < names.length; j++) {
                        const key = names[j];
                        let row;
                        try {
                            row = descriptor(value, key);
                        }
                        catch (error) {
                            opaqueSdk(error);
                            continue;
                        }
                        if (!row) {
                            opaqueSdk(value);
                            continue;
                        }
                        const old = apply(mapGet, birth, [key]);
                        if (first)
                            apply(mapSet, birth, [key, row]);
                        if (own(row, 'value')) {
                            if (old && !own(old, 'value'))
                                opaqueSdk(value);
                            data(work, nativeString(work.length), { value: row.value, depth: depth + 1 });
                        }
                        else {
                            if (publicResources.has(value) || !first && (!old || !sameAccessor(old, row)))
                                opaqueSdk(value);
                            if (first)
                                data(accessorCandidates, nativeString(accessorCandidates.length), { node: value, key, row });
                            data(work, nativeString(work.length), { value: row.get, depth: depth + 1 });
                            data(work, nativeString(work.length), { value: row.set, depth: depth + 1 });
                        }
                    }
                    // Removed/replaced accessor facts stay retained. Only a detached
                    // original internal node can be consumed after all three real closes.
                    const birthIterator = apply(mapEntries, birth, []);
                    for (;;) {
                        const next = apply(mapNext, birthIterator, []);
                        if (next.done)
                            break;
                        const key = next.value[0], old = next.value[1];
                        if (!own(old, 'value')) {
                            const current = descriptor(value, key);
                            if (!current || !sameAccessor(old, current))
                                opaqueSdk(value);
                        }
                    }
                }
                if (final)
                    for (let i = 0; i < accessorCandidates.length; i++) {
                        const candidate = accessorCandidates[i];
                        if (seen.has(candidate.node))
                            opaqueSdk(candidate.node);
                    }
            }
            function holdResource(value, publicRoot = false) {
                if (!sdk || value === null || typeof value !== 'object' && typeof value !== 'function')
                    return;
                let held = false;
                for (let i = 0; i < sdkResources.length; i++)
                    if (sdkResources[i] === value)
                        held = true;
                if (!held)
                    data(sdkResources, nativeString(sdkResources.length), value);
                if (publicRoot)
                    publicResources.add(value);
                scanResources([value]);
            }
            function resourceCall(fn, receiver, args, publicRoot = false) {
                const call = createPhysical(null);
                data(sdkCalls, nativeString(sdkCalls.length), call);
                data(call, 'receiver', receiver);
                data(call, 'method', fn);
                data(call, 'args', args);
                holdResource(args);
                holdResource(fn);
                try {
                    const raw = apply(fn, receiver, args);
                    data(call, 'raw', raw);
                    holdResource(raw, publicRoot);
                    if (publicRoot && (!raw || typeof raw !== 'object' || isProxy(raw)))
                        throw rejected();
                    return raw;
                }
                catch (error) {
                    data(call, 'error', error);
                    inventoryFailure(error);
                    throw error;
                }
            }
            function callback(fn) {
                if (!sdk)
                    return fn;
                const wrapped = function (...args) {
                    const call = createPhysical(null);
                    data(sdkCalls, nativeString(sdkCalls.length), call);
                    data(call, 'receiver', this);
                    data(call, 'args', args);
                    holdResource(args);
                    try {
                        holdResource(fn);
                        holdResource(wrapped);
                        const raw = apply(fn, this, args);
                        data(call, 'raw', raw);
                        if (raw !== undefined) {
                            sdk.inventory(raw);
                            secondary('sdk_callback_nonvoid', raw);
                        }
                    }
                    catch (error) {
                        data(call, 'error', error);
                        inventoryFailure(error);
                        secondary('sdk_callback', error);
                        if (!done)
                            void fail(rejected(), error);
                    }
                    finally {
                        holdResource(fn);
                        holdResource(wrapped);
                    }
                };
                holdResource(fn);
                holdResource(wrapped);
                return wrapped;
            }
            function listen(fn, receiver, name, listener) {
                resourceCall(fn, receiver, [name, callback(listener)]);
            }
            const failure = { primaryPresent: false, primary: undefined, secondary: [], unknown: false };
            const secondary = (kind, raw) => {
                inventoryFailure(raw);
                failure.unknown = true;
                data(failure.secondary, String(failure.secondary.length), { kind, raw });
                if (kind !== 'observer_throw' && kind !== 'observer_nonvoid') {
                    if (!failure.primaryPresent) {
                        failure.primaryPresent = true;
                        failure.primary = raw;
                    }
                    if (kind !== 'sdk_inventory')
                        observe(raw);
                }
            };
            const remember = (raw) => { inventoryFailure(raw); if (!failure.primaryPresent) {
                failure.primaryPresent = true;
                failure.primary = raw;
            }
            else
                data(failure.secondary, String(failure.secondary.length), { kind: 'transport_failure', raw }); };
            const observedFailures = createIntrinsicSet();
            const observe = (raw) => {
                if (observedFailures.has(raw))
                    return;
                observedFailures.add(raw);
                if (hooks)
                    try {
                        const result = apply(hooks.observe, hooks.receiver, [raw]);
                        if (result !== undefined)
                            secondary('observer_nonvoid', result);
                    }
                    catch (error) {
                        secondary('observer_throw', error);
                    }
                if (resourceGate)
                    try {
                        const result = apply(resourceGate.observe, resourceGate.receiver, [raw]);
                        if (result !== undefined)
                            secondary('observer_nonvoid', result);
                    }
                    catch (error) {
                        secondary('observer_throw', error);
                    }
            };
            const asSourceError = (ordinary) => {
                if (!tracked)
                    return ordinary;
                const error = new NativeError('SEMANTIC_SINGLE_REQUEST_SOURCE_FAILED');
                define(error, 'cause', { __proto__: null, value: failure, enumerable: false, configurable: true });
                apply(weakSet, sourceFailures, [error, failure]);
                // This function runs only after the real drain. Its private receipt is
                // transport fate, independent of permission or monetary settlement.
                apply(weakSet, physicalReplies, [error, { fetch: execute, destination: destinationInput, method: expectedMethod, requestBody: expectedBody, status: 0, known: () => !failure.unknown }]);
                return error;
            };
            const drain = async () => {
                let before;
                do {
                    before = generation;
                    await requestClosed;
                    await socketClosed;
                    await responseClosed;
                } while (before !== generation);
                if (sdk) {
                    if (!graphDrain)
                        graphDrain = (async () => {
                            for (;;) {
                                scanResources(sdkResources);
                                scanResources(publicResources.snapshot(), true);
                                for (let i = 0; i < accessorCandidates.length; i++) {
                                    const candidate = accessorCandidates[i], current = descriptor(candidate.node, candidate.key);
                                    if (!current || !sameAccessor(candidate.row, current))
                                        opaqueSdk(candidate.node);
                                    if (candidate.row.get)
                                        scanResources([candidate.row.get]);
                                    if (candidate.row.set)
                                        scanResources([candidate.row.set]);
                                }
                                const before = observedSdkPromises.size + sdkCalls.length;
                                await sdk.waitPhysicalKnown();
                                scanResources(sdkResources);
                                scanResources(publicResources.snapshot(), true);
                                for (let i = 0; i < accessorCandidates.length; i++) {
                                    const candidate = accessorCandidates[i];
                                    if (candidate.row.get)
                                        scanResources([candidate.row.get]);
                                    if (candidate.row.set)
                                        scanResources([candidate.row.set]);
                                }
                                await sdk.waitKnown();
                                if (before === observedSdkPromises.size + sdkCalls.length)
                                    break;
                            }
                        })();
                    try {
                        await graphDrain;
                    }
                    catch (raw) {
                        secondary('sdk_inventory', raw);
                    }
                }
            };
            const closed = (handle) => new NativePromise(yes => {
                const listener = () => { try {
                    apply(remove, handle, ['close', listener]);
                }
                catch (error) {
                    secondary('cleanup_failure', error);
                }
                finally {
                    yes();
                } };
                listen(on, handle, 'close', listener);
            });
            const clear = () => {
                try {
                    clearTimer(timer);
                }
                catch (error) {
                    secondary('cleanup_failure', error);
                }
                try {
                    apply(removeAbort, combined, ['abort', abort]);
                }
                catch (error) {
                    secondary('cleanup_failure', error);
                }
            };
            const destroy = () => {
                if (request)
                    try {
                        if (tracked)
                            resourceCall(destroyRequest, request, []);
                        else
                            request.destroy();
                    }
                    catch (error) {
                        secondary('request_destroy', error);
                    }
                if (response)
                    try {
                        if (tracked)
                            resourceCall(destroyResponse, response, []);
                        else
                            response.destroy();
                    }
                    catch (error) {
                        secondary('response_destroy', error);
                    }
            };
            const fail = (ordinary, raw) => {
                remember(raw);
                observe(raw);
                if (cleanupStarted)
                    return completion;
                cleanupStarted = true;
                done = true;
                // Observer failure is contained above. Every cleanup component still runs.
                let finish;
                completion = new NativePromise(yes => { finish = yes; });
                try {
                    clear();
                }
                finally {
                    try {
                        destroy();
                    }
                    finally {
                        const physical = drain();
                        void follow(physical, () => {
                            const error = asSourceError(ordinary);
                            try {
                                if (controller && !bodyCancelled)
                                    apply(streamError, controller, [error]);
                            }
                            catch (caught) {
                                secondary('cleanup_failure', caught);
                            }
                            reject(error);
                            finish();
                        }, error => { secondary('drain_failure', error); reject(asSourceError(ordinary)); finish(); });
                    }
                }
                return completion;
            };
            const gate = (phase) => {
                if (resourceGate) {
                    const result = apply(resourceGate.before, resourceGate.receiver, [phase]);
                    if (result !== undefined) {
                        failure.unknown = true;
                        throw result;
                    }
                }
                if (hooks) {
                    const result = apply(hooks.before, hooks.receiver, [phase]);
                    if (result !== undefined) {
                        failure.unknown = true;
                        throw result;
                    }
                }
                if (resourceGate) {
                    const result = apply(resourceGate.after, resourceGate.receiver, [phase]);
                    if (result !== undefined) {
                        failure.unknown = true;
                        throw result;
                    }
                }
                apply(signalThrow, combined, []);
                if (done)
                    throw rejected();
            };
            const abort = () => { const error = transportAbort('Summary request aborted'); void fail(error, error); };
            const timer = setTimer(() => { const error = new NativeError('SEMANTIC_SINGLE_REQUEST_TIMEOUT'); fail(error, error); }, timeoutMs);
            apply(addAbort, combined, ['abort', abort, { once: true }]);
            if (combined.aborted) {
                abort();
                return;
            }
            try {
                const requestOptions = {
                    method: expectedMethod, headers: Object.fromEntries(headers), agent: false, ALPNProtocols: ['http/1.1'], rejectUnauthorized: true, ...(ca === undefined ? {} : { ca }),
                };
                gate('connect');
                requestEntered = true;
                request = resourceCall(destination.protocol === 'https:' ? requestNative : requestHttpNative, undefined, [destination, requestOptions, callback((incoming) => {
                        response = incoming;
                        resourceCall(() => incoming, undefined, [], true);
                        responseClosed = closed(incoming);
                        generation++;
                        if (done) {
                            try {
                                apply(destroyResponse, incoming, []);
                            }
                            catch (error) {
                                secondary('response_destroy', error);
                            }
                            return;
                        }
                        if (sdk)
                            sdk.local();
                        const status = incoming.statusCode ?? 0;
                        if (status < 200 || status > 599 || incoming.headers['content-encoding'] && incoming.headers['content-encoding'] !== 'identity') {
                            const error = rejected();
                            fail(error, error);
                            return;
                        }
                        const responseHeaders = new NativeHeaders();
                        for (let i = 0; i < incoming.rawHeaders.length; i += 2)
                            apply(appendHeader, responseHeaders, [incoming.rawHeaders[i], incoming.rawHeaders[i + 1]]);
                        const stream = new NativeStream({ start(c) { controller = c; }, cancel() { bodyCancelled = true; const error = transportAbort('Summary response cancelled'); return fail(error, error); } });
                        listen(incomingOn, incoming, 'data', (chunk) => {
                            if (done)
                                return;
                            received += chunk.byteLength;
                            if (received > maxResponseBytes) {
                                const error = new NativeError('SEMANTIC_SINGLE_RESPONSE_TOO_LARGE');
                                fail(error, error);
                                return;
                            }
                            try {
                                apply(streamEnqueue, controller, [new NativeBytes(chunk)]);
                            }
                            catch (error) {
                                fail(rejected(), error);
                            }
                        });
                        listen(incomingOn, incoming, 'end', () => {
                            if (done)
                                return;
                            done = true;
                            clear();
                            destroy();
                            completion = follow(drain(), () => {
                                try {
                                    if (!bodyCancelled) {
                                        if (tracked && failure.unknown)
                                            apply(streamError, controller, [asSourceError(rejected())]);
                                        else
                                            apply(streamClose, controller, []);
                                    }
                                }
                                catch (error) {
                                    secondary('cleanup_failure', error);
                                }
                            });
                        });
                        listen(incomingOn, incoming, 'error', (raw) => { void fail(new NativeError('SEMANTIC_SINGLE_RESPONSE_INTERRUPTED'), raw); });
                        listen(incomingOn, incoming, 'aborted', () => { const error = new NativeError('SEMANTIC_SINGLE_RESPONSE_INTERRUPTED'); void fail(error, error); });
                        try {
                            const noBody = status === 204 || status === 205 || status === 304;
                            const result = new NativeResponse(noBody ? null : stream, { status, headers: responseHeaders });
                            const slots = new NativeMap(), names = keys(result);
                            for (let i = 0; i < names.length; i++)
                                apply(mapSet, slots, [names[i], descriptor(result, names[i])]);
                            apply(weakSet, ownedResponses, [result, { owner, slots, async drain() { await drain(); if (completion)
                                        await completion; }, known: () => done && !failure.unknown, diagnostic: () => { const kinds = []; for (let i = 0; i < failure.secondary.length; i++)
                                        kinds[i] = failure.secondary[i].kind; return { terminal: done, unknown: failure.unknown, secondaryKinds: kinds }; } }]);
                            if (noBody)
                                void follow(drain(), () => { if (tracked && failure.unknown)
                                    reject(asSourceError(rejected()));
                                else
                                    resolve(result); });
                            else
                                resolve(result);
                        }
                        catch (error) {
                            fail(rejected(), error);
                        }
                    })], true);
                requestClosed = closed(request);
                generation++;
                listen(on, request, 'socket', (socket) => { resourceCall(() => socket, undefined, [], true); socketClosed = closed(socket); generation++; });
                listen(on, request, 'error', (raw) => { void fail(new NativeError('SEMANTIC_SINGLE_REQUEST_FAILED'), raw); });
                trackPhysicalDrain?.(drain());
                // Preserve the existing registration-after-abort check; the fixed gate repeats it.
                apply(signalThrow, combined, []);
                if (sdk) {
                    scanResources(sdkResources);
                    sdk.local();
                }
                gate('send');
                if (tracked)
                    resourceCall(nativeEnd, request, [body]);
                else
                    request.end(body);
            }
            catch (error) {
                if (requestEntered && !request)
                    secondary('request_constructor_unconfirmed', error);
                fail(rejected(), error);
            }
        });
    };
    apply(weakSet, resourceGateSetters, [execute, (value) => { if (claimed || resourceGate)
            throw rejected(); resourceGate = captureResourceGate(value); }]);
    apply(weakSet, ownedFetches, [execute, owner]);
    apply(weakSet, fetchRequests, [execute, { destination: destinationInput, method: expectedMethod, requestBody: expectedBody }]);
    return execute;
}
/** Narrowing-only classification of this package's original error. Never an authority or successful-close proof. */
export function isSingleRequestSourceUnknown(raw) {
    if (!raw || typeof raw !== 'object' || isProxy(raw))
        return false;
    const record = apply(weakGet, sourceFailures, [raw]);
    return record?.unknown === true;
}
/** Original-instance custody and real body/close only. This marker grants neither A authority nor Native qualification. */
export async function readSingleRequestOwnedReply(fetch, raw) {
    if (!raw || typeof raw !== 'object' || isProxy(raw))
        throw rejected();
    const record = apply(weakGet, ownedResponses, [raw]);
    if (!record || apply(weakGet, ownedFetches, [fetch]) !== record.owner)
        throw rejected();
    const extras = [];
    let unknown = false;
    const inventory = () => {
        const names = keys(raw);
        for (let i = 0; i < names.length; i++) {
            const key = names[i], row = descriptor(raw, key), original = apply(mapGet, record.slots, [key]);
            if (!row || !own(row, 'value')) {
                unknown = true;
                continue;
            }
            if (!original || !own(original, 'value') || row.value !== original.value) {
                data(extras, String(extras.length), row.value);
                unknown = true;
            }
        }
    };
    inventory();
    const status = apply(responseStatus, raw, []), headers = apply(responseHeaders, raw, []);
    const body = await apply(responseBytes, raw, []);
    await record.drain();
    inventory();
    const result = { status, bytes: new NativeBytes(body), headers: {
            etag: apply(headerGet, headers, ['etag']), requestId: apply(headerGet, headers, ['x-github-request-id']),
            link: apply(headerGet, headers, ['link']), retryAfter: apply(headerGet, headers, ['retry-after']), date: apply(headerGet, headers, ['date']),
        }, ownExtras: extras, ownUnknown: unknown };
    const request = apply(weakGet, fetchRequests, [fetch]);
    if (!request)
        throw rejected();
    apply(weakSet, physicalReplies, [result, { fetch, destination: request.destination, method: request.method, requestBody: request.requestBody, status, known: () => !unknown && record.known() }]);
    return result;
}
/** Membership only: no object properties, parser, or completion claim. */
export function isOriginalSingleRequestResponse(fetch, response) {
    const record = apply(weakGet, ownedResponses, [response]);
    return !!record && apply(weakGet, ownedFetches, [fetch]) === record.owner;
}
/** Streaming SDKs already consume their body. Join the original request,
 * socket, response and terminal stream close; never read that body twice. */
export async function readOriginalSingleRequestStreamPhysicalReceipt(fetch, raw) {
    const failed = apply(weakGet, physicalReplies, [raw]);
    if (failed) {
        if (failed.fetch !== fetch)
            throw rejected();
        readOriginalSingleRequestPhysicalReceipt(raw).assertKnown();
        return raw;
    }
    const record = apply(weakGet, ownedResponses, [raw]);
    if (!record || apply(weakGet, ownedFetches, [fetch]) !== record.owner)
        throw rejected();
    const request = apply(weakGet, fetchRequests, [fetch]);
    if (!request)
        throw rejected();
    let unknown = false;
    const inventory = () => {
        const names = keys(raw);
        for (let i = 0; i < names.length; i++) {
            const name = names[i], row = descriptor(raw, name), baseline = apply(mapGet, record.slots, [name]);
            if (!row || !baseline || !own(row, 'value') || !own(baseline, 'value') || row.value !== baseline.value || row.writable !== baseline.writable || row.configurable !== baseline.configurable || row.enumerable !== baseline.enumerable)
                unknown = true;
        }
        if (names.length !== apply(mapSize, record.slots, []))
            unknown = true;
    };
    inventory();
    await record.drain();
    inventory();
    if (unknown)
        throw new NativeError('SINGLE_REQUEST_RESPONSE_CHANGED');
    if (!record.known())
        throw new NativeError('SINGLE_REQUEST_STREAM_CLOSE_UNCONFIRMED', { cause: record.diagnostic() });
    const receipt = freezePhysical(createPhysical(null));
    const assertKnown = () => { inventory(); return !unknown && record.known(); };
    apply(weakSet, physicalReplies, [receipt, { fetch, destination: request.destination, method: request.method, requestBody: request.requestBody, status: apply(responseStatus, raw, []), known: assertKnown }]);
    readOriginalSingleRequestPhysicalReceipt(receipt).assertKnown();
    return receipt;
}
