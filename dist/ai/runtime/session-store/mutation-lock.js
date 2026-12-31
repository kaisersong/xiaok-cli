import BuiltinDatabase from '../../../utils/builtin-sqlite.js';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { hostname } from 'node:os';
import { lstatSync, readFileSync, existsSync, unlinkSync, openSync, closeSync, writeFileSync, fsyncSync, linkSync, fstatSync } from 'node:fs';
import { invokeSourceSyncSdk } from '../../../runtime/task-host/source-sync-custody.js';
import { appendIntrinsic, aggregateIntrinsicErrors } from '../../../runtime/verification/intrinsic-async-collection.js';
import { types } from 'node:util';
const apply = Reflect.apply, get = Reflect.get, parse = JSON.parse, stringify = JSON.stringify, keys = Object.keys, own = Object.hasOwn, descriptor = Object.getOwnPropertyDescriptor, define = Object.defineProperty, isProxy = types.isProxy;
const originalLstat = lstatSync, originalRead = readFileSync, originalExists = existsSync, originalUnlink = unlinkSync, originalOpen = openSync, originalClose = closeSync, originalWrite = writeFileSync, originalSync = fsyncSync, originalLink = linkSync, originalFstat = fstatSync, originalUuid = randomUUID, originalHostname = hostname;
const integer = Number.isSafeInteger, exec = RegExp.prototype.exec;
function call(context, kind, method, args, receiver) {
    if (context === undefined)
        return apply(method, receiver, args);
    const originalArgs = kind === 'stat' || kind === 'fd-stat' ? [args[0], { bigint: true }] : args;
    return invokeSourceSyncSdk(context, kind, method, originalArgs, receiver);
}
function code(error, value) { if (!error || typeof error !== 'object' || isProxy(error))
    return false; const row = descriptor(error, 'code'); return !!row && own(row, 'value') && row.value === value; }
function statKind(stat, kind, context) { if (context === undefined)
    return kind === 'file' ? stat.isFile() : stat.isSymbolicLink(); const mode = stat.mode; return (typeof mode === 'bigint' ? mode & 61440n : mode & 0o170000) === (typeof mode === 'bigint' ? (kind === 'file' ? 32768n : 40960n) : (kind === 'file' ? 0o100000 : 0o120000)); }
