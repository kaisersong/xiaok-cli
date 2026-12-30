import { releasePhysicallyKnownCustody } from '../verification/settled-custody.js';
import { createHash } from 'node:crypto';
import { types } from 'node:util';
import { FileTaskSnapshotStore } from './snapshot-store.js';
import { createRoomTurnCustody } from '../verification/original-sdk-custody.js';
import { createContinuityCallbackCustody } from './continuity-callback-custody.js';
const apply = Reflect.apply;
const hash = (input) => createHash('sha256').update(JSON.stringify(input)).digest('hex');
/** Private per-Host journal bridge. This source conveys no Native/role authority. */
export class ContinuityInputSource {
    options;
    store;
    materials;
    current;
    reserve;
    valid;
    occupied;
    invoke;
    #origins = new WeakMap();
    #restoring = new Map();
    #stocks = [];
    #callbacks = createContinuityCallbackCustody();
    #inspect;
    #read;
    #prepare;
    #admit;
    constructor(options, store, materials, current, reserve, valid, occupied, invoke) {
        this.options = options;
        this.store = store;
        this.materials = materials;
        this.current = current;
        this.reserve = reserve;
        this.valid = valid;
        this.occupied = occupied;
        this.invoke = invoke;
        this.#inspect = FileTaskSnapshotStore.prototype.inspectPersistedTask;
        for (const [key, slot] of [['readPendingInputIdentity', 'read'], ['authorizeInputPreparation', 'prepare'], ['authorizeInputAdmission', 'admit']]) {
            const d = Object.getOwnPropertyDescriptor(options, key);
            if (d && !Object.hasOwn(d, 'value'))
                throw Error('input_owner_callback_invalid');
            if (d?.value !== undefined && (typeof d.value !== 'function' || types.isProxy(d.value)))
                throw Error('input_owner_callback_invalid');
            if (d?.value) {
                this.#callbacks.capture(d.value);
                if (slot === 'read')
                    this.#read = d.value;
                else if (slot === 'prepare')
                    this.#prepare = d.value;
                else
                    this.#admit = d.value;
            }
        }
    }
    call(fn, args) { this.current(); this.#callbacks.capture(fn); const stock = createRoomTurnCustody(); this.#stocks.push(stock); try {
        let value, first;
        try {
            stock.syncVoid(() => { value = this.invoke(fn, args); }, undefined, []);
            stock.inventory(value);
            stock.assertPhysicalKnown();
        }
        catch (raw) {
            first = { raw };
        }
        try {
            this.#callbacks.capture(fn);
        }
        catch (raw) {
            if (first)
                throw new AggregateError([first.raw, raw], "input_callback_unknown", { cause: first.raw });
            throw raw;
        }
        if (first)
            throw first.raw;
        return value;
    }
    finally {
        releasePhysicallyKnownCustody(this.#stocks, stock);
    } }
    async inspect(id) { this.current(); this.#callbacks.capture(this.#inspect); const stock = createRoomTurnCustody(); this.#stocks.push(stock); try {
        let value = null, first;
        try {
            value = await stock.sdk(this.#inspect, this.store, [id]);
        }
        catch (raw) {
            first = { raw };
        }
        try {
            this.#callbacks.capture(this.#inspect);
        }
        catch (raw) {
            if (first)
                throw new AggregateError([first.raw, raw], "input_inspection_unconfirmed", { cause: first.raw });
            throw raw;
        }
        if (first)
            throw first.raw;
        return value;
    }
    finally {
        releasePhysicallyKnownCustody(this.#stocks, stock);
    } }
    read(id) {
        if (typeof id !== 'string' || !id || id.length > 256 || !this.#read)
            throw Error('input_identity_unavailable');
        const raw = this.call(this.#read, [id]);
        if (!raw || typeof raw !== 'object' || types.isProxy(raw) || Reflect.ownKeys(raw).sort().join(',') !== 'revision,sessionId,taskId')
            throw Error('input_identity_unavailable');
        const result = {};
        for (const key of ['taskId', 'sessionId', 'revision']) {
            const d = Object.getOwnPropertyDescriptor(raw, key);
            if (!d || !Object.hasOwn(d, 'value') || typeof d.value !== 'string' || !d.value || d.value.length > 256 || /[\u0000-\u001f]/u.test(d.value))
                throw Error('input_identity_unavailable');
            result[key] = d.value;
        }
        if (!/^[A-Za-z0-9_-]+$/.test(result.taskId))
            throw Error('input_identity_unavailable');
        return Object.freeze(result);
    }
    assertDependencies(store, materials) { this.current(); if (this.store !== store || this.materials !== materials)
        throw Error('input_owner_dependency_mismatch'); }
    async bind(id, reservation) { this.current(); if (!this.valid(reservation) || this.#origins.has(reservation))
        throw Error('input_identity_conflict'); const first = this.read(id); if (first.taskId !== reservation.taskId || first.sessionId !== reservation.sessionId)
        throw Error('input_identity_conflict'); if (await this.inspect(first.taskId))
        throw Error('input_identity_conflict'); this.current(); const last = this.read(id); if (hash(first) !== hash(last) || !this.valid(reservation) || this.occupied(first.taskId))
        throw Error('input_identity_conflict'); this.#origins.set(reservation, { inputId: id, identity: first }); }
    restore(id) { const previous = this.#restoring.get(id); if (previous)
        return previous; const pending = (async () => { const first = this.read(id); if (await this.inspect(first.taskId))
        throw Error('input_identity_conflict'); this.current(); const last = this.read(id); if (hash(first) !== hash(last) || this.occupied(first.taskId))
        throw Error('input_identity_conflict'); const reservation = this.reserve(first.taskId, first.sessionId); this.#origins.set(reservation, { inputId: id, identity: first }); return reservation; })(); this.#restoring.set(id, pending); void pending.catch(() => { if (this.#restoring.get(id) === pending)
        this.#restoring.delete(id); }); return pending; }
    begin(reservation, input) { const origin = reservation && this.#origins.get(reservation); if (!origin)
        return; if (origin.attempt)
        throw Error('input_identity_conflict'); origin.digest = hash(input); origin.attempt = { failed: false, settled: false, writeEntered: false, consumed: false }; this.assertPreparation(reservation, input); }
    assertPreparation(reservation, input) { const origin = reservation && this.#origins.get(reservation); if (!origin)
        return; this.current(); if (!this.#prepare || origin.digest !== hash(input) || hash(origin.identity) !== hash(this.read(origin.inputId)))
        throw Error('input_authority_changed'); const result = this.call(this.#prepare, [origin.inputId, origin.identity, input]); if (result !== undefined)
        throw Error('input_preparation_unavailable'); }
    marker(reservation) { const origin = reservation && this.#origins.get(reservation); return origin ? { inputId: origin.inputId, inputRevision: origin.identity.revision } : undefined; }
    writeEntered(reservation) { const attempt = reservation && this.#origins.get(reservation)?.attempt; if (attempt)
        attempt.writeEntered = true; }
    finish(reservation, failed) { const origin = reservation && this.#origins.get(reservation); if (origin?.attempt) {
        origin.attempt.failed = failed;
        origin.attempt.settled = true;
        this.#restoring.delete(origin.inputId);
    } }
    admit(snapshot) { if (!this.#admit) {
        if (snapshot.inputPreparation)
            throw Error('input_admission_unavailable');
        return;
    } const result = this.call(this.#admit, [snapshot]); if (result !== undefined)
        throw Error('input_admission_unavailable'); }
    consumeFailed(id, r, revision, digest) { const origin = this.#origins.get(r), attempt = origin?.attempt; this.current(); if (!origin || !attempt || origin.inputId !== id || origin.identity.revision !== revision || origin.identity.taskId !== r.taskId || origin.identity.sessionId !== r.sessionId || origin.digest !== digest || !attempt.failed || !attempt.settled || attempt.writeEntered || attempt.consumed || this.valid(r) || this.occupied(r.taskId))
        throw Error('input_never_started_proof_unavailable'); this.assertKnown(); attempt.consumed = true; }
    async waitKnown() { const errors = []; for (const stock of this.#stocks)
        try {
            await stock.waitPhysicalKnown();
        }
        catch (raw) {
            errors.push(raw);
        } try {
        await this.#callbacks.waitPhysicalKnown();
    }
    catch (raw) {
        errors.push(raw);
    } if (errors.length)
        throw new AggregateError(errors, 'input_owner_sdk_unknown', { cause: errors[0] }); this.assertKnown(); }
    assertKnown() { this.#callbacks.assertPhysicalKnown(); for (const stock of this.#stocks)
        stock.assertPhysicalKnown(); }
}
