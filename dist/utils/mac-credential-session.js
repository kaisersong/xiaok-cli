import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { Worker } from 'node:worker_threads';
let ask = async () => false;
export function registerCredentialMigrationPrompt(prompt) { ask = prompt; }
// Serialize operations so concurrent config loads share one unlock and one migration decision.
// The main process receives only the same per-operation result as the one-shot worker.
class Session {
    root;
    constructor(root) {
        this.root = root;
    }
    worker;
    getWorker() {
        if (this.worker)
            return this.worker;
        const worker = new Worker(new URL('./credential-worker.js', import.meta.url), {
            workerData: { session: true }, env: { ...process.env, XIAOK_CONFIG_DIR: this.root },
        });
        const reset = () => { if (this.worker === worker)
            this.worker = undefined; };
        worker.once('error', reset);
        worker.once('exit', reset);
        return this.worker = worker;
    }
    consent;
    tail = Promise.resolve();
    async retry() {
        const reset = this.tail.then(async () => {
            this.consent = undefined;
            const prior = this.worker;
            this.worker = undefined;
            if (prior)
                await prior.terminate();
        });
        this.tail = reset.catch(() => { });
        await reset;
    }
    run(request, signal) {
        const task = this.tail.then(async () => {
            signal?.throwIfAborted();
            let reply = await this.send(request, signal);
            if (reply.error === 'credential_migration_required') {
                signal?.throwIfAborted();
                this.consent ??= await ask();
                if (this.consent)
                    reply = await this.send(request, signal);
            }
            if (!reply.ok || !reply.result) {
                if (reply.error === 'credential_store_unavailable')
                    this.consent = false;
                throw Error(reply.error ?? 'credential_store_unavailable');
            }
            return reply.result;
        });
        this.tail = task.then(() => { }, () => { });
        return task;
    }
    send(request, signal) {
        signal?.throwIfAborted();
        return new Promise((resolve, reject) => {
            const worker = this.getWorker();
            const state = new Int32Array(new SharedArrayBuffer(4));
            const abort = () => { Atomics.compareExchange(state, 0, 0, 1); };
            const cleanup = () => {
                worker.off('message', message);
                worker.off('error', failed);
                worker.off('exit', failed);
                signal?.removeEventListener('abort', abort);
                worker.unref();
            };
            const message = (reply) => {
                cleanup();
                if (Atomics.load(state, 0) === 1)
                    reject(Error('credential_cancelled'));
                else
                    resolve(reply);
            };
            const failed = () => { cleanup(); this.worker = undefined; reject(Error('credential_worker_unavailable')); };
            worker.once('message', message);
            worker.once('error', failed);
            worker.once('exit', failed);
            signal?.addEventListener('abort', abort, { once: true });
            worker.ref();
            try {
                worker.postMessage({ ...request, state: state.buffer, allowLegacy: this.consent === true });
            }
            catch {
                cleanup();
                reject(Error('credential_invalid_input'));
            }
        });
    }
}
const sessions = new Map();
function currentSession() {
    const root = resolve(process.env.XIAOK_CONFIG_DIR ?? join(homedir(), '.xiaok'));
    let session = sessions.get(root);
    if (!session) {
        session = new Session(root);
        sessions.set(root, session);
    }
    return session;
}
export function retryCredentialUnlock() { return currentSession().retry(); }
export function macCredentialOperation(request, signal) {
    return currentSession().run(request, signal);
}
