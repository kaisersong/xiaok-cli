import { closeSync, fsyncSync, mkdirSync, openSync, renameSync, unlinkSync, writeFileSync, fstatSync, } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { basename, dirname, join, resolve } from 'node:path';
import { assertSourceSyncCustodyContext, invokeSourceSyncSdk } from '../runtime/task-host/source-sync-custody.js';
import { types } from 'node:util';
const nativePlatform = process.platform, nativePid = process.pid, nativeUuid = randomUUID, nativeFstat = fstatSync;
const descriptor = Object.getOwnPropertyDescriptor, own = Object.hasOwn, define = Object.defineProperty;
const NativeAggregateError = AggregateError;
const sourceIsProxy = types.isProxy;
/** Classification never evaluates an error getter or replaces the original
 * primitive/Proxy throw. Only an observed own data code can be an errno. */
export function readOwnAtomicErrorCode(raw) {
    if (raw === null || typeof raw !== 'object' || sourceIsProxy(raw))
        return undefined;
    const row = descriptor(raw, 'code');
    return row && own(row, 'value') && typeof row.value === 'string' ? row.value : undefined;
}
const defaultOperations = {
    mkdirSync,
    openSync,
    writeFileSync,
    fsyncSync,
    closeSync,
    renameSync,
    unlinkSync,
};
function sourceOperations(context) {
    assertSourceSyncCustodyContext(context);
    return {
        mkdirSync: (...args) => invokeSourceSyncSdk(context, 'mkdir', defaultOperations.mkdirSync, args),
        openSync: (...args) => {
            const kind = args[1] === 'r' ? 'fd-open-read' : 'fd-open';
            const fd = invokeSourceSyncSdk(context, kind, defaultOperations.openSync, args);
            // Record the acquired descriptor's inode before writes or cleanup.
            try {
                invokeSourceSyncSdk(context, 'fd-stat', nativeFstat, [fd, { bigint: true }]);
            }
            catch (error) {
                try {
                    invokeSourceSyncSdk(context, 'fd-close', defaultOperations.closeSync, [fd]);
                }
                catch (cleanupError) {
                    throw new NativeAggregateError([error, cleanupError], 'source_atomic_open_and_close_failed', { cause: error });
                }
                throw error;
            }
            return fd;
        },
        writeFileSync: (...args) => invokeSourceSyncSdk(context, 'void', defaultOperations.writeFileSync, args),
        fsyncSync: (...args) => invokeSourceSyncSdk(context, 'void', defaultOperations.fsyncSync, args),
        closeSync: (...args) => invokeSourceSyncSdk(context, 'fd-close', defaultOperations.closeSync, args),
        renameSync: (...args) => invokeSourceSyncSdk(context, 'rename-temp', defaultOperations.renameSync, args),
        unlinkSync: (...args) => invokeSourceSyncSdk(context, 'unlink-temp', defaultOperations.unlinkSync, args),
    };
}
function appendError(errors, error) {
    define(errors, String(errors.length), { __proto__: null, value: error, enumerable: true, configurable: true, writable: true });
}
const UNSUPPORTED_DIRECTORY_FSYNC_CODES = new Set([
    'EINVAL',
    'ENOTSUP',
    'EISDIR',
]);
export const writeFileAtomicallySync = (targetPath, contents, options = {}) => {
    const context = options.sourceContext;
    if (context !== undefined) {
        assertSourceSyncCustodyContext(context);
        if (options.operations !== undefined || options.tempName !== undefined || options.platform !== undefined && options.platform !== nativePlatform)
            throw Error('SOURCE_ATOMIC_ORIGINAL_IO_REQUIRED');
    }
    const platform = context === undefined ? (options.platform ?? process.platform) : nativePlatform;
    if (options.requireDirectorySync && platform === 'win32') {
        throw new Error('directory sync durability unsupported on Windows');
    }
    const operations = context === undefined ? {
        ...defaultOperations,
        ...options.operations,
    } : sourceOperations(context);
    const parentDir = dirname(targetPath);
    const tempPath = join(parentDir, options.tempName
        ?? `.${basename(targetPath)}.${context === undefined ? process.pid : nativePid}.${context === undefined ? randomUUID() : invokeSourceSyncSdk(context, 'uuid', nativeUuid, [])}.tmp`);
    operations.mkdirSync(parentDir, { recursive: true });
    let fileDescriptor;
    let renamed = false;
    let closeAttempted = false;
    try {
        fileDescriptor = operations.openSync(tempPath, 'wx', 0o600);
        operations.writeFileSync(fileDescriptor, contents, 'utf8');
        operations.fsyncSync(fileDescriptor);
        closeAttempted = true;
        operations.closeSync(fileDescriptor);
        fileDescriptor = undefined;
        operations.renameSync(tempPath, targetPath);
        renamed = true;
        if (options.requireDirectorySync)
            syncDirectoryTreeStrict(parentDir, context === undefined ? { operations, platform } : { sourceContext: context, platform });
        else
            syncDirectory(parentDir, operations, platform, false, context);
    }
    catch (error) {
        const failures = [];
        if (fileDescriptor !== undefined && (context === undefined || !closeAttempted)) {
            try {
                operations.closeSync(fileDescriptor);
            }
            catch (cleanupError) {
                if (context !== undefined)
                    appendError(failures, cleanupError);
            }
        }
        if (!renamed) {
            try {
                operations.unlinkSync(tempPath);
            }
            catch (cleanupError) {
                if (context !== undefined)
                    appendError(failures, cleanupError);
            }
        }
        if (failures.length)
            throw new NativeAggregateError([error, ...failures], 'source_atomic_write_and_cleanup_failed', { cause: error });
        throw error;
    }
};
/** A publication barrier, not a best-effort durability hint. Failures must propagate. */
export function syncDirectoryTreeStrict(directoryPath, options = {}) {
    const context = options.sourceContext;
    if (context !== undefined) {
        assertSourceSyncCustodyContext(context);
        if (options.operations !== undefined || options.platform !== undefined && options.platform !== nativePlatform)
            throw Error('SOURCE_ATOMIC_ORIGINAL_IO_REQUIRED');
    }
    const platform = context === undefined ? (options.platform ?? process.platform) : nativePlatform;
    if (platform === 'win32')
        throw new Error('directory sync durability unsupported on Windows');
    const operations = context === undefined ? { ...defaultOperations, ...options.operations } : sourceOperations(context);
    let directory = resolve(directoryPath);
    for (;;) {
        syncDirectory(directory, operations, platform, true, context);
        const parent = dirname(directory);
        if (parent === directory)
            return;
        directory = parent;
    }
}
function syncDirectory(directoryPath, operations, platform, required = false, context) {
    if (platform === 'win32') {
        return;
    }
    let directoryDescriptor;
    let bodyFailure;
    try {
        directoryDescriptor = operations.openSync(directoryPath, 'r');
        operations.fsyncSync(directoryDescriptor);
    }
    catch (error) {
        const code = readOwnAtomicErrorCode(error);
        if (required || !code || !UNSUPPORTED_DIRECTORY_FSYNC_CODES.has(code)) {
            bodyFailure = { error };
        }
    }
    if (directoryDescriptor !== undefined) {
        try {
            operations.closeSync(directoryDescriptor);
        }
        catch (error) {
            if (bodyFailure && context !== undefined)
                throw new NativeAggregateError([bodyFailure.error, error], 'source_directory_sync_and_close_failed', { cause: bodyFailure.error });
            throw error;
        }
    }
    if (bodyFailure)
        throw bodyFailure.error;
}
