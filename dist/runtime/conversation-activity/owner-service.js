import { AttentionWorkReader } from './attention-work-reader.js';
import { assertBeforeEffects } from '../verification/before-effects.js';
import { captureProjectForwardData, projectForwardDigest } from './project-forward-snapshot-data.js';
import { projectUnavailableActivityAttention } from './attention-projector.js';
/** Same semantics through the single writer. Renderer/model payloads cannot
 * choose a daemon actor or invoke producer methods through user IPC. */
export class ConversationActivityAttachedService {
    client;
    actorId;
    attention;
    disposed = false;
    closing;
    disposeFailure;
    work = new Set();
    workCut;
    own(begin) {
        let completed, failed;
        const reservation = new Promise((resolve, reject) => { completed = resolve; failed = reject; });
        this.work.add(reservation);
        void reservation.then(() => this.work.delete(reservation), () => this.work.delete(reservation));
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
    subscriptions = new Set();
    readerBirths = new WeakMap();
    attentionWork;
    nativeRounds = new Map();
    project;
    legacyProjectViews = new WeakSet();
    constructor(client, actorId, attention, project) {
        this.client = client;
        this.actorId = actorId;
        this.attention = attention;
        if (project)
            this.project = Object.freeze({ store: project.store, assertUserRead: project.assertUserRead.bind(project) });
    }
    actor(actor) { if (this.disposed || actor.requestSource !== 'user' || actor.actorId !== this.actorId)
        throw new Error('activity_actor_forbidden'); }
    prepareAssociation(input, actor) { this.actor(actor); return this.client.request('prepare', input); }
    async registerMcpReader(endpointId, sourceIncarnation, actor) {
        this.actor(actor);
        const status = await this.client.request('status');
        this.actor(actor);
        if (!status?.features?.includes('attention_reader_birth_v1'))
            return false;
        await this.client.request('attentionReaderRegister', { endpointId, sourceIncarnation });
        this.actor(actor);
        return true;
    }
    async prepareMcpReaderAssociation(input, actor) {
        this.actor(actor);
        const receipt = await this.client.request('attentionPrepare', input);
        this.actor(actor);
        const frame = Object.freeze({ kind: 'mcp_reader_birth_v1' });
        this.readerBirths.set(frame, { operationId: input.operationId, sourceBirthRef: receipt.sourceBirthRef, ownerEpoch: this.client.ownerEpoch });
        return frame;
    }
    async bindMcpReaderWork(binding, reference, frame, actor) {
        this.actor(actor);
        const birth = this.readerBirths.get(frame);
        if (!birth || birth.operationId !== binding.operationId || birth.ownerEpoch !== this.client.ownerEpoch || binding.source !== 'mcp')
            throw Error('attention_reader_forbidden');
        const { source: _source, actualExecutionThreadId: _executionThread, ...fields } = binding;
        return this.client.request('attentionBind', { sourceBirthRef: birth.sourceBirthRef, binding: fields, reference });
    }
    async forgetMcpReaderAssociation(frame, actor) {
        this.actor(actor);
        const birth = this.readerBirths.get(frame);
        if (!birth || birth.ownerEpoch !== this.client.ownerEpoch)
            throw Error('attention_reader_forbidden');
        await this.client.request('attentionForget', { operationId: birth.operationId, sourceBirthRef: birth.sourceBirthRef });
    }
    bindWork(binding, reference) { return this.client.request('bind', { ...binding, ...(reference ? { mcpReference: reference } : {}) }); }
    forgetUnboundAssociation(operationId) { void this.client.request('forgetAssociation', { operationId }).catch(() => { }); }
    canReadSource(watchId) { return this.client.request('canReadSource', { watchId }); }
    acceptEvent(watchId, event, currentSource) {
        if (currentSource && !currentSource())
            return Promise.reject(new Error('activity_source_superseded'));
        return this.client.request('ingest', { watchId, event });
    }
    acceptRetainedPage(watchId, page) { return this.client.request('retainedPage', { watchId, page }); }
    reconcileSnapshot(watchId, epoch, sequence, state, historyGap = true) { return this.client.request('reconcile', { watchId, epoch, sequence, state, historyGap }); }
    confirmFreshness(watchId) { return this.client.request('freshness', { watchId }); }
    sourceUnavailable(watchId, freshness, errorCode) { return this.client.request('unavailable', { watchId, freshness, errorCode }); }
    listActivities(threadId, actor, page) { this.actor(actor); return this.client.request('list', { threadId, ...page }); }
    async subscribe(threadId, actor, handler) {
        this.actor(actor);
        const stop = await this.client.subscribe(threadId, handler);
        if (this.disposed) {
            stop();
            throw new Error('activity_service_disposed');
        }
        const cleanup = () => { stop(); this.subscriptions.delete(cleanup); };
        this.subscriptions.add(cleanup);
        return cleanup;
    }
    async subscribeOverview(actor, handler) {
        this.actor(actor);
        const stop = await this.client.subscribeOverview(handler);
        if (this.disposed) {
            stop();
            throw new Error('activity_service_disposed');
        }
        const cleanup = () => { stop(); this.subscriptions.delete(cleanup); };
        this.subscriptions.add(cleanup);
        return cleanup;
    }
    basicGetWork(watchId, actor) { this.actor(actor); return this.client.request('work', { watchId }); }
    workReader() {
        if (!this.attention)
            throw Error('attention_inventory_unavailable');
        return this.attentionWork ??= new AttentionWorkReader({ reader: this.attention.reader, assertNative: (watch, actor) => { this.actor(actor); this.attention.assertNative(watch, actor); },
            base: (id, actor) => this.basicGetWork(id, actor), begin: async (id, actor) => {
                this.actor(actor);
                if (!this.attention.isNativeBinding?.(id))
                    return this.client.request('attentionReadBegin', { watchId: id });
                const result = await this.nativeRequest('attentionReadBegin', { watchId: id }, actor);
                this.nativeRounds.set(result.value.roundId, result.connection);
                return result.value;
            }, finalize: async (input, actor) => {
                this.actor(actor);
                const round = typeof input.roundId === 'string' ? input.roundId : '';
                const connection = this.nativeRounds.get(round);
                if (!connection)
                    return this.client.request('attentionReadFinalize', input);
                try {
                    return (await this.nativeRequest('attentionReadFinalize', input, actor, connection)).value;
                }
                finally {
                    this.nativeRounds.delete(round);
                }
            }, abort: async (id, actor) => {
                this.actor(actor);
                const connection = this.nativeRounds.get(id);
                if (!connection)
                    return this.client.request('attentionReadAbort', { roundId: id });
                try {
                    return (await this.nativeRequest('attentionReadAbort', { roundId: id }, actor, connection)).value;
                }
                finally {
                    this.nativeRounds.delete(id);
                }
            }, onError: this.attention.onError });
    }
    nativeRequest(method, input, actor, expected) {
        const current = () => { this.actor(actor); if (!this.attention?.nativeCurrent)
            throw Error('activity_native_read_forbidden'); this.attention.nativeCurrent(actor); if (expected)
            this.client.assertNativeConnectionCurrent(expected); };
        return this.client.requestNative(method, input, current);
    }
    projectUser(watchId, actor) {
        this.actor(actor);
        if (!this.project)
            throw Error('activity_project_return_unverified');
        const watch = this.project.store.getWatch(watchId);
        if (!watch || watch.source !== 'kswarm')
            throw Error('activity_source_superseded');
        assertBeforeEffects(() => this.project.assertUserRead(watch, actor));
        this.actor(actor);
        return watch;
    }
    async projectGetWork(watchId, actor, dismiss) {
        const before = this.projectUser(watchId, actor), identity = JSON.stringify(before), current = () => { if (JSON.stringify(this.projectUser(watchId, actor)) !== identity)
            throw Error('activity_source_superseded'); };
        let view;
        try {
            view = await this.client.readProjectWork(watchId, before.workId, current, dismiss);
        }
        catch (error) {
            if (dismiss || !this.client.isProjectForwardUnsupported(error))
                throw error;
            current();
            const projection = this.project.store.getProjection(watchId);
            if (!projection)
                throw Error('activity_source_unavailable');
            // A valid old-owner status only permits a local ordinary unavailable
            // display. No fallback RPC, witness, strong stage or execution grant.
            const { summary: _summary, ...ordinary } = projection;
            view = captureProjectForwardData({ watch: before, projection: { ...ordinary, freshness: 'unavailable', errorCode: 'activity_project_forward_unsupported' }, presentation: { ...projectUnavailableActivityAttention(before, projection.revision), protocolUnavailable: true } });
            this.legacyProjectViews.add(view);
        }
        current();
        this.assertProjectWorkReadCurrent(view, actor);
        return view;
    }
    assertProjectWorkReadCurrent(raw, actor) {
        this.actor(actor);
        if (!this.project || !raw || typeof raw !== 'object')
            throw Error('activity_project_return_unverified');
        const legacy = this.legacyProjectViews.has(raw), stamp = legacy ? null : this.client.assertProjectWorkReadCurrent(raw), view = raw;
        if (projectForwardDigest(this.projectUser(view.watch.watchId, actor)) !== projectForwardDigest(view.watch))
            throw Error('activity_source_superseded');
        if (stamp) {
            const members = this.project.store.assertProjectForwardSnapshot(stamp, view);
            for (const member of members)
                if (!member.deleted && member.watch.status === 'active')
                    assertBeforeEffects(() => this.project.assertUserRead(member.watch, actor));
            this.actor(actor);
            this.project.store.assertProjectForwardSnapshot(stamp, view);
        }
        if (!legacy)
            this.client.assertProjectWorkReadCurrent(raw);
        this.actor(actor);
    }
    getWork(watchId, actor) { this.actor(actor); return this.own(() => this.project?.store.getWatch(watchId)?.source === 'kswarm' ? this.projectGetWork(watchId, actor) : this.attention ? this.workReader().getWork(watchId, actor) : this.basicGetWork(watchId, actor)); }
    dismissAttention(watchId, input, actor) { this.actor(actor); return this.own(() => this.project?.store.getWatch(watchId)?.source === 'kswarm' ? this.projectGetWork(watchId, actor, input) : this.workReader().dismiss(watchId, input, actor)); }
    async authorizeRead(watchId, actor) {
        this.actor(actor);
        const status = await this.client.request('status');
        this.actor(actor);
        if (status?.features?.includes('attention_read_round_v1'))
            return this.client.request('authorizeRead', { watchId });
        // Old owners only have the nonaggregated work protocol. They acquire no new
        // complete-inventory qualification through this compatibility read.
        const { watch, projection } = await this.basicGetWork(watchId, actor);
        this.actor(actor);
        if (projection.errorCode === 'activity_source_forbidden')
            throw Error('activity_source_forbidden');
        return { watch, projection };
    }
    markRead(threadId, through, actor) { this.actor(actor); return this.client.request('read', { threadId, through }); }
    unreadThreads(actor) { this.actor(actor); return this.client.request('unread'); }
    updateReporting(watchId, preference, revision, actor) { this.actor(actor); return this.client.request('reporting', { watchId, preference, revision }); }
    stopWatch(watchId, revision, actor) { this.actor(actor); return this.client.request('stop', { watchId, revision }); }
    handleThreadDeletion(threadId, operationId) { void this.client.request('deleted', { threadId, operationId }).catch(() => { }); }
    start() { }
    close() {
        if (this.closing)
            return this.closing;
        let completed, failed;
        this.closing = new Promise((resolve, reject) => { completed = resolve; failed = reject; });
        const failures = [];
        try {
            this.dispose();
        }
        catch (error) {
            failures.push(error);
        }
        const active = [...(this.workCut ?? this.work)];
        try {
            active.push(this.client.close());
        }
        catch (error) {
            failures.push(error);
        }
        void Promise.allSettled(active).then(results => { failures.push(...results.flatMap(result => result.status === 'rejected' ? [result.reason] : [])); if (failures.length)
            failed(new AggregateError(failures, 'activity_attached_service_drain_failed'));
        else
            completed(); }, failed);
        return this.closing;
    }
    dispose() {
        if (this.disposed) {
            if (this.disposeFailure)
                throw this.disposeFailure.error;
            return;
        }
        this.disposed = true;
        this.workCut = [...this.work];
        this.client.seal();
        this.nativeRounds.clear();
        const failures = [];
        for (const stop of this.subscriptions)
            try {
                stop();
            }
            catch (error) {
                failures.push(error);
            }
        this.subscriptions.clear();
        try {
            this.client.dispose();
        }
        catch (error) {
            failures.push(error);
        }
        if (failures.length) {
            const error = new AggregateError(failures, 'activity_attached_service_dispose_failed');
            this.disposeFailure = { error };
            throw error;
        }
    }
}
