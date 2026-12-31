import { assertStandardIpcPromise } from './native-ipc-promise.js';
const NativeSet = Set, NativeArray = Array, NativePromise = Promise, apply = Reflect.apply;
const add = Set.prototype.add, remove = Set.prototype.delete, has = Set.prototype.has, values = Set.prototype.values;
const size = Object.getOwnPropertyDescriptor(Set.prototype, 'size').get;
const next = Object.getPrototypeOf(new Set().values()).next, define = Object.defineProperty, freeze = Object.freeze;
const then = NativePromise.prototype.then, nativeString = String;
// A failed observer must not release its original raw merely because the
// caller has received an error. This helper is local bookkeeping, not custody.
const unobserved = new NativeSet();
export function createIntrinsicSet() {
    const set = new NativeSet();
    return freeze({
        get size() { return apply(size, set, []); },
        add(value) { apply(add, set, [value]); },
        delete(value) { apply(remove, set, [value]); },
        has(value) { return apply(has, set, [value]); },
        snapshot() {
            const result = [], iterator = apply(values, set, []);
            let index = 0;
            for (;;) {
                const row = apply(next, iterator, []);
                if (row.done)
                    break;
                define(result, nativeString(index++), { __proto__: null, value: row.value, writable: true, configurable: true, enumerable: true });
            }
            return result;
        },
    });
}
/** Invoke every admitted local operation and join its actual standard Promise;
 * no mutable Set/Array iterator, map or Promise constructor is consulted. */
export function settleIntrinsicOperations(items, work) {
    return new NativePromise(resolve => {
        const results = new NativeArray(items.length);
        let remaining = items.length;
        if (!remaining) {
            resolve(results);
            return;
        }
        const done = (index, result) => { define(results, nativeString(index), { __proto__: null, value: result, writable: true, configurable: true, enumerable: true }); if (--remaining === 0)
            resolve(results); };
        for (let i = 0; i < items.length; i++) {
            let raw;
            try {
                raw = work(items[i]);
                assertStandardIpcPromise(raw, 'LOCAL_OPERATION_OBSERVATION_UNKNOWN');
                void apply(then, raw, [(value) => done(i, { status: 'fulfilled', value }), (reason) => done(i, { status: 'rejected', reason })]);
            }
            catch (reason) {
                if (raw !== undefined)
                    apply(add, unobserved, [raw]);
                done(i, { status: 'rejected', reason });
            }
        }
    });
}
export function appendIntrinsic(items, value) {
    define(items, nativeString(items.length), { __proto__: null, value, writable: true, configurable: true, enumerable: true });
}
const NativeAggregateError = AggregateError;
/** Error aggregation must preserve every original reason even if a callback
 * changed Array.push, flatMap or the ambient iterator. */
export function aggregateIntrinsicErrors(errors, message) {
    const iterable = {
        [Symbol.iterator]() { let index = 0; return { next() { return index < errors.length ? { done: false, value: errors[index++] } : { done: true, value: undefined }; } }; },
    };
    return new NativeAggregateError(iterable, message);
}
