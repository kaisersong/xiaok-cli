import { DatabaseSync, StatementSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { types } from 'node:util';
const isAsyncFunction = types.isAsyncFunction, isPromise = types.isPromise, isProxy = types.isProxy;
const ownDescriptor = Object.getOwnPropertyDescriptor, prototype = Object.getPrototypeOf, apply = Reflect.apply, own = Object.hasOwn, nativeThen = Promise.prototype.then;
const NativePromise = Promise, promisePrototype = Promise.prototype, promiseSpecies = ownDescriptor(Promise, Symbol.species).get;
function observeNativeRejection(value) {
    if (!isPromise(value) || prototype(value) !== promisePrototype || ownDescriptor(value, 'constructor'))
        return;
    const constructor = ownDescriptor(promisePrototype, 'constructor'), species = ownDescriptor(NativePromise, Symbol.species);
    if (constructor && own(constructor, 'value') && constructor.value === NativePromise && species && own(species, 'get') && species.get === promiseSpecies)
        apply(nativeThen, value, [undefined, () => { }]);
}
function assertSynchronousResult(value) {
    if (!value || (typeof value !== 'object' && typeof value !== 'function'))
        return;
    if (isProxy(value))
        throw Error('sqlite_async_transaction_forbidden');
    if (isPromise(value))
        throw Error('sqlite_async_transaction_forbidden', { cause: value });
    let cursor = value, depth = 0;
    while (cursor !== null) {
        if (isProxy(cursor) || ++depth > 128)
            throw Error('sqlite_transaction_result_unconfirmed');
        const then = ownDescriptor(cursor, 'then');
        if (then) {
            if (!own(then, 'value') || typeof then.value === 'function')
                throw Error('sqlite_async_transaction_forbidden');
            return;
        }
        cursor = prototype(cursor);
    }
}
const OriginalDatabase = DatabaseSync, OriginalStatement = StatementSync;
const Base = OriginalDatabase;
const nativePrepare = OriginalDatabase.prototype.prepare, nativeExec = OriginalDatabase.prototype.exec, nativeClose = OriginalDatabase.prototype.close, nativeFunction = OriginalDatabase.prototype.function;
const statementRun = OriginalStatement.prototype.run, statementGet = OriginalStatement.prototype.get, statementAll = OriginalStatement.prototype.all, statementIterate = OriginalStatement.prototype.iterate, statementColumns = OriginalStatement.prototype.columns, statementRaw = OriginalStatement.prototype.setReturnArrays, statementBigInts = OriginalStatement.prototype.setReadBigInts, statementBare = OriginalStatement.prototype.setAllowBareNamedParameters, statementUnknown = OriginalStatement.prototype.setAllowUnknownNamedParameters;
let savepointId = 0;
function parameters(input) {
    const args = input.length === 1 && Array.isArray(input[0]) ? input[0] : input;
    return args.map(value => value === undefined ? null : value && typeof value === 'object' && !ArrayBuffer.isView(value) ? Object.fromEntries(Object.entries(value).map(([key, cell]) => [key, cell === undefined ? null : cell])) : value);
}
function copyValue(value) { return value instanceof Uint8Array ? Buffer.copyBytesFrom(value) : value; }
function copyRow(value) {
    if (Array.isArray(value))
        return value.map(copyValue);
    if (value === undefined)
        return undefined;
    return Object.fromEntries(Object.entries(value).map(([key, cell]) => [key, copyValue(cell)]));
}
export class Statement {
    #native;
    #source;
    #bound;
    #pluck = false;
    database;
    constructor(statement, database) { this.#native = statement; this.database = database; const metadata = ownDescriptor(statement, 'sourceSQL') ?? ownDescriptor(OriginalStatement.prototype, 'sourceSQL'); if (metadata?.get) {
        const getter = metadata.get;
        this.#source = () => apply(getter, statement, []);
    }
    else if (metadata && own(metadata, 'value') && typeof metadata.value === 'string') {
        const value = metadata.value;
        this.#source = () => value;
    }
    else
        throw Error('sqlite_source_metadata_required'); apply(statementBare, statement, [true]); apply(statementUnknown, statement, [true]); }
    get source() { return this.#source(); }
    get reader() { return apply(statementColumns, this.#native, []).length > 0; }
    #args(args) { if (this.#bound) {
        if (args.length)
            throw Error('sqlite_statement_already_bound');
        return parameters(this.#bound);
    } return parameters(args); }
    #row(row) { if (row === undefined)
        return undefined; const copied = copyRow(row); return this.#pluck ? (Array.isArray(copied) ? copied[0] : Object.values(copied)[0]) : copied; }
    run(...args) { return apply(statementRun, this.#native, this.#args(args)); }
    get(...args) { return this.#row(apply(statementGet, this.#native, this.#args(args))); }
    all(...args) { return apply(statementAll, this.#native, this.#args(args)).map((row) => this.#row(row)); }
    *iterate(...args) { for (const row of apply(statementIterate, this.#native, this.#args(args)))
        yield this.#row(row); }
    raw(enabled = true) { apply(statementRaw, this.#native, [enabled]); return this; }
    safeIntegers(enabled = true) { apply(statementBigInts, this.#native, [enabled]); return this; }
    pluck(enabled = true) { this.#pluck = enabled; return this; }
    bind(...args) { if (this.#bound)
        throw Error('sqlite_statement_already_bound'); this.#bound = parameters(args); return this; }
    columns() { return apply(statementColumns, this.#native, []); }
}
export class Database extends Base {
    name;
    readonly;
    memory;
    constructor(path = ':memory:', options = {}) {
        if (typeof path !== 'string')
            throw TypeError('sqlite_path_must_be_string');
        if (typeof OriginalStatement.prototype.setReturnArrays !== 'function' || typeof OriginalStatement.prototype.columns !== 'function')
            throw Error('sqlite_requires_node_22_22_1_or_later');
        if (options.verbose != null || options.nativeBinding != null)
            throw Error('sqlite_external_driver_options_unsupported');
        const timeout = options.timeout ?? 5000;
        if (!Number.isInteger(timeout) || timeout < 0 || timeout > 2147483647)
            throw RangeError('sqlite_timeout_invalid');
        let location = path;
        if (options.fileMustExist && path !== ':memory:') {
            const url = pathToFileURL(resolve(path));
            url.searchParams.set('mode', options.readonly ? 'ro' : 'rw');
            location = url.href;
        }
        super(location, { readOnly: options.readonly ?? false, enableForeignKeyConstraints: true, enableDoubleQuotedStringLiterals: false });
        this.name = path;
        this.readonly = options.readonly ?? false;
        this.memory = path === ':memory:';
        try {
            const opened = Object.getOwnPropertyDescriptor(this, 'isOpen')?.get, transaction = Object.getOwnPropertyDescriptor(this, 'isTransaction')?.get;
            if (!opened || !transaction)
                throw Error('sqlite_native_state_getters_required');
            Object.defineProperties(this, { open: { get: opened, configurable: false }, inTransaction: { get: transaction, configurable: false } });
            for (const key of ['name', 'readonly', 'memory'])
                Object.defineProperty(this, key, { writable: false, configurable: false });
            this.exec('PRAGMA busy_timeout=' + timeout);
        }
        catch (error) {
            try {
                this.close();
            }
            catch (cleanup) {
                throw new AggregateError([error, cleanup], 'sqlite_constructor_cleanup_unknown');
            }
            throw error;
        }
    }
    get open() { return this.isOpen; }
    get inTransaction() { return this.isTransaction; }
    exec(sql) { Reflect.apply(nativeExec, this, [sql]); return this; }
    close() { Reflect.apply(nativeClose, this, []); return this; }
    prepare(sql) { return new Statement(Reflect.apply(nativePrepare, this, [sql]), this); }
    pragma(source, options) { const statement = new Statement(Reflect.apply(nativePrepare, this, ['PRAGMA ' + source]), this); return options?.simple ? statement.pluck().get() : statement.all(); }
    transaction(work) {
        if (typeof work !== 'function')
            throw TypeError('sqlite_transaction_function_required');
        if (isProxy(work) || isAsyncFunction(work))
            throw Error('sqlite_async_transaction_forbidden');
        const database = this;
        const variant = (mode) => function (...args) {
            const nested = database.inTransaction, savepoint = 'xiaok_sp_' + (++savepointId);
            database.exec(nested ? 'SAVEPOINT ' + savepoint : 'BEGIN ' + mode);
            let result;
            try {
                const completed = Reflect.apply(work, this, args);
                result = completed;
                assertSynchronousResult(completed);
                database.exec(nested ? 'RELEASE ' + savepoint : 'COMMIT');
                return completed;
            }
            catch (error) {
                try {
                    if (database.inTransaction) {
                        database.exec(nested ? 'ROLLBACK TO ' + savepoint : 'ROLLBACK');
                        if (nested)
                            database.exec('RELEASE ' + savepoint);
                    }
                }
                catch (cleanup) {
                    throw new AggregateError([error, cleanup], 'sqlite_transaction_rollback_unknown');
                }
                try {
                    observeNativeRejection(result);
                }
                catch (observation) {
                    throw new AggregateError([error, observation], 'sqlite_transaction_promise_unconfirmed');
                }
                throw error;
            }
        };
        const deferred = variant('DEFERRED'), immediate = variant('IMMEDIATE'), exclusive = variant('EXCLUSIVE');
        return Object.assign(deferred, { deferred, immediate, exclusive });
    }
    function(name, optionsOrFn, fn) {
        if (typeof optionsOrFn === 'function')
            Reflect.apply(nativeFunction, this, [name, optionsOrFn]);
        else
            Reflect.apply(nativeFunction, this, [name, optionsOrFn, fn]);
        return this;
    }
}
export default Database;
