import { invokeSourceSyncSdk } from '../../../runtime/task-host/source-sync-custody.js';
import { types } from 'node:util';
const apply = Reflect.apply, descriptor = Object.getOwnPropertyDescriptor, own = Object.hasOwn, isProxy = types.isProxy;
/** A context is custody of the original Task Store's SDK results, never a
 * filesystem grant. Invalid supplied contexts cannot fall back to legacy IO. */
export function sessionReadSdk(context, kind, method, args, receiver) {
    if (context === undefined)
        return apply(method, receiver, args);
    // File identities can exceed the exact Number range on Windows.
    const originalArgs = kind === 'stat' || kind === 'fd-stat' ? [args[0], { bigint: true }] : args;
    return invokeSourceSyncSdk(context, kind, method, originalArgs, receiver);
}
export function sessionReadStatKind(stat, kind) {
    const mode = stat.mode, mask = typeof mode === 'bigint' ? mode & 61440n : mode & 0o170000;
    return mask === (typeof mode === 'bigint' ? (kind === 'file' ? 32768n : kind === 'directory' ? 16384n : 40960n) : (kind === 'file' ? 0o100000 : kind === 'directory' ? 0o040000 : 0o120000));
}
export function sessionReadMissing(error) {
    if (!error || typeof error !== 'object' || isProxy(error))
        return false;
    const row = descriptor(error, 'code');
    return !!row && own(row, 'value') && row.value === 'ENOENT';
}
