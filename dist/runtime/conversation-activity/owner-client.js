import { connectOriginalActivityOwner, requestOriginalActivityOwner } from './owner-client-connection.js';
import { randomUUID } from 'node:crypto';
import { activityOwnerAddress } from './owner-protocol.js';
import { readNativeSourceCredential } from './native-source-credentials.js';
import { assertBeforeEffects } from '../verification/before-effects.js';
import { z } from 'zod/v3';
import { captureProjectForwardData, parseProjectForwardStamp, projectForwardDigest } from './project-forward-snapshot-data.js';
import { projectUnavailableActivityAttention } from './attention-projector.js';
const projectKey = z.string().min(1).max(256), projectSequence = z.number().int().nonnegative().safe();
const negativeSchema = z.object({ type: z.literal('projectNegative'), protocol: z.literal(1), ownerEpoch: projectKey, projectId: projectKey, sequence: projectSequence }).strict();
const settledSchema = negativeSchema.extend({ type: z.literal('projectSettled') });
const applyActivityOwnerConnect = Reflect.apply;
/** Authenticated attachment. A lost mutation response is never replayed. */
export class ConversationActivityOwnerClient {
    role;
    instanceId;
    address;
    ownerEpoch;
    socket;
    connecting;
    connectionIncarnation;
    nativeAuthorization;
    nativeConnections = new WeakMap();
    projectControls = new Map();
    projectThreads = new Map();
    projectViews = new WeakMap();
    projectProtocol;
    projectUnsupported = new WeakSet();
    buffer = '';
    disposed = false;
    #sealed = false;
    #closing;
    #admissionCut;
    #admissions = new Set();
    #sockets = new Map();
    /** Reserve before SDK entry. */
    #admit(begin) {
        if (this.#sealed)
            return Promise.reject(new Error('activity_client_disposed'));
        let completed, failed;
        const reservation = new Promise((resolve, reject) => { completed = resolve; failed = reject; });
        this.#admissions.add(reservation);
        void reservation.then(() => this.#admissions.delete(reservation), () => this.#admissions.delete(reservation));
        try {
            const raw = begin();
            void raw.then(() => completed(), failed);
            return raw;
        }
        catch (error) {
            failed(error);
            return Promise.reject(error);
        }
    }
    /** Negative admission cut. */
    seal() {
        if (this.#sealed)
            return;
        this.#sealed = true;
        this.#admissionCut = [...this.#admissions];
        this.disconnectListeners.clear();
        this.subscriptions.clear();
    }
    trackSocket(socket) {
        let closed;
        const row = { promise: new Promise(resolve => { closed = resolve; }), observing: false };
        this.#sockets.set(socket, row);
        socket.once('close', () => { this.#sockets.delete(socket); closed(); });
        row.observing = true;
    }
    disconnectListeners = new Set();
    onDisconnect(listener) { if (this.#sealed)
        throw new Error('activity_client_disposed'); this.disconnectListeners.add(listener); return () => { this.disconnectListeners.delete(listener); }; }
    pending = new Map();
    subscriptions = new Map();
    constructor(dataRoot, role, instanceId) {
        this.role = role;
        this.instanceId = instanceId;
        this.address = activityOwnerAddress(dataRoot);
    }
    connect() {
        return this.#admit(() => this.#connectEntered());
    }
    #connectEntered() {
        return applyActivityOwnerConnect(connectOriginalActivityOwner, this, [negativeSchema, settledSchema]);
    }
    request(method, params = {}) {
        return this.#admit(() => this.#requestEntered(method, params));
    }
    async #requestEntered(method, params = {}) {
        if (method === 'sourceRestart' || method === 'sourceEnsure')
            this.invalidateProjectReads();
        await this.#connectEntered();
        return this.requestOnSocket(method, params, this.captureConnection());
    }
    captureConnection() {
        if (this.disposed || !this.socket || this.socket.destroyed || !this.ownerEpoch || !this.connectionIncarnation)
            throw Error('activity_owner_connection_lost');
        return { socket: this.socket, epoch: this.ownerEpoch, incarnation: this.connectionIncarnation };
    }
    assertConnection(connection) {
        if (this.disposed || connection.socket.destroyed || this.socket !== connection.socket || this.ownerEpoch !== connection.epoch || this.connectionIncarnation !== connection.incarnation)
            throw Error('activity_native_source_connection_stale');
    }
    requestOnSocket(method, params, connection, current, receive, validate) {
        return applyActivityOwnerConnect(requestOriginalActivityOwner, this, [method, params, connection, current, receive, validate]);
    }
    projectControl(projectId) {
        projectKey.parse(projectId);
        let state = this.projectControls.get(projectId);
        if (!state) {
            if (this.projectControls.size >= 512)
                throw Error('activity_project_read_capacity');
            state = { nonce: randomUUID(), dirty: false, floor: 0 };
            this.projectControls.set(projectId, state);
        }
        return state;
    }
    async requireProjectProtocol(connection) {
        const old = this.projectProtocol;
        if (old?.socket === connection.socket && old.epoch === connection.epoch && old.incarnation === connection.incarnation)
            return old.promise;
        const promise = this.requestOnSocket('status', {}, connection).then(raw => { this.assertConnection(connection); const status = z.object({ features: z.array(z.string()).optional() }).passthrough().parse(raw); if (!status.features?.includes('project_work_read_v1')) {
            const error = Error('activity_project_forward_unsupported');
            this.projectUnsupported.add(error);
            throw error;
        } });
        this.projectProtocol = { ...connection, promise };
        return promise;
    }
    /** Known local invalidation is synchronous. It never creates Source proof. */
    invalidateProjectReads(projectId) {
        const states = projectId === undefined ? this.projectControls.values() : [this.projectControl(projectId)];
        for (const state of states) {
            state.nonce = randomUUID();
            state.dirty = true;
            state.barrier = undefined;
        }
    }
    isProjectForwardUnsupported(error) { return Boolean(error && typeof error === 'object' && this.projectUnsupported.has(error)); }
    projectConnectionChanged(status) {
        return this.#admit(() => this.#projectConnectionChangedEntered(status));
    }
    #projectConnectionChangedEntered(status) {
        const projects = [...this.projectControls.keys()];
        this.invalidateProjectReads();
        return status === 'connected' ? Promise.all(projects.map(id => this.#hintProjectEntered(id))).then(() => undefined) : Promise.resolve();
    }
    hintProject(projectId) {
        return this.#admit(() => this.#hintProjectEntered(projectId));
    }
    #hintProjectEntered(projectId) {
        const state = this.projectControl(projectId), nonce = randomUUID();
        state.nonce = nonce;
        state.dirty = true;
        const barrier = (async () => {
            await this.#connectEntered();
            const connection = this.captureConnection();
            await this.requireProjectProtocol(connection);
            this.assertConnection(connection);
            if (state.nonce !== nonce)
                throw Error('activity_project_hint_superseded');
            const schema = z.object({ protocol: z.literal(1), ownerEpoch: z.literal(connection.epoch), projectId: z.literal(projectId), nonce: z.literal(nonce), sequence: projectSequence }).strict();
            let ack;
            await this.requestOnSocket('projectHint', { projectId, nonce }, connection, undefined, raw => {
                const response = ack ?? schema.parse(raw);
                this.assertConnection(connection);
                if (state.nonce !== nonce || state.connection?.socket !== connection.socket || state.sequence === undefined || response.sequence > state.sequence)
                    throw Error('activity_project_hint_unconfirmed');
                state.floor = response.sequence;
                state.dirty = false;
            }, raw => { ack = schema.parse(captureProjectForwardData(raw)); });
        })();
        state.barrier = barrier;
        void barrier.catch(() => { if (state.barrier === barrier)
            state.barrier = undefined; });
        return barrier;
    }
    /** Only this dedicated actual pending response path can mint a project view
     * receipt. Generic request JSON never enters this receive callback. */
    decodeProjectResponse(raw, connection, watchId, projectId) {
        const envelope = z.object({ protocol: z.literal(1), ownerEpoch: z.literal(connection.epoch), projectId: z.literal(projectId), sequence: projectSequence, view: z.unknown(), stamp: z.unknown() }).strict().parse(captureProjectForwardData(raw));
        const view = envelope.view;
        if (!view || view.watch?.watchId !== watchId || view.watch.source !== 'kswarm' || view.watch.workId !== projectId)
            throw Error('activity_project_forward_data_invalid');
        const stamp = envelope.stamp === null ? null : parseProjectForwardStamp(envelope.stamp);
        if (stamp) {
            if (stamp.watchId !== watchId || stamp.viewDigest !== projectForwardDigest(view))
                throw Error('activity_project_forward_data_invalid');
        }
        else if (view.attentionState || view.presentation?.deliveryStage !== 'none' || view.presentation?.protocolUnavailable !== true
            || projectForwardDigest(view.presentation) !== projectForwardDigest({ ...projectUnavailableActivityAttention(view.watch, view.projection.revision), protocolUnavailable: true }))
            throw Error('activity_project_forward_data_invalid');
        return { envelope, view, stamp };
    }
    readProjectWork(watchId, projectId, current, dismiss) {
        return this.#admit(() => this.#readProjectWorkEntered(watchId, projectId, current, dismiss));
    }
    async #readProjectWorkEntered(watchId, projectId, current, dismiss) {
        projectKey.parse(watchId);
        const state = this.projectControl(projectId);
        assertBeforeEffects(current);
        await this.#connectEntered();
        const connection = this.captureConnection();
        await this.requireProjectProtocol(connection);
        assertBeforeEffects(current);
        this.assertConnection(connection);
        if (state.dirty && !state.barrier)
            await this.#hintProjectEntered(projectId);
        const nonce = state.nonce;
        if (state.barrier)
            await state.barrier;
        assertBeforeEffects(current);
        this.assertConnection(connection);
        if (state.dirty || state.nonce !== nonce)
            throw Error('activity_project_hint_unconfirmed');
        let decoded;
        const view = await this.requestOnSocket(dismiss ? 'projectDismissRead' : 'projectWorkRead', { watchId, projectId, ...(dismiss ? { dismiss } : {}) }, connection, current, raw => {
            const { envelope, view: value, stamp } = decoded ?? this.decodeProjectResponse(raw, connection, watchId, projectId);
            this.assertConnection(connection);
            assertBeforeEffects(current);
            if (state.dirty || state.nonce !== nonce || state.connection?.socket !== connection.socket || state.sequence !== envelope.sequence || envelope.sequence < state.floor)
                throw Error('activity_project_read_superseded');
            let threads = this.projectThreads.get(projectId);
            if (!threads) {
                threads = new Map();
                this.projectThreads.set(projectId, threads);
            }
            if (threads.size >= 512 && !threads.has(watchId))
                throw Error('activity_project_read_capacity');
            threads.set(watchId, value.watch.origin.threadId);
            this.projectViews.set(value, { connection, projectId, sequence: envelope.sequence, nonce, stamp });
            return value;
        }, raw => { decoded = this.decodeProjectResponse(raw, connection, watchId, projectId); });
        assertBeforeEffects(current);
        this.#assertProjectWorkReadCurrentEntered(view);
        return view;
    }
    assertProjectWorkReadCurrent(raw) {
        if (this.#sealed)
            throw new Error('activity_client_disposed');
        return this.#assertProjectWorkReadCurrentEntered(raw);
    }
    #assertProjectWorkReadCurrentEntered(raw) {
        const record = raw && typeof raw === 'object' ? this.projectViews.get(raw) : undefined;
        if (!record)
            throw Error('activity_project_return_unverified');
        this.assertConnection(record.connection);
        const state = this.projectControls.get(record.projectId);
        if (!state || state.dirty || state.nonce !== record.nonce || state.connection?.socket !== record.connection.socket || state.sequence !== record.sequence)
            throw Error('activity_project_read_superseded');
        return record.stamp;
    }
    /** Fixed to this actual socket. A reconnect never replays a Native request. */
    requestNative(method, params = {}, current) {
        return this.#admit(() => this.#requestNativeEntered(method, params, current));
    }
    async #requestNativeEntered(method, params = {}, current) {
        assertBeforeEffects(current);
        const connection = await this.authorizeNativeSource();
        assertBeforeEffects(current);
        this.#assertNativeConnectionCurrentEntered(connection);
        const captured = this.nativeConnections.get(connection);
        const value = await this.requestOnSocket(method, params, captured, current);
        assertBeforeEffects(current);
        this.#assertNativeConnectionCurrentEntered(connection);
        return { value, connection };
    }
    authorizeNativeSource() {
        return this.#admit(() => this.#authorizeNativeSourceEntered());
    }
    async #authorizeNativeSourceEntered() {
        if (this.role !== 'producer')
            throw Error('activity_native_source_forbidden');
        await this.#connectEntered();
        const captured = this.captureConnection();
        const old = this.nativeAuthorization;
        if (old && old.socket === captured.socket && old.epoch === captured.epoch && old.incarnation === captured.incarnation)
            return old.promise;
        const promise = Promise.resolve().then(async () => {
            this.assertConnection(captured);
            const status = await this.requestOnSocket('status', {}, captured);
            this.assertConnection(captured);
            if (status.nativeSourceProtocol !== 1)
                throw Error('activity_native_source_unsupported');
            const credential = readNativeSourceCredential(this.address);
            this.assertConnection(captured);
            const result = await this.requestOnSocket('authorizeNativeSource', { nativeSourceProtocol: 1, ownerEpoch: captured.epoch, token: credential.token }, captured);
            this.assertConnection(captured);
            if (result.nativeSourceProtocol !== 1 || result.ownerEpoch !== captured.epoch)
                throw Error('activity_native_source_forbidden');
            const frame = Object.freeze({ ownerEpoch: captured.epoch, connectionIncarnation: captured.incarnation });
            this.nativeConnections.set(frame, captured);
            return frame;
        });
        const authorization = { ...captured, promise };
        this.nativeAuthorization = authorization;
        void promise.catch(() => { if (this.nativeAuthorization === authorization)
            this.nativeAuthorization = undefined; });
        return promise;
    }
    assertNativeConnectionCurrent(frame) {
        if (this.#sealed)
            throw new Error('activity_client_disposed');
        this.#assertNativeConnectionCurrentEntered(frame);
    }
    #assertNativeConnectionCurrentEntered(frame) {
        const captured = this.nativeConnections.get(frame);
        if (!captured)
            throw Error('activity_native_source_connection_stale');
        this.assertConnection(captured);
    }
    subscribe(threadId, handler) {
        return this.#admit(() => this.#subscribeEntered(threadId, handler));
    }
    async #subscribeEntered(threadId, handler) {
        const subscriptionId = randomUUID();
        this.subscriptions.set(subscriptionId, { threadId, handler });
        try {
            await this.#requestEntered('subscribe', { threadId, subscriptionId });
        }
        catch (error) {
            this.subscriptions.delete(subscriptionId);
            throw error;
        }
        return () => { this.subscriptions.delete(subscriptionId); if (!this.disposed)
            void this.request('unsubscribe', { subscriptionId }).catch(() => { }); };
    }
    subscribeOverview(handler) {
        return this.#admit(() => this.#subscribeOverviewEntered(handler));
    }
    async #subscribeOverviewEntered(handler) {
        const subscriptionId = randomUUID();
        this.subscriptions.set(subscriptionId, { threadId: null, handler });
        try {
            await this.#requestEntered('overview', { subscriptionId });
        }
        catch (error) {
            this.subscriptions.delete(subscriptionId);
            throw error;
        }
        return () => { this.subscriptions.delete(subscriptionId); if (!this.disposed)
            void this.request('unsubscribe', { subscriptionId }).catch(() => { }); };
    }
    close() {
        if (this.#closing)
            return this.#closing;
        let completed, failed;
        this.#closing = new Promise((resolve, reject) => { completed = resolve; failed = reject; });
        void this.#closing.catch(() => { });
        this.seal();
        void (async () => {
            const failures = [];
            const results = await Promise.allSettled(this.#admissionCut ?? []);
            for (const result of results)
                if (result.status === 'rejected')
                    failures.push(result.reason);
            this.disposed = true;
            this.nativeAuthorization = undefined;
            const closing = [];
            for (const [socket, row] of this.#sockets) {
                try {
                    socket.destroy();
                    if (row.observing)
                        closing.push(row.promise);
                    else
                        failures.push(new Error('activity_socket_close_unconfirmed'));
                }
                catch (error) {
                    failures.push(error);
                }
            }
            const sockets = await Promise.allSettled(closing);
            for (const result of sockets)
                if (result.status === 'rejected')
                    failures.push(result.reason);
            if (failures.length)
                throw new AggregateError(failures, 'activity_client_drain_failed');
        })().then(completed, failed);
        return this.#closing;
    }
    dispose() { this.seal(); void this.close(); }
}
