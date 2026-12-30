import { macCredentialOperation } from "./mac-credential-session.js";
import { Worker } from 'node:worker_threads';
import { resolve } from 'node:path';
import { ProtectedJsonFile, protectedJsonDigest } from './protected-json.js';
const cache = new Map();
const isMain = () => process.type === 'browser';
const key = (file) => resolve(file);
export function readProtectedJsonVersionedSync(file) {
    if (isMain()) {
        const saved = cache.get(key(file));
        if (!saved || saved.digest !== protectedJsonDigest(file) || saved.backupDigest !== protectedJsonDigest(file + '.bak'))
            throw Error('credential_cache_not_ready');
        return structuredClone(saved);
    }
    for (let i = 0; i < 3; i++) {
        const before = protectedJsonDigest(file), bak = protectedJsonDigest(file + '.bak');
        const value = new ProtectedJsonFile(file).read();
        const digest = protectedJsonDigest(file), backupDigest = protectedJsonDigest(file + '.bak');
        if (before === digest && bak === backupDigest)
            return { value, digest, backupDigest };
    }
    throw Error('credential_config_changed');
}
export function readProtectedJsonSync(file) { return readProtectedJsonVersionedSync(file).value; }
function operate(file, operation, value, expectedHash, signal) {
    signal?.throwIfAborted();
    if (!isMain()) {
        if (operation === 'read')
            return Promise.resolve(readProtectedJsonVersionedSync(file));
        const store = new ProtectedJsonFile(file), receipt = store.save(value, expectedHash, () => signal?.throwIfAborted());
        return Promise.resolve({ value: structuredClone(value), ...receipt });
    }
    if (process.platform === "darwin")
        return macCredentialOperation({ file, operation, value, expectedHash }, signal);
    return new Promise((accept, reject) => {
        const state = new Int32Array(new SharedArrayBuffer(4));
        const worker = new Worker(new URL('./credential-worker.js', import.meta.url), { workerData: { file, operation, value, expectedHash, state: state.buffer } });
        let settled = false;
        const finish = (error, result) => { if (settled)
            return; settled = true; signal?.removeEventListener('abort', abort); void worker.terminate(); if (error)
            reject(error);
        else
            accept(result); };
        const abort = () => { if (Atomics.compareExchange(state, 0, 0, 1) === 0)
            finish(Error('credential_cancelled')); };
        signal?.addEventListener('abort', abort, { once: true });
        if (signal?.aborted)
            abort();
        worker.once('message', (message) => { if (message.ok)
            finish(undefined, message.result);
        else
            finish(Error(message.error ?? 'credential_store_unavailable')); });
        worker.once('error', () => finish(Error('credential_store_unavailable')));
        worker.once('exit', () => { if (!settled)
            finish(Error('credential_worker_unavailable')); });
    });
}
export async function readProtectedJsonVersioned(file) { const saved = cache.get(key(file)); if (saved && saved.digest === protectedJsonDigest(file) && saved.backupDigest === protectedJsonDigest(file + '.bak'))
    return structuredClone(saved); const result = await operate(file, 'read'); cache.set(key(file), structuredClone(result)); return structuredClone(result); }
export async function readProtectedJson(file) { return (await readProtectedJsonVersioned(file)).value; }
export async function saveProtectedJson(file, value, expectedHash, signal) { const expected = expectedHash ?? cache.get(key(file))?.digest ?? protectedJsonDigest(file); const result = await operate(file, 'save', value, expected, signal); cache.set(key(file), structuredClone(result)); return structuredClone(result); }
export async function updateProtectedJson(file, update, signal) { const snapshot = await readProtectedJsonVersioned(file); signal?.throwIfAborted(); const expected = snapshot.digest; const next = update(snapshot.value ?? {}); await saveProtectedJson(file, next, expected, signal); }
export function updateProtectedAutomationSync(file, enabled, initial = {}) { const value = readProtectedJsonSync(file) ?? structuredClone(initial); const expected = protectedJsonDigest(file); new ProtectedJsonFile(file).updateAutomation(enabled, expected, initial); value.automations = { ...(value.automations ?? {}), globalBackgroundAutoRunEnabled: enabled }; cache.set(key(file), { value, digest: protectedJsonDigest(file), backupDigest: protectedJsonDigest(file + '.bak') }); }
