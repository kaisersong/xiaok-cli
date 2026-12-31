import { assistantDigestEnvelopeSchema, assistantNotificationSuppression } from '../assistant/notification-policy.js';
import { unavailableProjection, unavailableActivity } from './disclosure.js';
import { projectActivityAttention, projectUnavailableActivityAttention } from './attention-projector.js';
import { randomUUID } from 'node:crypto';
import { ActivityAttentionReaders } from './attention-reader-owner.js';
import { AttentionWorkReader } from './attention-work-reader.js';
import { nativeAttentionBindingDigest, nativeAttentionReferenceSchema } from './native-attention-source.js';
import { captureScopedProjectActivityAudience } from './project-scoped-activity-data.js';
import { assertBeforeEffects } from '../verification/before-effects.js';
const taskSourceIdentity = (watch) => JSON.stringify([nativeAttentionBindingDigest(watch), watch.generation, watch.status]);
/** Owned by the host, with actor and thread identity supplied by main's registry. */
export class ConversationActivityService {
    options;
    subscribers = new Set();
    timer;
    disposed = false;
    closing;
    drainWork = new Set();
    /** Reserve ownership before any synchronous producer prefix can reenter close. */
    own(begin) {
        let completed, failed;
        const reservation = new Promise((resolve, reject) => { completed = resolve; failed = reject; });
        this.drainWork.add(reservation);
        void reservation.then(() => { this.drainWork.delete(reservation); }, () => {
            this.drainWork.delete(reservation);
        });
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
    reporting;
    notifying;
    retentionTicks = 0;
    pendingChanges = new Map();
    localReaderClient = { role: 'producer', active: true };
    localReaders;
    attentionWork;
    readerBirths = new WeakMap();
    projectSource;
    projectPages = new WeakMap();
    projectOrdinaryFrames = new WeakMap();
    projectStrongFrames = new WeakMap();
    projectAccepted = new Map();
    projectPublished = new Map();
    projectForwardResults = new WeakMap();
    projectReadInvalidated;
    projectPublishPending = new Map();
    taskSources = new WeakMap();
    nativeOperations = new WeakMap();
    nativeRounds = new Map();
    assertNativeActor(actor) {
        this.assertUser(actor);
        const source = this.options.nativeAttentionSource;
        if (!source)
            throw Error('activity_native_source_unsupported');
        assertBeforeEffects(() => source.assertActorCurrent(actor));
        this.assertUser(actor);
    }
    nativeOperation(actor, action, watchIds, roundId, cleanup, run) {
        return this.own(async () => {
            this.assertUser(actor);
            if (!cleanup)
                this.assertNativeActor(actor);
            const context = Object.freeze(Object.create(null)), state = { active: true, actor, action, watchIds, roundId, cleanup };
            this.nativeOperations.set(context, state);
            try {
                const result = await run(context);
                if (!cleanup)
                    this.assertNativeActor(actor);
                return result;
            }
            finally {
                state.active = false;
                this.nativeOperations.delete(context);
            }
        });
    }
    assertNativeOperation(authorization) {
        const state = authorization.context && this.nativeOperations.get(authorization.context);
        if (!state?.active || state.action !== authorization.action || !state.watchIds.has(authorization.watchId) || state.roundId !== authorization.roundId)
            throw Error('activity_native_source_forbidden');
        this.assertUser(state.actor);
        if (state.roundId) {
            const round = this.nativeRounds.get(state.roundId);
            if (!round || round.actor !== state.actor || !round.watchIds.has(authorization.watchId))
                throw Error('attention_round_conflict');
        }
        if (state.cleanup) {
            if (state.action !== 'abort')
                throw Error('activity_native_source_forbidden');
        }
        else
            this.assertNativeActor(state.actor);
        return state;
    }
    readers() {
        if (this.disposed)
            throw Error('activity_service_disposed');
        return this.localReaders ??= new ActivityAttentionReaders({ store: this.options.store, service: this, actor: { requestSource: 'user', actorId: this.options.actorId }, ownerEpoch: randomUUID(), getThread: this.options.getThread,
            assertProducer: (client, threadId) => { if (client !== this.localReaderClient || this.disposed)
                throw Error('activity_producer_forbidden'); if (threadId !== undefined)
                this.thread(threadId); },
            assertNativeProducer: (client, _thread, authorization) => { if (client !== this.localReaderClient)
                throw Error('activity_native_source_forbidden'); this.assertNativeOperation(authorization); },
            assertNativeCleanupOwner: (client, roundId, context) => {
                const state = context && this.nativeOperations.get(context), round = this.nativeRounds.get(roundId);
                if (client !== this.localReaderClient || !state?.active || state.action !== 'abort' || state.roundId !== roundId || !round || round.actor !== state.actor)
                    throw Error('activity_native_source_forbidden');
            } });
    }
    qualifyNativeAttentionReader(watchId, actor) {
        return this.nativeOperation(actor, 'qualify', new Set([watchId]), undefined, false, async (context) => {
            const reference = this.options.nativeAttentionSource.inspect(actor, watchId);
            this.assertNativeActor(actor);
            return this.readers().qualifyNative(this.localReaderClient, { watchId, ...(reference === undefined ? {} : { reference: nativeAttentionReferenceSchema.parse(reference) }) }, context);
        });
    }
    beginNativeAttentionRead(watchId, actor) {
        return this.own(async () => {
            this.assertNativeActor(actor);
            const members = this.options.store.captureAttentionRead(watchId).members.filter(member => !member.deleted && member.watch.status === 'active').map(member => member.watch.watchId);
            let allocated;
            try {
                return await this.nativeOperation(actor, 'begin', new Set(members), undefined, false, async (context) => {
                    const round = await this.readers().begin(this.localReaderClient, { watchId }, context);
                    const owned = { actor, watchIds: new Set((round.memberSlots ?? round.readerSlots).map(slot => slot.watchId)) };
                    this.nativeRounds.set(round.roundId, owned);
                    allocated = { roundId: round.roundId, owned };
                    this.assertNativeActor(actor);
                    return round;
                });
            }
            catch (primary) {
                // The outer operation itself has a post-await guard. It owns cleanup
                // even when withdrawal occurs after the inner body already returned.
                if (allocated && this.nativeRounds.get(allocated.roundId) === allocated.owned)
                    try {
                        await this.abortNativeAttentionRead(allocated.roundId, actor);
                    }
                    catch (cleanup) {
                        throw new AggregateError([primary, cleanup], 'native_attention_begin_cleanup_failed');
                    }
                throw primary;
            }
        });
    }
    finalizeNativeAttentionRead(input, actor) {
        const roundId = typeof input.roundId === 'string' ? input.roundId : '', owned = this.nativeRounds.get(roundId);
        if (!owned || owned.actor !== actor)
            throw Error('attention_round_conflict');
        return this.nativeOperation(actor, 'finalize', owned.watchIds, roundId, false, async (context) => {
            const result = await this.readers().finalize(this.localReaderClient, input, context);
            if (this.nativeRounds.get(roundId) === owned)
                this.nativeRounds.delete(roundId);
            return result;
        });
    }
    abortNativeAttentionRead(roundId, actor) {
        const owned = this.nativeRounds.get(roundId);
        if (!owned || owned.actor !== actor)
            throw Error('attention_round_conflict');
        return this.nativeOperation(actor, 'abort', owned.watchIds, roundId, true, context => {
            try {
                return this.readers().abort(this.localReaderClient, { roundId }, context);
            }
            finally {
                if (this.nativeRounds.get(roundId) === owned)
                    this.nativeRounds.delete(roundId);
            }
        });
    }
    async registerMcpReader(endpointId, sourceIncarnation, actor) {
        this.assertUser(actor);
        const readers = this.readers();
        readers.noteMcpRegistration(this.localReaderClient, { endpointId });
        readers.register(this.localReaderClient, { endpointId, sourceIncarnation });
        return true;
    }
    async prepareMcpReaderAssociation(input, actor) {
        this.assertUser(actor);
        const receipt = await this.readers().prepare(this.localReaderClient, input);
        this.assertUser(actor);
        const frame = Object.freeze({ kind: 'mcp_reader_birth_v1' });
        this.readerBirths.set(frame, { operationId: input.operationId, sourceBirthRef: receipt.sourceBirthRef });
        return frame;
    }
    async bindMcpReaderWork(binding, reference, frame, actor) {
        this.assertUser(actor);
        const birth = this.readerBirths.get(frame);
        if (!birth || birth.operationId !== binding.operationId || binding.source !== 'mcp')
            throw Error('attention_reader_forbidden');
        const { source: _source, actualExecutionThreadId: _executionThread, ...fields } = binding;
        return this.readers().bind(this.localReaderClient, { sourceBirthRef: birth.sourceBirthRef, binding: fields, reference });
    }
    async forgetMcpReaderAssociation(frame, actor) {
        this.assertUser(actor);
        const birth = this.readerBirths.get(frame);
        if (!birth)
            throw Error('attention_reader_forbidden');
        this.readers().forget(this.localReaderClient, birth);
    }
    beginMcpAttentionRead(watchId, actor) { this.assertUser(actor); return this.readers().begin(this.localReaderClient, { watchId }); }
    finalizeMcpAttentionRead(input, actor) { this.assertUser(actor); return this.readers().finalize(this.localReaderClient, input); }
    abortMcpAttentionRead(roundId, actor) { this.assertUser(actor); return this.readers().abort(this.localReaderClient, { roundId }); }
    constructor(options) {
        this.options = options;
        const port = options.projectSource;
        if (port)
            this.projectSource = Object.freeze({ assertOwner: port.assertOwner.bind(port), read: port.read.bind(port), assertRead: port.assertRead.bind(port), assertScoped: port.assertScoped.bind(port), ensureRound: port.ensureRound.bind(port), ...(port.admitHint ? { admitHint: port.admitHint.bind(port) } : {}) });
        this.projectReadInvalidated = options.projectReadInvalidated;
    }
    projectMembers(projectId) { return this.options.store.listWatches().filter(watch => watch.source === 'kswarm' && watch.workId === projectId && watch.status === 'active').sort((a, b) => a.watchId.localeCompare(b.watchId)); }
    projectMemberIdentity(projectId) { return JSON.stringify(this.projectMembers(projectId)); }
    assertProjectOwner(owner) {
        if (this.disposed || !this.projectSource)
            throw Error('activity_project_source_unsupported');
        assertBeforeEffects(() => this.projectSource.assertOwner(owner));
        return this.projectSource;
    }
    /** The Sources instance, demand and original HTTP owner are all independent
     * admission fences. No renderer/caller DTO can mint either Store frame. */
    readProjectSource(owner, projectId, after, signal, demandId, assertDemandCurrent) {
        return this.own(async () => {
            const port = this.assertProjectOwner(owner), members = this.projectMembers(projectId), identity = this.projectMemberIdentity(projectId);
            if (!members.length)
                throw Error('activity_project_source_unavailable');
            const first = members[0], audience = captureScopedProjectActivityAudience({ projectId, after, sourceDataEpoch: first.sourceDataEpoch, profileId: first.origin.profileId, workspaceId: first.origin.workspaceId });
            const local = () => {
                this.assertProjectOwner(owner);
                assertBeforeEffects(assertDemandCurrent);
                if (signal.aborted || identity !== this.projectMemberIdentity(projectId))
                    throw Error('activity_project_source_superseded');
                for (const watch of members) {
                    if (watch.origin.profileId !== this.options.profileId || watch.sourceDataEpoch !== audience.sourceDataEpoch || watch.origin.profileId !== audience.profileId || watch.origin.workspaceId !== audience.workspaceId || this.thread(watch.origin.threadId).workspaceId !== watch.origin.workspaceId)
                        throw Error('activity_project_source_forbidden');
                }
            };
            const authorize = async () => { for (const watch of members) {
                local();
                const allowed = await this.visible(watch);
                local();
                if (!allowed)
                    throw Error('activity_source_forbidden');
            } };
            local();
            await authorize();
            local();
            const http = await port.read(audience, signal, local);
            local();
            assertBeforeEffects(() => port.assertRead(audience, http));
            local();
            const current = () => { local(); assertBeforeEffects(() => port.assertRead(audience, http)); local(); };
            const frame = Object.freeze({ kind: 'project_source_page_v1', page: http.page });
            this.projectPages.set(frame, { owner, projectId, after, demandId, members, http, audience, current, authorize });
            return frame;
        });
    }
    invalidateProjectSource(owner, projectId) {
        this.assertProjectOwner(owner);
        // Clear every VM-local grant before a SQL failure can interrupt revocation.
        this.clearProjectAccepted(projectId);
        assertBeforeEffects(() => this.projectReadInvalidated?.(projectId));
        for (const watch of this.projectMembers(projectId))
            this.options.store.invalidateProjectDelivery(watch.watchId);
    }
    clearProjectAccepted(projectId) {
        for (const [watchId, accepted] of this.projectAccepted)
            if (accepted.projectId === projectId)
                this.projectAccepted.delete(watchId);
    }
    failProjectSource(owner, projectId) {
        this.assertProjectOwner(owner);
        this.clearProjectAccepted(projectId);
        assertBeforeEffects(() => this.projectReadInvalidated?.(projectId));
        const members = this.projectMembers(projectId);
        for (const watch of members)
            this.options.store.setFreshness(watch.watchId, 'unavailable', 'activity_source_unavailable');
        const signature = JSON.stringify(['unavailable', members]);
        if (this.projectPublished.get(projectId) !== signature) {
            this.projectPublished.set(projectId, signature);
            this.projectPublishPending.set(projectId, members.map(watch => ({ threadId: watch.origin.threadId, watchId: watch.watchId })));
        }
    }
    resolveProjectOrdinarySource(frame) {
        const record = this.projectOrdinaryFrames.get(frame);
        if (!record)
            throw Error('activity_project_source_forbidden');
        record.assertCurrent();
        return record;
    }
    resolveProjectDeliverySource(frame) {
        const record = this.projectStrongFrames.get(frame);
        if (!record)
            throw Error('activity_project_source_forbidden');
        record.assertCurrent();
        return record;
    }
    acceptProjectSourcePage(owner, frame) {
        return this.own(async () => {
            const port = this.assertProjectOwner(owner), source = this.projectPages.get(frame);
            if (!source || source.owner !== owner)
                throw Error('activity_project_source_forbidden');
            source.current();
            await source.authorize();
            source.current();
            for (const watch of source.members) {
                const ordinary = Object.freeze({}), record = { watchId: watch.watchId, page: source.http.page, after: source.after, assertCurrent: source.current };
                this.projectOrdinaryFrames.set(ordinary, record);
                try {
                    this.options.store.applyProjectSourcePage(ordinary);
                }
                finally {
                    this.projectOrdinaryFrames.delete(ordinary);
                }
            }
            source.current();
            await source.authorize();
            source.current();
            const strong = source.http.scoped;
            let qualified = false;
            if (strong && frame.page.nextCursor === frame.page.headSeq) {
                assertBeforeEffects(() => port.assertScoped(source.audience, strong));
                qualified = true;
                source.current();
            }
            const accepted = [];
            if (strong && qualified) {
                const body = { ok: true, protocol: strong.protocol, projectId: strong.projectId, scope: strong.scope, bindingDigest: strong.bindingDigest, page: strong.page };
                const current = () => { source.current(); assertBeforeEffects(() => port.assertScoped(source.audience, strong)); source.current(); };
                try {
                    for (const watch of source.members) {
                        const delivery = Object.freeze({});
                        this.projectStrongFrames.set(delivery, { watchId: watch.watchId, body, after: source.after, demandId: source.demandId, assertCurrent: current });
                        accepted.push([watch.watchId, delivery]);
                        this.options.store.acceptProjectDelivery(delivery);
                    }
                    current();
                    for (const [watchId, delivery] of accepted)
                        this.projectAccepted.set(watchId, { projectId: source.projectId, frame: delivery });
                }
                catch (error) {
                    for (const [watchId, delivery] of accepted) {
                        this.projectAccepted.delete(watchId);
                        this.projectStrongFrames.delete(delivery);
                    }
                    throw error;
                }
            }
            if (frame.page.nextCursor === frame.page.headSeq) {
                const signature = JSON.stringify([source.members.map(watch => [watch, this.options.store.getOrdinaryAttentionFact(watch.watchId).factId]), qualified ? strong.page.delivery : { status: 'unknown' }]);
                if (this.projectPublished.get(source.projectId) !== signature) {
                    this.projectPublished.set(source.projectId, signature);
                    this.projectPublishPending.set(source.projectId, source.members.map(watch => ({ threadId: watch.origin.threadId, watchId: watch.watchId })));
                }
            }
            source.current();
        });
    }
    /** Called only after Sources releases its shared pump. A subscription or
     * notification may reenter getWork without waiting on its own producer. */
    flushProjectSource(owner, projectId) {
        this.assertProjectOwner(owner);
        const changes = this.projectPublishPending.get(projectId);
        this.projectPublishPending.delete(projectId);
        if (!changes)
            return Promise.resolve();
        return this.own(async () => { for (const change of changes)
            await this.publish(change); await this.notifyPending(); });
    }
    assertProjectWorkReadCurrent(raw, actor) {
        this.assertUser(actor);
        if (!this.projectSource || !this.attentionWork)
            throw Error('activity_project_return_unverified');
        this.attentionWork.assertProjectReadCurrent(raw, actor);
    }
    captureProjectWorkSnapshot(raw, actor) {
        this.assertProjectWorkReadCurrent(raw, actor);
        const record = this.projectForwardResults.get(raw);
        if (!record)
            return null;
        const stamp = this.options.store.captureProjectForwardStamp(record.frame, record.result);
        this.options.store.assertProjectForwardSnapshot(stamp, raw);
        this.assertProjectWorkReadCurrent(raw, actor);
        return stamp;
    }
    async finalizeProjectWork(watchId, actor, dismiss) {
        const context = await this.authorizeRead(watchId, actor), captured = this.options.store.captureAttentionRead(watchId);
        const frame = this.projectAccepted.get(watchId)?.frame;
        if (!frame)
            throw Error('project_delivery_source_unverified');
        for (const member of captured.members) {
            if (member.deleted || member.watch.status !== 'active')
                continue;
            const allowed = await this.visible(member.watch);
            this.finishReadContext(context.watch, actor);
            if (!allowed)
                throw Error('activity_source_forbidden');
        }
        this.finishReadContext(context.watch, actor);
        this.resolveProjectDeliverySource(frame);
        const result = this.options.store.finalizeProjectDelivery(frame, { expectedMembershipDigest: captured.membershipDigest, expectedProjectionVersion: captured.projectionVersion, expectedPresentationIncarnation: captured.presentationIncarnation, ...(dismiss ? { dismiss } : {}) });
        if (dismiss && result.dismissConflict)
            throw Error('attention_projection_conflict');
        const view = { ...result.view, attentionState: { presentationIncarnation: result.presentationIncarnation, dismissed: result.dismissed } };
        this.projectForwardResults.set(view, { frame, result });
        return { view, assertCurrent: (currentActor) => { this.finishReadContext(context.watch, currentActor); if (this.projectAccepted.get(watchId)?.frame !== frame)
                throw Error('project_delivery_source_superseded'); this.options.store.assertProjectDeliveryRead(frame, result); this.finishReadContext(context.watch, currentActor); } };
    }
    async ensureProjectWork(watchId, actor) {
        if (!this.projectSource || this.options.store.getWatch(watchId)?.source !== 'kswarm')
            return false;
        const before = await this.authorizeRead(watchId, actor);
        await this.projectSource.ensureRound(before.watch.workId);
        const after = await this.authorizeRead(watchId, actor);
        if (JSON.stringify(before.watch) !== JSON.stringify(after.watch))
            throw Error('activity_source_superseded');
        return true;
    }
    taskSourceWatch(frame) {
        if (this.disposed)
            throw Error('activity_service_disposed');
        const source = this.taskSources.get(frame), watch = source && this.options.store.getWatch(source.watchId);
        if (!source || source.signal.aborted || !watch || watch.status !== 'active' || watch.source !== 'task_host' || watch.origin.profileId !== this.options.profileId || taskSourceIdentity(watch) !== source.identity || this.options.assertTaskSourceOwner?.(watch, source.owner) !== true)
            throw Error('activity_task_source_forbidden');
        if (this.thread(watch.origin.threadId).workspaceId !== watch.origin.workspaceId)
            throw Error('activity_thread_forbidden');
        return watch;
    }
    bindTaskSource(watchId, owner, signal) {
        return this.own(async () => {
            if (this.disposed)
                throw Error('activity_service_disposed');
            if (!this.options.assertTaskSourceOwner)
                return undefined;
            const watch = this.options.store.getWatch(watchId);
            if (!watch || watch.status !== 'active' || watch.source !== 'task_host' || watch.origin.profileId !== this.options.profileId || signal.aborted || !this.options.assertTaskSourceOwner(watch, owner))
                throw Error('activity_task_source_forbidden');
            const frame = Object.freeze({ kind: 'task_source_delivery_v1' });
            this.taskSources.set(frame, { watchId, identity: taskSourceIdentity(watch), owner, signal });
            try {
                if (!await this.visible(watch))
                    throw Error('activity_source_forbidden');
                this.taskSourceWatch(frame);
                return frame;
            }
            catch (error) {
                this.taskSources.delete(frame);
                throw error;
            }
        });
    }
    taskSourceWrite(frame, write, after) {
        return this.own(async () => {
            const watch = this.taskSourceWatch(frame);
            if (!await this.visible(watch))
                throw Error('activity_source_forbidden');
            const current = this.taskSourceWatch(frame);
            // Enrollment may have happened while the original authorization awaited.
            // Fetch the exact current Store capability after that final await.
            const enrolled = this.options.store.getNativeAttentionEnrollment(current.watchId);
            const delivery = enrolled ? this.options.store.enrollNativeAttentionSource(current.watchId, enrolled.reference).delivery : undefined;
            let value;
            try {
                value = write(current, delivery);
            }
            finally {
                if (delivery)
                    this.options.store.revokeNativeAttentionDelivery(delivery);
            }
            if (after)
                await after(current, value);
            else
                await this.publish({ threadId: current.origin.threadId, watchId: current.watchId });
            return value;
        });
    }
    acceptTaskSourceEvent(frame, event) {
        return this.taskSourceWrite(frame, (watch, delivery) => this.options.store.ingest(watch.watchId, event, delivery), async (watch, result) => {
            if (!result.duplicate) {
                if (event && typeof event === 'object' && ['progress', 'heartbeat'].includes(String(event.kind)))
                    this.publishProgress(watch.origin.threadId);
                else
                    await this.publish({ threadId: watch.origin.threadId, watchId: watch.watchId });
            }
            await this.notifyPending();
        });
    }
    async confirmTaskSourceFreshness(frame) {
        await this.taskSourceWrite(frame, (watch, delivery) => { const previous = this.options.store.getProjection(watch.watchId)?.freshness; this.options.store.setFreshness(watch.watchId, 'fresh', undefined, delivery); return previous; }, async (watch, previous) => { if (previous !== 'fresh')
            await this.publish({ threadId: watch.origin.threadId, watchId: watch.watchId }); });
    }
    taskSourceUnavailable(frame, freshness, errorCode) {
        return this.taskSourceWrite(frame, (watch, delivery) => this.options.store.setFreshness(watch.watchId, freshness, errorCode, delivery));
    }
    assertUser(actor) {
        if (this.disposed)
            throw new Error('activity_service_disposed');
        if (actor?.requestSource !== 'user' || actor.actorId !== this.options.actorId)
            throw new Error('activity_actor_forbidden');
    }
    thread(threadId) {
        const thread = this.options.getThread(threadId);
        if (!thread || thread.profileId !== this.options.profileId)
            throw new Error('activity_thread_forbidden');
        if (thread.deleteState !== 'none')
            throw new Error('activity_thread_deleted');
        return thread;
    }
    async visible(watch) {
        const thread = this.thread(watch.origin.threadId);
        if (thread.workspaceId !== watch.origin.workspaceId)
            throw new Error('activity_thread_forbidden');
        const allowed = await this.options.canObserveWork(watch);
        // Recheck the local admission fence after suspended authorization IO.
        if (this.thread(watch.origin.threadId).workspaceId !== watch.origin.workspaceId)
            throw new Error('activity_thread_forbidden');
        return allowed;
    }
    async prepareAssociation(input, actor) {
        this.assertUser(actor);
        const thread = this.thread(input.threadId);
        const origin = { profileId: thread.profileId, threadId: thread.threadId, workspaceId: thread.workspaceId, actorId: actor.actorId };
        this.options.store.prepareAssociation({ operationId: input.operationId, creationIdempotencyKey: input.creationIdempotencyKey, origin });
    }
    /** Main-only source receipt binding; never registered as a model/renderer mutation. */
    async bindWork(binding, mcpReference) {
        if (this.disposed)
            throw new Error('activity_service_disposed');
        const association = this.options.store.getAssociation(binding.operationId);
        if (!association || association.origin.profileId !== this.options.profileId)
            throw new Error('activity_association_missing');
        const thread = this.thread(association.origin.threadId);
        if (thread.workspaceId !== association.origin.workspaceId)
            throw new Error('activity_thread_forbidden');
        const watch = this.options.store.bindWork(binding, mcpReference);
        await this.publish({ threadId: watch.origin.threadId, watchId: watch.watchId });
        return watch;
    }
    forgetUnboundAssociation(operationId) { if (this.disposed)
        throw new Error('activity_service_disposed'); this.options.store.forgetUnboundAssociation(operationId); }
    async canReadSource(watchId) {
        if (this.disposed)
            return false;
        const watch = this.options.store.getWatch(watchId);
        if (!watch || watch.status !== 'active' || watch.origin.profileId !== this.options.profileId)
            return false;
        return this.visible(watch);
    }
    /** Same-frame native identity fence. Remote authorization remains separate. */
    assertCurrentUserRead(watchId, actor) {
        this.assertUser(actor);
        const watch = this.options.store.getWatch(watchId);
        if (!watch || watch.status !== 'active' || watch.origin.profileId !== this.options.profileId)
            throw Error('activity_watch_forbidden');
        if (this.thread(watch.origin.threadId).workspaceId !== watch.origin.workspaceId)
            throw Error('activity_thread_forbidden');
    }
    /** Source adapter entry only. Event payloads cannot choose a conversation. */
    async acceptEvent(watchId, raw, currentSource) {
        if (this.disposed)
            throw new Error('activity_service_disposed');
        const watch = this.options.store.getWatch(watchId);
        if (!watch || watch.origin.profileId !== this.options.profileId)
            throw new Error('activity_watch_forbidden');
        if (!await this.visible(watch))
            throw new Error('activity_source_forbidden');
        if (currentSource && !currentSource())
            throw new Error('activity_source_superseded');
        const result = this.options.store.ingest(watchId, raw);
        if (!result.duplicate) {
            if (raw && typeof raw === 'object' && ['progress', 'heartbeat'].includes(String(raw.kind)))
                this.publishProgress(watch.origin.threadId);
            else
                await this.publish({ threadId: watch.origin.threadId, watchId });
        }
        await this.notifyPending();
        return result;
    }
    async reconcileSnapshot(watchId, epoch, sequence, state, historyGap = true, currentSource) {
        const watch = this.options.store.getWatch(watchId);
        if (!watch || watch.origin.profileId !== this.options.profileId || !await this.visible(watch))
            throw new Error('activity_source_forbidden');
        if (currentSource && !currentSource())
            throw new Error('activity_source_superseded');
        this.options.store.reconcileSnapshot(watchId, epoch, sequence, state, historyGap);
        await this.publish({ threadId: watch.origin.threadId, watchId });
    }
    async acceptRetainedPage(watchId, page, currentSource) {
        if (this.disposed)
            throw new Error('activity_service_disposed');
        const watch = this.options.store.getWatch(watchId);
        if (!watch || watch.origin.profileId !== this.options.profileId || !await this.visible(watch))
            throw new Error('activity_source_forbidden');
        if (currentSource && !currentSource())
            throw new Error('activity_source_superseded');
        this.options.store.ingestRetainedPage(watchId, page);
        if (!page.gapRanges.length && page.events.every(event => event && typeof event === 'object' && ['progress', 'heartbeat'].includes(String(event.kind))))
            this.publishProgress(watch.origin.threadId);
        else
            await this.publish({ threadId: watch.origin.threadId, watchId });
        await this.notifyPending();
    }
    async confirmFreshness(watchId) {
        const watch = this.options.store.getWatch(watchId);
        if (!watch || watch.origin.profileId !== this.options.profileId || !await this.visible(watch))
            throw new Error('activity_source_forbidden');
        const previous = this.options.store.getProjection(watchId)?.freshness;
        this.options.store.setFreshness(watchId, 'fresh');
        if (previous !== 'fresh')
            await this.publish({ threadId: watch.origin.threadId, watchId });
    }
    async sourceUnavailable(watchId, freshness, errorCode) {
        if (this.disposed)
            return;
        const watch = this.options.store.getWatch(watchId);
        if (!watch || watch.origin.profileId !== this.options.profileId || watch.status !== 'active')
            return;
        this.thread(watch.origin.threadId);
        if (this.projectSource && watch.source === 'kswarm') {
            // A recovery of the same semantic head must publish after this negative
            // freshness transition. Revoke VM admission before SQL can fail.
            this.clearProjectAccepted(watch.workId);
            assertBeforeEffects(() => this.projectReadInvalidated?.(watch.workId));
            this.projectPublished.delete(watch.workId);
        }
        this.options.store.setFreshness(watchId, freshness, errorCode);
        await this.publish({ threadId: watch.origin.threadId, watchId });
    }
    async listActivities(threadId, actor, page) {
        this.assertUser(actor);
        this.thread(threadId);
        const rows = [];
        const limit = page?.limit ?? 100;
        let afterLocalSeq = page?.afterLocalSeq ?? 0;
        const permission = new Map();
        const unavailable = new Set();
        for (;;) {
            const batch = this.options.store.listActivities(this.options.profileId, threadId, { afterLocalSeq, limit });
            for (const row of batch) {
                if (!permission.has(row.watchId)) {
                    const watch = this.options.store.getWatch(row.watchId);
                    permission.set(row.watchId, Boolean(watch && await this.visible(watch)));
                }
                if (permission.get(row.watchId))
                    rows.push(row);
                else if (!unavailable.has(row.watchId)) {
                    // A scope-local warning preserves the user's own watch without
                    // exposing source text, outcome, evidence or unread counts.
                    unavailable.add(row.watchId);
                    rows.push(unavailableActivity(row));
                }
                if (rows.length >= limit)
                    break;
            }
            if (rows.length >= limit || batch.length < limit)
                break;
            afterLocalSeq = batch.at(-1).localSeq;
        }
        this.thread(threadId);
        return rows;
    }
    subscribe(threadId, actor, handler) {
        this.assertUser(actor);
        this.thread(threadId);
        const subscription = { threadId, actor: { ...actor }, handler };
        this.subscribers.add(subscription);
        return () => this.subscribers.delete(subscription);
    }
    subscribeOverview(actor, handler) {
        this.assertUser(actor);
        const subscription = { threadId: null, actor: { ...actor }, handler };
        this.subscribers.add(subscription);
        return () => this.subscribers.delete(subscription);
    }
    async readContext(watchId, actor) {
        this.assertUser(actor);
        const watch = this.options.store.getWatch(watchId);
        if (!watch || watch.origin.profileId !== this.options.profileId)
            throw new Error('activity_watch_forbidden');
        this.thread(watch.origin.threadId);
        const identity = (value) => JSON.stringify([value.operationId, value.source, value.logicalSourceId, value.sourceDataEpoch, value.workId, value.runId ?? '', value.actualExecutionThreadId ?? '', value.generation, value.status, [value.origin.profileId, value.origin.workspaceId, value.origin.threadId, value.origin.actorId]]);
        const expected = identity(watch), allowed = await this.visible(watch);
        this.assertUser(actor);
        const current = this.options.store.getWatch(watchId);
        if (!current || identity(current) !== expected)
            throw Error('activity_source_superseded');
        if (this.thread(current.origin.threadId).workspaceId !== current.origin.workspaceId)
            throw Error('activity_thread_forbidden');
        const projection = this.options.store.getProjection(watchId);
        if (!projection)
            throw Error('activity_source_unavailable');
        return { watch: current, projection, allowed };
    }
    finishReadContext(watch, actor) {
        this.assertUser(actor);
        const current = this.options.store.getWatch(watch.watchId);
        const identity = (value) => JSON.stringify([value.operationId, value.source, value.logicalSourceId, value.sourceDataEpoch, value.workId, value.runId ?? '', value.actualExecutionThreadId ?? '', value.generation, value.status, [value.origin.profileId, value.origin.workspaceId, value.origin.threadId, value.origin.actorId]]);
        if (!current || identity(current) !== identity(watch))
            throw Error('activity_source_superseded');
        if (this.thread(current.origin.threadId).workspaceId !== current.origin.workspaceId)
            throw Error('activity_thread_forbidden');
        const projection = this.options.store.getProjection(watch.watchId);
        if (!projection)
            throw Error('activity_source_unavailable');
        return { watch: current, projection };
    }
    /** Producer-internal primitive: no aggregation and no denied source body. */
    async authorizeRead(watchId, actor) {
        const context = await this.readContext(watchId, actor), result = this.finishReadContext(context.watch, actor);
        if (!context.allowed)
            throw Error('activity_source_forbidden');
        return result;
    }
    async basicGetWork(watchId, actor) {
        const context = await this.readContext(watchId, actor), { watch, projection } = this.finishReadContext(context.watch, actor);
        if (context.allowed) {
            const presentation = projectActivityAttention(watch, projection);
            if (watch.source === 'mcp')
                presentation.protocolUnavailable = true;
            return { watch, projection, presentation };
        }
        const unavailable = unavailableProjection(projection);
        return { watch, projection: unavailable, presentation: projectUnavailableActivityAttention(watch, projection.revision) };
    }
    workReader() {
        if (!this.options.attentionReader && !this.projectSource)
            throw Error('attention_inventory_unavailable');
        const reader = this.options.attentionReader ?? { hasBinding: () => false, assertCurrent() { throw Error('attention_inventory_unavailable'); }, async collect() { throw Error('attention_inventory_unavailable'); } };
        return this.attentionWork ??= new AttentionWorkReader({ reader, base: (id, actor) => this.basicGetWork(id, actor), assertNative: (watch, actor) => { this.finishReadContext(watch, actor); },
            ...(this.projectSource ? { project: (id, actor, dismiss) => this.finalizeProjectWork(id, actor, dismiss) } : {}),
            begin: (id, actor) => this.options.store.getNativeAttentionEnrollment(id) ? this.beginNativeAttentionRead(id, actor) : this.beginMcpAttentionRead(id, actor),
            finalize: (input, actor) => typeof input.roundId === 'string' && this.nativeRounds.has(input.roundId) ? this.finalizeNativeAttentionRead(input, actor) : this.finalizeMcpAttentionRead(input, actor),
            abort: (id, actor) => this.nativeRounds.has(id) ? this.abortNativeAttentionRead(id, actor) : this.abortMcpAttentionRead(id, actor), onError: this.options.onError });
    }
    async getWork(watchId, actor) {
        this.assertUser(actor);
        if (this.projectSource && this.options.store.getWatch(watchId)?.source === 'kswarm')
            return this.own(async () => { await this.ensureProjectWork(watchId, actor); return this.workReader().getWorkForCaller(watchId, actor); });
        return this.own(() => this.options.attentionReader ? this.workReader().getWork(watchId, actor) : this.basicGetWork(watchId, actor));
    }
    async dismissAttention(watchId, input, actor) {
        this.assertUser(actor);
        if (this.projectSource && this.options.store.getWatch(watchId)?.source === 'kswarm')
            return this.own(async () => { await this.ensureProjectWork(watchId, actor); return this.workReader().dismissForCaller(watchId, input, actor); });
        return this.own(() => this.workReader().dismiss(watchId, input, actor));
    }
    async markRead(threadId, throughLocalSeq, actor) {
        this.assertUser(actor);
        this.thread(threadId);
        if (throughLocalSeq !== 0) {
            const row = this.options.store.getActivity(this.options.profileId, threadId, throughLocalSeq);
            const watch = row && this.options.store.getWatch(row.watchId);
            if (!watch || !await this.visible(watch))
                throw new Error('activity_read_cursor_forbidden');
        }
        if (this.options.store.markRead(this.options.profileId, threadId, throughLocalSeq))
            void this.publish({ threadId });
    }
    async unreadThreads(actor) {
        this.assertUser(actor);
        const counts = new Map();
        for (const row of this.options.store.unreadByWatch(this.options.profileId)) {
            try {
                const watch = this.options.store.getWatch(row.watchId);
                if (watch && await this.visible(watch))
                    counts.set(row.threadId, (counts.get(row.threadId) ?? 0) + row.count);
            }
            catch { /* Revoked/deleted scopes have no visible unread metadata. */ }
        }
        return [...counts].map(([threadId, count]) => ({ threadId, count }));
    }
    /** Original owner-only routing invalidation after an acknowledged metadata
     * commit. No source event, unread count, model turn or second notification. */
    publishAttentionChange(watchId, actor) {
        void this.own(async () => {
            this.assertUser(actor);
            const watch = this.options.store.getWatch(watchId);
            if (!watch || watch.origin.profileId !== this.options.profileId)
                throw Error('activity_watch_forbidden');
            this.thread(watch.origin.threadId);
            await this.publish({ threadId: watch.origin.threadId, watchId });
        }).catch(error => { try {
            this.options.onError?.(error);
        }
        catch { /* Diagnostic failure cannot undo the committed user dismiss. */ } });
    }
    async publish(change) {
        const pending = this.pendingChanges.get(change.threadId);
        if (pending) {
            clearTimeout(pending);
            this.pendingChanges.delete(change.threadId);
        }
        // Notifications contain only routing IDs; content is read through fresh authorization.
        for (const subscription of [...this.subscribers])
            if (subscription.threadId === null || subscription.threadId === change.threadId) {
                try {
                    this.assertUser(subscription.actor);
                    this.thread(change.threadId);
                    subscription.handler(change);
                }
                catch (error) {
                    this.options.onError?.(error);
                }
            }
    }
    publishProgress(threadId) {
        if (this.disposed || this.pendingChanges.has(threadId))
            return;
        const timer = setTimeout(() => {
            this.pendingChanges.delete(threadId);
            if (!this.disposed)
                void this.publish({ threadId }).catch(error => this.options.onError?.(error));
        }, 1000);
        timer.unref?.();
        this.pendingChanges.set(threadId, timer);
    }
    async updateReporting(watchId, preference, expectedPolicyRevision, actor) {
        this.assertUser(actor);
        const watch = this.options.store.getWatch(watchId);
        if (!watch || watch.origin.profileId !== this.options.profileId)
            throw new Error('activity_watch_forbidden');
        this.thread(watch.origin.threadId);
        const updated = this.options.store.updateReporting(this.options.profileId, watchId, preference, expectedPolicyRevision);
        await this.publish({ threadId: updated.origin.threadId, watchId });
        return updated;
    }
    async stopWatch(watchId, expectedPolicyRevision, actor) {
        this.assertUser(actor);
        const watch = this.options.store.getWatch(watchId);
        if (!watch || watch.origin.profileId !== this.options.profileId)
            throw new Error('activity_watch_forbidden');
        this.thread(watch.origin.threadId);
        const updated = this.options.store.stopWatch(this.options.profileId, watchId, expectedPolicyRevision);
        await this.publish({ threadId: updated.origin.threadId, watchId });
        return updated;
    }
    /** Called from the existing shared thread deletion CAS/fanout, not from a new IPC. */
    handleThreadDeletion(threadId, operationId) {
        const thread = this.options.getThread(threadId);
        if (!thread || thread.profileId !== this.options.profileId || thread.deleteState === 'none')
            throw new Error('activity_deletion_not_admitted');
        this.options.store.deleteThread(this.options.profileId, threadId, operationId);
    }
    reportDue() {
        if (this.disposed)
            return Promise.resolve();
        if (this.reporting)
            return this.reporting;
        return this.own(() => {
            const pending = this.generateReports().finally(() => { if (this.reporting === pending)
                this.reporting = undefined; });
            this.reporting = pending;
            return pending;
        });
    }
    async generateReports() {
        const authorized = new Set();
        for (const watch of this.options.store.dueWatches()) {
            try {
                if (await this.visible(watch))
                    authorized.add(watch.watchId);
            }
            catch (error) {
                this.options.onError?.(error);
            }
        }
        if (this.disposed)
            return;
        for (const watchId of [...authorized]) {
            try {
                this.thread(this.options.store.getWatch(watchId).origin.threadId);
            }
            catch {
                authorized.delete(watchId);
            }
        }
        for (const watchId of this.options.store.reportDue(authorized)) {
            const watch = this.options.store.getWatch(watchId);
            await this.publish({ threadId: watch.origin.threadId, watchId });
        }
    }
    enqueueAssistantDigest(raw, context) {
        if (context?.requestSource !== 'scheduler')
            return Promise.reject(Error('assistant_digest_source_denied'));
        if (this.disposed)
            return Promise.reject(Error('activity_service_disposed'));
        const envelope = assistantDigestEnvelopeSchema.parse(raw), owner = this.options.assistantDigest;
        const suppressed = (suppressionReason) => ({ deliveryId: envelope.deliveryId, status: 'suppressed', suppressionReason });
        let result;
        const deliver = async () => {
            if (!owner)
                return suppressed('platform_unavailable');
            let initial;
            try {
                initial = owner.readFacts(envelope);
            }
            catch { }
            // No receipt for a fabricated/nonexistent main intent, even with a producer token.
            if (!initial || JSON.stringify(initial.envelope) !== JSON.stringify(envelope))
                return suppressed('stale_policy');
            const claim = this.options.store.claimAssistantDigest(envelope);
            if (!claim.claimed)
                return claim.receipt;
            let facts;
            try {
                facts = owner.readFacts(envelope);
            }
            catch { }
            if (this.disposed || !facts)
                return this.options.store.finishAssistantDigest(suppressed('stale_policy'));
            const reason = assistantNotificationSuppression({ facts, envelope, now: (owner.now ?? Date.now)(), platformAvailable: owner.platformAvailable() });
            if (reason)
                return this.options.store.finishAssistantDigest(suppressed(reason));
            // No await between this current-policy gate and the fixed OS adapter call.
            try {
                const status = await owner.notify();
                if (status === 'suppressed')
                    return this.options.store.finishAssistantDigest(suppressed('platform_unavailable'));
                return this.options.store.finishAssistantDigest({ deliveryId: envelope.deliveryId, status });
            }
            catch {
                return this.options.store.getAssistantDigestReceipt(envelope.deliveryId);
            }
        };
        return this.own(async () => { result = await deliver(); }).then(() => result);
    }
    notifyPending() {
        if (this.disposed || !this.options.notify)
            return Promise.resolve();
        if (this.notifying)
            return this.notifying;
        return this.own(() => {
            const pending = this.deliverNotifications().finally(() => { if (this.notifying === pending)
                this.notifying = undefined; });
            this.notifying = pending;
            return pending;
        });
    }
    async deliverNotifications() {
        while (!this.disposed) {
            const rows = this.options.store.pendingNotifications();
            if (!rows.length)
                return;
            for (const activity of rows) {
                let status = 'suppressed';
                const watch = this.options.store.getWatch(activity.watchId);
                let visible = false;
                try {
                    visible = Boolean(watch && watch.status === 'active' && watch.preference !== 'quiet' && await this.visible(watch));
                }
                catch (error) {
                    this.options.onError?.(error);
                }
                if (this.disposed)
                    return;
                // Commit the attempt before calling the OS. A crash leaves 'unknown';
                // recovery keeps the unread card and does not blindly ring again.
                if (!this.options.store.claimNotification(activity.activityId))
                    continue;
                const current = this.options.store.getWatch(activity.watchId);
                if (visible && current?.status === 'active' && current.preference !== 'quiet' && current.generation === watch?.generation) {
                    try {
                        status = await this.options.notify(activity, current);
                    }
                    catch (error) {
                        status = 'failed';
                        this.options.onError?.(error);
                    }
                }
                if (this.disposed)
                    return;
                this.options.store.finishNotification(activity.activityId, status);
            }
        }
    }
    start() {
        if (this.timer || this.disposed)
            return;
        this.timer = setInterval(() => {
            if (++this.retentionTicks >= 1800) {
                this.retentionTicks = 0;
                try {
                    this.options.store.pruneRetention();
                }
                catch (error) {
                    this.options.onError?.(error);
                }
            }
            void this.reportDue().catch(error => this.options.onError?.(error));
            void this.notifyPending().catch(error => this.options.onError?.(error));
        }, 1000);
        this.timer.unref?.();
    }
    /** Seals scheduling synchronously and waits actual owned work; never fabricates a drain ACK. */
    close() {
        if (this.closing)
            return this.closing;
        let completed, failed;
        this.closing = new Promise((resolve, reject) => { completed = resolve; failed = reject; });
        const sealFailures = [];
        try {
            this.dispose();
        }
        catch (error) {
            sealFailures.push(error);
        }
        const active = [...this.drainWork];
        void Promise.allSettled(active).then(outcomes => {
            const failures = [...sealFailures,
                ...outcomes.flatMap(result => result.status === 'rejected' ? [result.reason] : [])];
            if (failures.length)
                failed(new AggregateError([...new Set(failures)], 'activity_service_drain_failed'));
            else
                completed();
        }, failed);
        return this.closing;
    }
    dispose() {
        this.disposed = true;
        this.localReaderClient.active = false;
        this.localReaders?.seal();
        this.nativeRounds.clear();
        if (this.timer)
            clearInterval(this.timer);
        this.timer = undefined;
        this.subscribers.clear();
        for (const timer of this.pendingChanges.values())
            clearTimeout(timer);
        this.pendingChanges.clear();
    }
}
