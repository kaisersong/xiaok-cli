import { loadOriginalProcessSdk } from '../verification/original-process-sdk-loader.js';
import { fileURLToPath } from 'node:url';
import { readOptionalOriginalTaskStoreProtectionWorkerRequest } from './snapshot-store.js';
import { hasOriginalMainSdkBridgeInstallation } from '../verification/original-main-sdk-bridge.js';
import { withOriginalSnapshotPrepResource } from './task-runtime-host.js';
import { assertSourceSyncCustodyCurrent } from './source-sync-custody.js';
import { desktopObservationSessionId, desktopObservationSessionsRoot, assertInitializedSnapshot, readDesktopTaskProtection } from './protected-observation-reader.js';
import { SESSION_ALIAS_HOLDER_DIRECTORY } from '../../ai/runtime/session-store/aliases.js';
import { assertCompoundHostStorage } from '../sol-pi/compound-host-storage.js';
import { getCompoundExecutionDomainBinding } from '../sol-pi/compound-execution-domain.js';
import { getConfigDir } from '../../utils/config.js';
import { isDeepStrictEqual } from 'node:util';
import { computeSessionHistoryDigest, toDurableSessionSnapshot } from '../../ai/runtime/session-store/store.js';
import { assertSessionExecutionLease } from '../../ai/runtime/session-store/execution-authority.js';
import { getSessionExecutionAncestorLease } from '../../ai/runtime/session-store/execution-chain.js';
import { getManagedCompoundAdmissionBinding } from '../sol-pi/compound-managed-admission.js';
import { readFileSync, lstatSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { Worker } from 'node:worker_threads';
import { AgentSessionState } from '../../ai/runtime/session.js';
import { saveOriginalFileStoreSession, readOriginalFileStoreSession, readOriginalFileStoreAlias, FileSessionStore, isConfirmedFileSessionPrecommitRejection } from '../../ai/runtime/session-store/file-store.js';
import { mergeProtectedObservationClosures } from '../../ai/runtime/protected-observation-closure.js';
export { desktopObservationSessionId } from './protected-observation-reader.js';
const observationWorkerBirths = new WeakMap();
const observationWorkerApply = Reflect.apply, observationWorkerGet = WeakMap.prototype.get, observationWorkerSet = WeakMap.prototype.set;
const observationWorkerFreeze = Object.freeze, ObservationWorkerError = Error;
export function readOriginalTaskObservationWorkerSource(provider, taskId) {
    const birth = observationWorkerApply(observationWorkerGet, observationWorkerBirths, [provider]);
    if (!birth)
        throw new ObservationWorkerError('TASK_OBSERVATION_ORIGINAL_PROVIDER_REQUIRED');
    return birth.source(taskId);
}
export function readOriginalTaskObservationProtectionInWorker(provider, taskId, ticket) {
    const birth = observationWorkerApply(observationWorkerGet, observationWorkerBirths, [provider]);
    if (!birth)
        throw new ObservationWorkerError('TASK_OBSERVATION_ORIGINAL_PROVIDER_REQUIRED');
    return birth.read(taskId, ticket);
}
export class DesktopTaskObservationStore {
    #workerEpoch = 0;
    #sessions;
    #root;
    #canonicalRoot = getConfigDir('compound-sessions');
    #alias(taskId, context) {
        const store = new FileSessionStore(this.#canonicalRoot), holder = { holderRoot: this.#root, holderId: taskId };
        return context === undefined ? store.loadSessionAliasSync(holder) : readOriginalFileStoreAlias(store, holder, context);
    }
    #assertNotAlias(taskId) { if (this.#alias(taskId))
        throw Error('session_alias_read_only'); }
    /** Validates already committed canonical facts; never writes either history. */
    publishCanonicalFacts(taskId, snapshot) {
        const alias = this.#alias(taskId);
        if (!alias)
            return false;
        if (!isDeepStrictEqual(toDurableSessionSnapshot(snapshot), toDurableSessionSnapshot(alias.snapshot)))
            throw Error('session_alias_publication_mismatch');
        return true;
    }
    constructor(root, canonicalRoot) {
        this.#root = root;
        this.#sessions = new FileSessionStore(desktopObservationSessionsRoot(root));
        if (canonicalRoot !== undefined)
            this.#canonicalRoot = canonicalRoot;
        observationWorkerApply(observationWorkerSet, observationWorkerBirths, [this, {
                source: (taskId) => {
                    if (typeof taskId !== 'string' || !taskId)
                        throw new ObservationWorkerError('SOL_PI_DESKTOP_TASK_ID_INVALID');
                    const epoch = this.#workerEpoch;
                    let failed = false;
                    const current = () => { if (failed || epoch !== this.#workerEpoch) {
                        failed = true;
                        throw new ObservationWorkerError('TASK_OBSERVATION_WORKER_SOURCE_CHANGED');
                    } };
                    return observationWorkerFreeze({ workerKind: 'protection_read', entry: fileURLToPath(new URL('./protection-read-worker.js', import.meta.url)),
                        options: observationWorkerFreeze({ workerData: observationWorkerFreeze({ root: resolve(this.#root), canonicalRoot: resolve(this.#canonicalRoot), taskId }), execArgv: observationWorkerFreeze([]), stdout: true, stderr: true, resourceLimits: observationWorkerFreeze({ maxOldGenerationSizeMb: 256, maxYoungGenerationSizeMb: 32, stackSizeMb: 4 }) }), assertCurrent: current, assertLocal: current });
                },
                read: (taskId, ticket) => withOriginalSnapshotPrepResource(() => this.#readProtectionInWorkerOriginal(taskId, ticket)),
            }]);
    }
    /** Host-only raw read. Cancellation abandons its caller, never this thread.
     * Only actual thread exit confirms completion of the original FileStore IO. */
    readProtectionInWorker(taskId) {
        return readOriginalTaskObservationProtectionInWorker(this, taskId);
    }
    async #readProtectionInWorkerOriginal(taskId, ticket) {
        const unavailable = () => Object.assign(Error('SOL_PI_PROTECTED_HISTORY_STORE_UNAVAILABLE'), { code: 'SOL_PI_PROTECTED_HISTORY_STORE_UNAVAILABLE' });
        const request = hasOriginalMainSdkBridgeInstallation() ? readOptionalOriginalTaskStoreProtectionWorkerRequest(ticket, this, taskId) : undefined;
        if (hasOriginalMainSdkBridgeInstallation() && !request)
            throw new ObservationWorkerError('TASK_OBSERVATION_WORKER_SOURCE_REQUIRED');
        const sdk = request ? await loadOriginalProcessSdk() : undefined;
        let owned;
        if (sdk)
            owned = await sdk.createOriginalHostWorker(ticket);
        let primary, value;
        try {
            value = await new Promise((yes, no) => {
                let response;
                let received = false, failed = false;
                let worker;
                try {
                    if (!request) {
                        desktopObservationSessionId(taskId);
                        const root = resolve(this.#root), canonicalRoot = resolve(this.#canonicalRoot);
                        // Only fresh, explicit absence is ordinary. Any existing path or
                        // uncertain metadata retains the original Worker and physical IO owner.
                        const directories = [canonicalRoot, join(root, SESSION_ALIAS_HOLDER_DIRECTORY), desktopObservationSessionsRoot(root)];
                        if (directories.every(directory => {
                            try {
                                lstatSync(directory);
                                return false;
                            }
                            catch (error) {
                                return error?.code === 'ENOENT';
                            }
                        })) {
                            yes({ closure: mergeProtectedObservationClosures(undefined, undefined) });
                            return;
                        }
                    }
                    const entry = new URL(import.meta.url.endsWith('.ts') ? './protection-read-worker.ts' : './protection-read-worker.js', import.meta.url);
                    worker = owned ? owned.handle : new Worker(entry, { workerData: { root: resolve(this.#root), canonicalRoot: resolve(this.#canonicalRoot), taskId }, stdout: true, stderr: true });
                }
                catch {
                    no(unavailable());
                    return;
                }
                const listen = (event, fn) => { if (owned)
                    sdk.listenOriginalToolProcess(owned.attempt, 'child', event, fn);
                else
                    worker.on(event, fn); };
                if (owned) {
                    sdk.listenOriginalToolProcess(owned.attempt, 'stdout', 'data', () => { });
                    sdk.listenOriginalToolProcess(owned.attempt, 'stderr', 'data', () => { });
                }
                else {
                    worker.stdout?.resume();
                    worker.stderr?.resume();
                }
                listen('error', () => { failed = true; });
                listen('message', (message) => {
                    if (received) {
                        failed = true;
                        return;
                    }
                    received = true;
                    try {
                        if (!message || typeof message !== 'object' || Array.isArray(message))
                            throw unavailable();
                        const envelope = message;
                        if (Object.keys(envelope).length !== 2 || envelope.taskId !== taskId || !Object.hasOwn(envelope, 'protection'))
                            throw unavailable();
                        const value = envelope.protection;
                        if (!value || typeof value !== 'object' || Array.isArray(value))
                            throw unavailable();
                        const facts = value;
                        if (Object.keys(facts).some(key => key !== 'closure' && key !== 'executionProtected')
                            || facts.executionProtected !== undefined && facts.executionProtected !== true)
                            throw unavailable();
                        const closure = mergeProtectedObservationClosures(undefined, facts.closure);
                        response = { closure, ...(facts.executionProtected ? { executionProtected: true } : {}) };
                    }
                    catch {
                        failed = true;
                    }
                });
                listen('exit', (code) => {
                    if (code !== 0 || failed || !received || !response)
                        no(unavailable());
                    else
                        yes(response);
                });
                if (owned)
                    sdk.sealOriginalToolProcessListeners(owned.attempt);
            });
        }
        catch (error) {
            primary = { error };
        }
        if (owned)
            try {
                await sdk.waitOriginalToolProcessPhysical(owned.attempt);
            }
            catch (error) {
                if (!primary)
                    primary = { error };
                else if (primary.error !== error)
                    primary = { error: new AggregateError([primary.error, error], 'protection_worker_read_and_drain_failed', { cause: primary.error }) };
            }
        if (primary)
            throw primary.error;
        return value;
    }
    /** Main-only complete durable view, including registered canonical aliases.
     * It returns no writer and never derives a root from an untrusted marker. */
    async loadSessionSnapshot(taskId) {
        return this.#alias(taskId)?.snapshot ?? await this.#sessions.load(desktopObservationSessionId(taskId));
    }
    readProtection(taskId, context) {
        return readDesktopTaskProtection(taskId, { loadAlias: id => this.#alias(id, context), loadSession: async (id) => context === undefined ? this.#sessions.load(id) : readOriginalFileStoreSession(this.#sessions, id, context) });
    }
    async read(taskId) { return (await this.readProtection(taskId)).closure; }
    readProtectionSync(taskId) {
        const sessionId = desktopObservationSessionId(taskId), file = join(desktopObservationSessionsRoot(this.#root), `${sessionId}.json`);
        try {
            const alias = this.#alias(taskId);
            if (alias) {
                assertInitializedSnapshot(alias.snapshot);
                return { closure: mergeProtectedObservationClosures(undefined, alias.snapshot.protectedObservationClosure), executionProtected: true };
            }
            const stat = lstatSync(file);
            if (!stat.isFile() || stat.isSymbolicLink())
                throw Error('invalid sidecar');
            const value = JSON.parse(readFileSync(file, 'utf8'));
            if (value.schemaVersion !== 1 || value.sessionId !== sessionId)
                throw Error('invalid sidecar');
            if (!value.protectedObservationClosure || value.executionProtected !== undefined)
                assertInitializedSnapshot(value);
            return { closure: mergeProtectedObservationClosures(undefined, value.protectedObservationClosure),
                ...(value.executionProtected ? { executionProtected: true } : {}) };
        }
        catch (cause) {
            if (cause.code === 'ENOENT')
                return {};
            throw Object.assign(new Error('SOL_PI_PROTECTED_HISTORY_STORE_UNAVAILABLE', { cause }), { code: 'SOL_PI_PROTECTED_HISTORY_STORE_UNAVAILABLE' });
        }
    }
    readSync(taskId) { return this.readProtectionSync(taskId).closure; }
    getExecutionPersistence(taskId, assertCurrent, tracking) {
        return this.executionPersistence(taskId, assertCurrent, undefined, tracking);
    }
    executionPersistence(taskId, assertCurrent, layout, tracking) {
        assertCurrent();
        const run = (work) => tracking ? tracking.run(work) : work();
        const write = (work, method) => tracking ? tracking.write(work, method ? original => isConfirmedFileSessionPrecommitRejection(sessions, method, original) : undefined) : work();
        const sessions = layout ? new FileSessionStore(layout.canonicalRoot) : this.#sessions;
        const sessionId = desktopObservationSessionId(taskId);
        const root = layout?.canonicalRoot ?? join(this.#root, 'protected-observation-sessions');
        const check = (id) => { assertCurrent(); if (id !== sessionId)
            throw Error('SOL_PI_DESKTOP_SESSION_MISMATCH'); if (!layout)
            this.#assertNotAlias(taskId); };
        const denied = () => { assertCurrent(); throw Error('SOL_PI_DESKTOP_EXECUTION_STORE_OPERATION_DENIED'); };
        const load = async (id) => { check(id); const result = await sessions.load(id); check(id); return result; };
        const store = Object.freeze({
            load, loadLast: () => load(sessionId), list: async () => denied(), fork: async () => denied(),
            save: async (snapshot, options) => { check(snapshot.sessionId); return run(async () => { await write(() => sessions.save(snapshot, options), 'save'); check(snapshot.sessionId); }); },
            compareAndSave: async (input) => {
                check(input.nextSnapshot.sessionId);
                return run(async () => {
                    const receipt = await write(() => sessions.compareAndSave({ ...input, beforeCommit: () => {
                            check(input.nextSnapshot.sessionId);
                            return input.beforeCommit?.();
                        } }), 'compareAndSave');
                    check(input.nextSnapshot.sessionId);
                    return receipt;
                });
            },
            onCommit: listener => {
                assertCurrent();
                return sessions.onCommit(snapshot => {
                    if (snapshot.sessionId === sessionId) {
                        assertCurrent();
                        return listener(snapshot);
                    }
                });
            },
        });
        return Object.freeze({ root, store,
            routeCanonical: (next) => {
                assertCurrent();
                assertCompoundHostStorage(next);
                if (layout || !next.sourceRoots.includes(join(this.#root, 'protected-observation-sessions')))
                    throw Error('session_alias_source_unregistered');
                this.#workerEpoch++;
                this.#canonicalRoot = next.canonicalRoot;
                return this.executionPersistence(taskId, assertCurrent, next, tracking);
            },
            ...(layout ? {
                getCompoundTreeStore: (domain) => {
                    check(sessionId);
                    const binding = getCompoundExecutionDomainBinding(domain);
                    if (binding.storeRoot !== root || binding.canonicalSessionId !== sessionId)
                        throw Error('session_alias_domain_mismatch');
                    // The main factory retains this exact instance, including its commit
                    // notifications. It is never exposed to renderer or model arguments.
                    return sessions;
                },
                registerManagedAlias: async (admission, domain, lease) => {
                    check(sessionId);
                    const binding = getCompoundExecutionDomainBinding(domain), cap = getManagedCompoundAdmissionBinding(admission);
                    if (binding.storeRoot !== root || cap.childSessionId !== sessionId)
                        throw Error('session_alias_domain_mismatch');
                    assertSessionExecutionLease(lease, { root, sessionIdentity: sessionId });
                    const ancestor = getSessionExecutionAncestorLease(lease, { root, sessionIdentity: binding.canonicalSessionId });
                    domain.assertForEffect(ancestor);
                    getSessionExecutionAncestorLease(lease, { root, sessionIdentity: cap.parentSessionId });
                    return run(async () => {
                        const parent = await sessions.load(cap.parentSessionId), row = parent?.compoundOperations?.directOperations?.find(item => item.id === cap.parentOperationId);
                        const child = await sessions.load(sessionId);
                        lease.assertCurrent();
                        domain.assertForEffect(ancestor);
                        check(sessionId);
                        if (!child)
                            throw Error('session_alias_child_uninitialized');
                        assertInitializedSnapshot(child);
                        if (row?.stage !== 'started' || row.delegation?.admissionId !== cap.admissionId || row.delegation.generation !== cap.admissionGeneration || row.delegation.state !== 'live' || row.delegation.childPhase !== 'not_started' || row.delegation.childSessionIdentity !== sessionId || row.delegation.childStoreRoot !== root || row.delegation.managed?.operationId !== cap.operationId || row.delegation.managed.groupId !== cap.groupId || row.delegation.managed.agentId !== cap.agentId || row.delegation.managed.rootEpoch !== cap.rootEpoch)
                            throw Error('session_alias_child_admission_mismatch');
                        await write(async () => {
                            mkdirSync(this.#root, { recursive: true, mode: 0o700 });
                            await sessions.registerSessionAlias({ aliasId: createHash('sha256').update(JSON.stringify([this.#root, taskId])).digest('hex'), holderRoot: this.#root, holderId: taskId, targetSessionId: sessionId, domainInitializationId: binding.initializationId, domainGeneration: binding.generation, requestSource: 'agent', lease });
                        });
                    });
                },
                registerAlias: async (domain, lease) => {
                    check(sessionId);
                    const binding = getCompoundExecutionDomainBinding(domain);
                    if (binding.storeRoot !== root || binding.canonicalSessionId !== sessionId)
                        throw Error('session_alias_domain_mismatch');
                    return run(() => write(async () => {
                        mkdirSync(this.#root, { recursive: true, mode: 0o700 });
                        await sessions.registerSessionAlias({ aliasId: createHash('sha256').update(JSON.stringify([this.#root, taskId])).digest('hex'),
                            holderRoot: this.#root, holderId: taskId, targetSessionId: sessionId, domainInitializationId: binding.initializationId,
                            domainGeneration: binding.generation, requestSource: 'agent', lease });
                    }));
                }
            } : {}), initialize: async (snapshot, lease) => {
                check(snapshot.sessionId);
                if (snapshot.messages.length || snapshot.protectedObservationClosure || snapshot.semanticCompaction || snapshot.compoundOperations)
                    throw Error('SOL_PI_DESKTOP_FRESH_SESSION_REQUIRED');
                return run(async () => {
                    if (await load(sessionId))
                        throw Error('SOL_PI_DESKTOP_ALREADY_INITIALIZED');
                    await store.compareAndSave({ expectedStoreRevision: 0, expectedHistoryDigest: computeSessionHistoryDigest({ messages: [] }), nextSnapshot: snapshot, lease });
                });
            } });
    }
    async save(taskId, closure, sourceContext) {
        if (sourceContext !== undefined)
            assertSourceSyncCustodyCurrent(sourceContext);
        const alias = this.#alias(taskId, sourceContext);
        if (alias) {
            const actual = alias.snapshot.protectedObservationClosure;
            if (!actual || !isDeepStrictEqual(mergeProtectedObservationClosures(actual, closure), actual))
                throw Error('session_alias_closure_not_durable');
            if (sourceContext !== undefined)
                assertSourceSyncCustodyCurrent(sourceContext);
            return;
        }
        const previous = await (sourceContext === undefined ? this.#sessions.load(desktopObservationSessionId(taskId)) : readOriginalFileStoreSession(this.#sessions, desktopObservationSessionId(taskId), sourceContext));
        if (sourceContext !== undefined)
            assertSourceSyncCustodyCurrent(sourceContext);
        if (previous && !previous.protectedObservationClosure)
            assertInitializedSnapshot(previous);
        const validated = mergeProtectedObservationClosures(previous?.protectedObservationClosure, closure);
        if (previous && isDeepStrictEqual(previous.protectedObservationClosure, validated))
            return;
        const session = new AgentSessionState();
        const next = { ...(previous ?? session.exportSnapshot()), sessionId: desktopObservationSessionId(taskId),
            protectedObservationClosure: validated };
        if (sourceContext === undefined)
            await this.#sessions.save(next);
        else
            await saveOriginalFileStoreSession(this.#sessions, next, sourceContext);
        if (sourceContext !== undefined)
            assertSourceSyncCustodyCurrent(sourceContext);
    }
    async persistSession(taskId, snapshot) {
        this.#assertNotAlias(taskId);
        if (snapshot.sessionId !== desktopObservationSessionId(taskId))
            throw new Error('SOL_PI_DESKTOP_SESSION_MISMATCH');
        if (!snapshot.protectedObservationClosure) {
            const previous = await this.#sessions.load(snapshot.sessionId);
            if (!previous)
                throw Error('SOL_PI_DESKTOP_INITIALIZATION_REQUIRED');
            assertInitializedSnapshot(previous);
        }
        await this.#sessions.save(snapshot);
    }
}
// Capture after the class initializes; fixed function exports keep a cyclic
// Host/Store import from dereferencing a not-yet-initialized class. Callers
// still need the actual observation instance's private fields.
const originalObservationRead = DesktopTaskObservationStore.prototype.readProtection;
const originalObservationSave = DesktopTaskObservationStore.prototype.save;
const observationApply = Reflect.apply;
export function readOriginalTaskObservationProtection(...args) {
    return observationApply(originalObservationRead, this, args);
}
export function saveOriginalTaskObservationProtection(...args) {
    return observationApply(originalObservationSave, this, args);
}