const requireOptional = createRequire(import.meta.url);
const originalKill = process.kill;
function readSaveLock(path, context) {
    const stat = call(context, 'stat', originalLstat, [path]);
    if (!statKind(stat, 'file', context) || statKind(stat, 'symlink', context) || stat.size > 2048)
        throw new Error('session_save_locked');
    const bytes = call(context, 'string', originalRead, [path, 'utf8']);
    const after = call(context, 'stat', originalLstat, [path]);
    if (after.dev !== stat.dev || after.ino !== stat.ino)
        throw new Error('session_save_locked');
    const marker = parse(bytes);
    if (!marker || typeof marker !== 'object' || keys(marker).length !== 4 || !own(marker, 'version') || !own(marker, 'pid') || !own(marker, 'hostname') || !own(marker, 'nonce')
        || marker.version !== 1 || !integer(marker.pid) || marker.pid < 1
        || marker.hostname !== call(context, 'string', originalHostname, []) || typeof marker.nonce !== 'string'
        || !apply(exec, /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/, [marker.nonce]))
        throw new Error('session_save_locked');
    return { stat, bytes, marker };
}
function clearDeadSaveLock(path, context) {
    // Optional only for stale-lock recovery. Fresh ordinary saves remain pure JS.
    let database;
    let bodyFailure;
    try {
        const Database = call(context, 'callable', () => BuiltinDatabase, []);
        const cleanupPath = `${path}.cleanup.sqlite`;
        if (call(context, 'boolean', originalExists, [cleanupPath]) && statKind(call(context, 'stat', originalLstat, [cleanupPath]), 'symlink', context))
            throw new Error('session_save_locked');
        database = call(context, 'db-open', () => new Database(cleanupPath, { timeout: 0 }), []);
        const execute = call(context, 'callable', get, [database, 'exec']);
        call(context, 'db-exec', execute, ['BEGIN EXCLUSIVE'], database);
        if (context !== undefined)
            call(context, 'db-transaction', get, [database, 'inTransaction'], database);
        const previous = readSaveLock(path, context);
        try {
            call(context, 'pid-live', context === undefined ? process.kill : originalKill, [previous.marker.pid, 0], process);
            throw new Error('session_save_locked');
        }
        catch (error) {
            if (!code(error, 'ESRCH'))
                throw error;
        }
        const current = readSaveLock(path, context);
        if (current.stat.ino !== previous.stat.ino || current.stat.dev !== previous.stat.dev || current.bytes !== previous.bytes)
            throw new Error('session_save_locked');
        call(context, 'stale-unlink', originalUnlink, [path, current.stat.dev, current.stat.ino, current.bytes]);
    }
    catch (error) {
        bodyFailure = { error };
    }
    {
        if (database) {
            const failures = [];
            try {
                const close = call(context, 'db-method', get, [database, 'close'], database);
                call(context, 'db-close', close, [], database);
            }
            catch (error) {
                appendIntrinsic(failures, error);
            }
            if (context !== undefined)
                try {
                    call(context, 'db-open-state', get, [database, 'open'], database);
                }
                catch (error) {
                    appendIntrinsic(failures, error);
                }
            if (failures.length) {
                const all = [];
                if (bodyFailure)
                    appendIntrinsic(all, bodyFailure.error);
                for (let i = 0; i < failures.length; i++)
                    appendIntrinsic(all, failures[i]);
                const failure = aggregateIntrinsicErrors(all, 'session_save_recovery_cleanup_failed');
                define(failure, 'cause', { __proto__: null, value: all[0] });
                throw failure;
            }
        }
    }
    if (bodyFailure)
        throw bodyFailure.error;
}
const sourceLockEntry = () => undefined;
export function acquireSaveLock(path, context) {
    if (context !== undefined)
        call(context, 'lock-enter', sourceLockEntry, [path]);
    const nonce = call(context, 'uuid', originalUuid, []);
    const temp = `${path}.${nonce}.tmp`;
    const marker = { version: 1, pid: process.pid, hostname: call(context, 'string', originalHostname, []), nonce };
    let descriptor;
    let bodyFailure;
    let release;
    try {
        descriptor = call(context, 'fd-open', originalOpen, [temp, 'wx', 0o600]);
        if (context !== undefined)
            call(context, 'fd-stat', originalFstat, [descriptor]);
        call(context, 'void', originalWrite, [descriptor, stringify(marker), 'utf8']);
        call(context, 'void', originalSync, [descriptor]);
        call(context, 'fd-close', originalClose, [descriptor]);
        descriptor = undefined;
        try {
            call(context, 'link', originalLink, [temp, path]);
        }
        catch (error) {
            if (!code(error, 'EEXIST'))
                throw error;
            try {
                clearDeadSaveLock(path, context);
            }
            catch (cleanupError) {
                if (!code(cleanupError, 'ENOENT'))
                    throw cleanupError;
            }
            try {
                call(context, 'link', originalLink, [temp, path]);
            }
            catch (retryError) {
                if (code(retryError, 'EEXIST'))
                    throw new Error('session_save_locked');
                throw retryError;
            }
        }
        const owned = readSaveLock(path, context);
        release = () => {
            // Never unlink a replacement lock, including after a failed save.
            if (!call(context, 'boolean', originalExists, [path]))
                return;
            const current = readSaveLock(path, context);
            if (current.marker.nonce === nonce && current.stat.ino === owned.stat.ino && current.stat.dev === owned.stat.dev && current.bytes === owned.bytes)
                call(context, 'lock-release', originalUnlink, [path, current.stat.dev, current.stat.ino, current.bytes]);
        };
    }
    catch (error) {
        bodyFailure = { error };
    }
    {
        const failures = [];
        try {
            if (descriptor !== undefined)
                call(context, 'fd-close', originalClose, [descriptor]);
        }
        catch (error) {
            appendIntrinsic(failures, error);
        }
        try {
            if (context !== undefined)
                call(context, 'unlink-temp', originalUnlink, [temp]);
            else if (existsSync(temp))
                unlinkSync(temp);
        }
        catch (error) {
            appendIntrinsic(failures, error);
        }
        if (failures.length) {
            const errors = [];
            if (bodyFailure)
                appendIntrinsic(errors, bodyFailure.error);
            for (let i = 0; i < failures.length; i++)
                appendIntrinsic(errors, failures[i]);
            const failure = aggregateIntrinsicErrors(errors, 'session_save_lock_cleanup_failed');
            define(failure, 'cause', { __proto__: null, value: errors[0] });
            throw failure;
        }
    }
    if (bodyFailure)
        throw bodyFailure.error;
    return release;
}
