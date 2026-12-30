import { AsyncLocalStorage } from 'node:async_hooks';
import { isDeepStrictEqual } from 'node:util';
import { createHash, randomUUID } from 'node:crypto';
import { assertSynchronousSessionHook, computeSessionHistoryDigest } from '../../ai/runtime/session-store/store.js';
import { describeProductObservationPolicy } from './product-bootstrap.js';
import { measureRequestCapacity, checkRequestCapacity } from './capacity-admission.js';
import { computeSemanticRequestCostUpperBound } from './semantic-policy.js';
import { reserveSemanticCompaction, transitionSemanticReservation, commitSemanticCompaction } from './semantic-compaction-ledger.js';
import { readSemanticSnapshotCandidate } from './semantic-snapshot.js';
import { qualifySemanticPrice, assertSemanticPriceQualification, semanticPriceEvidenceRevision } from './semantic-price-qualification.js';
import { createSingleRequestHttpsFetch } from './single-request-https.js';
const attempts = new WeakMap();
const modelTransports = new WeakMap();
const readModelTransport = WeakMap.prototype.get, writeModelTransport = WeakMap.prototype.set, applyModelTransport = Reflect.apply;
export function readOriginalSemanticSummaryModelTransport(ref) {
    const row = applyModelTransport(readModelTransport, modelTransports, [ref]);
    if (!row)
        throw Error('SEMANTIC_SUMMARY_ORIGINAL_TRANSPORT_REQUIRED');
    return row;
}
const grants = new WeakMap();
function denied(reason = 'INVALID') { throw Error(`SEMANTIC_SUMMARY_${reason}`); }
function current(attempt) {
    const value = attempt && attempts.get(attempt);
    if (!value)
        denied();
    return value;
}
/** Host-only budget barrier. A serialized/restored policy cannot mint an attempt. */
export async function prepareSemanticSummaryAttempt(input) {
    input = { ...input, sourceSnapshot: structuredClone(input.sourceSnapshot) };
    input.lease.assertCurrent();
    input.signal?.throwIfAborted();
    assertSynchronousSessionHook(input.assertBoundaryCurrent);
    const description = describeProductObservationPolicy(input.policy), policy = description.semanticCompaction;
    if (!policy || policy.expiresAt <= Date.now() || policy.pricing.validUntil <= Date.now()
        || description.destination.url !== input.destination || input.sourceSnapshot.sessionId !== input.sessionId
        || !input.store.compareAndSave)
        denied();
    let binding = grants.get(input.policy);
    if (binding && binding.sessionId !== input.sessionId)
        denied('GRANT_SESSION');
    if (!binding) {
        binding = { sessionId: input.sessionId, grantId: `semantic_${randomUUID()}` };
        grants.set(input.policy, binding);
    }
    const measured = measureRequestCapacity(input.capacityProfile, { destination: input.destination, model: description.model, serializedBody: input.serializedBody });
    checkRequestCapacity(input.capacityProfile, { destination: input.destination, model: description.model, serializedBody: input.serializedBody });
    const body = JSON.parse(input.serializedBody);
    if (body.max_tokens !== policy.maxOutputTokens || (body.tools && (!Array.isArray(body.tools) || body.tools.length)) || body.tool_choice !== undefined)
        denied('REQUEST_SHAPE');
    const maximumCostUnits = computeSemanticRequestCostUpperBound(policy, measured.inputTokenUpperBound, measured.actualOutputReserve);
    const priceBinding = { operationId: input.operationId, serializedBody: input.serializedBody, model: description.model,
        priceRevision: policy.priceRevision, inputTokenUpperBound: measured.inputTokenUpperBound, outputTokenUpperBound: measured.actualOutputReserve,
        expiresAt: Math.min(policy.expiresAt, policy.pricing.validUntil) };
    let priceQualification;
    try {
        if (measured.qualification === 'official-deepseek-recipe')
            priceQualification = await qualifySemanticPrice(priceBinding, input.lease, input.signal);
    }
    catch (error) {
        input.signal?.throwIfAborted();
        throw Error('SEMANTIC_PRICE_UNAVAILABLE', { cause: error });
    }
    let snapshot = await input.store.load(input.sessionId);
    if (!snapshot || snapshot.storeRevision !== input.sourceSnapshot.storeRevision
        || computeSessionHistoryDigest(snapshot) !== computeSessionHistoryDigest(input.sourceSnapshot))
        denied('STALE_SOURCE');
    let ledger = snapshot.semanticCompaction ?? { version: 1, currency: policy.currency, generation: 0, policies: [], reservations: [], commits: [] };
    if (ledger.currency !== policy.currency || ledger.reservations.some(r => r.operationId === input.operationId))
        denied('DUPLICATE_OR_CURRENCY');
    ledger = structuredClone(ledger);
    if (!ledger.policies.some(p => p.grantId === binding.grantId))
        ledger.policies.push({ grantId: binding.grantId, maxCalls: policy.maxCalls, maxCostUnits: policy.maxCostUnits, expiresAt: policy.expiresAt });
    ledger = reserveSemanticCompaction(ledger, { operationId: input.operationId, grantId: binding.grantId,
        bodyDigest: createHash('sha256').update(input.serializedBody).digest('hex'), sourceHistoryDigest: computeSessionHistoryDigest(snapshot),
        model: description.model, priceRevision: priceQualification ? semanticPriceEvidenceRevision(priceQualification, priceBinding) : policy.priceRevision, maximumCostUnits }, Date.now());
    const persist = async (next) => {
        input.lease.assertCurrent();
        input.signal?.throwIfAborted();
        if (priceQualification)
            assertSemanticPriceQualification(priceQualification, priceBinding);
        const nextSnapshot = { ...snapshot, semanticCompaction: next };
        const receipt = await input.store.compareAndSave({ expectedStoreRevision: snapshot.storeRevision ?? 0,
            expectedHistoryDigest: computeSessionHistoryDigest(snapshot), nextSnapshot, lease: input.lease, beforeCommit: () => {
                assertSynchronousSessionHook(input.assertBoundaryCurrent);
                input.lease.assertCurrent();
                input.signal?.throwIfAborted();
                if (priceQualification)
                    assertSemanticPriceQualification(priceQualification, priceBinding);
                const live = describeProductObservationPolicy(input.policy).semanticCompaction;
                if (!live || Date.now() >= live.expiresAt || Date.now() >= live.pricing.validUntil)
                    denied('EXPIRED');
            } });
        snapshot = { ...nextSnapshot, ...receipt };
    };
    await persist(ledger);
    // Charge before a capability escapes; a crash here cannot make the budget reusable.
    const dispatched = transitionSemanticReservation(ledger, input.operationId, 'dispatched');
    await persist(dispatched);
    const attempt = Object.freeze(Object.create(null));
    attempts.set(attempt, { input, reservation: structuredClone(dispatched.reservations.find(row => row.operationId === input.operationId)), priceBinding, priceQualification, qualification: measured.qualification, maxOutputTokens: policy.maxOutputTokens, finished: false, resolved: false });
    return attempt;
}
/** Actual adapter path. Test counter capabilities never produce a live provider transport. */
export function resolveSemanticSummaryAttempt(attempt) {
    const value = current(attempt);
    if (value.qualification !== 'official-deepseek-recipe' || !value.priceQualification)
        denied('QUALIFICATION');
    assertSemanticPriceQualification(value.priceQualification, value.priceBinding);
    if (value.finished || value.resolved)
        denied('ALREADY_USED');
    value.input.lease.assertCurrent();
    value.resolved = true;
    const assertSourceCurrent = () => {
        value.input.lease.assertCurrent();
        value.input.signal?.throwIfAborted();
        assertSynchronousSessionHook(value.input.assertBoundaryCurrent);
        const policy = describeProductObservationPolicy(value.input.policy).semanticCompaction;
        if (!policy || Date.now() >= policy.expiresAt || Date.now() >= policy.pricing.validUntil)
            denied('EXPIRED');
        assertSemanticPriceQualification(value.priceQualification, value.priceBinding);
    };
    const raw = createSingleRequestHttpsFetch({ destination: value.input.destination, expectedBody: value.input.serializedBody,
        timeoutMs: 120000, maxResponseBytes: 16 * 1024 * 1024, signal: value.input.signal,
        trackPhysicalDrain: work => { value.input.lease.trackInFlight(work); },
        sourceHooks: { beforeTransport() { assertSourceCurrent(); }, observeRawFailure() { } } });
    let claimed = false;
    const guarded = async (input, init) => {
        if (claimed || value.finished)
            denied('ALREADY_USED');
        claimed = true;
        assertSourceCurrent();
        return raw(input, init);
    };
    const modelTransport = Object.freeze(Object.create(null));
    applyModelTransport(writeModelTransport, modelTransports, [modelTransport, Object.freeze({ fetch: guarded, physicalFetch: raw })]);
    value.fetch = guarded;
    return { fetch: guarded, maxOutputTokens: value.maxOutputTokens, modelTransport };
}
/** Failure remains charged. This never rewrites conversation history or refunds money. */
export async function finishSemanticSummaryAttempt(attempt, status) {
    const value = current(attempt);
    if (value.finished)
        denied('ALREADY_FINISHED');
    value.input.lease.assertCurrent();
    const snapshot = await value.input.store.load(value.input.sessionId);
    if (!snapshot?.semanticCompaction || !value.input.store.compareAndSave)
        denied('MISSING_LEDGER');
    const nextSnapshot = { ...snapshot, semanticCompaction: transitionSemanticReservation(snapshot.semanticCompaction, value.input.operationId, status) };
    const receipt = await value.input.store.compareAndSave({ expectedStoreRevision: snapshot.storeRevision ?? 0,
        expectedHistoryDigest: computeSessionHistoryDigest(snapshot), nextSnapshot, lease: value.input.lease });
    value.finished = true;
    return { ...nextSnapshot, ...receipt };
}
export async function commitSemanticSummarySnapshot(attempt, candidate) {
    const value = current(attempt);
    if (!value.finished || value.committed)
        denied('NOT_SETTLED');
    value.input.lease.assertCurrent();
    value.input.signal?.throwIfAborted();
    const policy = describeProductObservationPolicy(value.input.policy).semanticCompaction;
    if (!policy || Date.now() >= policy.expiresAt || Date.now() >= policy.pricing.validUntil)
        denied('EXPIRED');
    const prepared = readSemanticSnapshotCandidate(candidate);
    const snapshot = await value.input.store.load(value.input.sessionId);
    const expected = computeSessionHistoryDigest(value.input.sourceSnapshot);
    if (!snapshot?.semanticCompaction || !value.input.store.compareAndSave || prepared.snapshot.sessionId !== value.input.sessionId
        || prepared.sourceHistoryDigest !== expected || computeSessionHistoryDigest(snapshot) !== expected)
        denied('STALE_SOURCE');
    const semanticCompaction = commitSemanticCompaction(snapshot.semanticCompaction, { operationId: value.input.operationId,
        sourceHistoryDigest: expected, nextHistoryDigest: computeSessionHistoryDigest(prepared.snapshot), anchorDigest: prepared.anchorDigest });
    const nextSnapshot = { ...snapshot, messages: prepared.snapshot.messages, usage: prepared.snapshot.usage, compactions: prepared.snapshot.compactions, semanticCompaction };
    const receipt = await value.input.store.compareAndSave({ expectedStoreRevision: snapshot.storeRevision ?? 0, expectedHistoryDigest: expected, nextSnapshot, lease: value.input.lease, beforeCommit: () => {
            assertSynchronousSessionHook(value.input.assertBoundaryCurrent);
            readSemanticSnapshotCandidate(candidate);
            value.input.lease.assertCurrent();
            value.input.signal?.throwIfAborted();
            const live = describeProductObservationPolicy(value.input.policy).semanticCompaction;
            if (!live || Date.now() >= live.expiresAt || Date.now() >= live.pricing.validUntil)
                denied('EXPIRED');
        } });
    value.committed = true;
    return { ...nextSnapshot, ...receipt };
}
const providerScopeContext = new AsyncLocalStorage();
const providerScopes = new WeakMap();
function activeScope(scope) {
    const entry = providerScopes.get(scope);
    if (!entry?.open)
        denied('PROVIDER_SCOPE_CLOSED');
    const value = current(entry.attempt);
    if (value.finished)
        denied('ALREADY_FINISHED');
    value.input.lease.assertCurrent();
    value.input.signal?.throwIfAborted();
    if (value.qualification !== 'official-deepseek-recipe' || !value.resolved || !value.priceQualification)
        denied('QUALIFICATION');
    assertSemanticPriceQualification(value.priceQualification, value.priceBinding);
    assertSynchronousSessionHook(value.input.assertBoundaryCurrent);
    return { entry, value };
}
export async function withSemanticSummaryProviderScope(attempt, work) {
    const value = current(attempt);
    if (value.finished || value.providerScopeUsed)
        denied('PROVIDER_SCOPE_USED');
    value.input.lease.assertCurrent();
    value.providerScopeUsed = true;
    const scope = Object.freeze({ opaqueSemanticSummaryProviderScope: true }), entry = { attempt, open: true, reserved: false, consumed: false };
    providerScopes.set(scope, entry);
    try {
        return await providerScopeContext.run(scope, work);
    }
    finally {
        entry.open = false;
    }
}
export function reserveActiveSemanticSummaryProviderScope(facts) {
    const scope = providerScopeContext.getStore();
    if (!scope)
        return;
    const { entry, value } = activeScope(scope);
    if (entry.reserved || !value.input.logicalInvocationId || value.input.logicalInvocationId !== facts.logicalInvocationId || value.input.sessionId !== facts.sessionIdentity || value.input.destination !== facts.destination || value.reservation.bodyDigest !== facts.serializedBodySha256)
        denied('PROVIDER_SCOPE_BINDING');
    entry.reserved = true;
    return scope;
}
export function inspectSemanticSummaryProviderLease(scope, visit) {
    const { value } = activeScope(scope);
    const result = visit(value.input.lease);
    if (result !== undefined) {
        if (result && typeof result.then === 'function')
            void Promise.resolve(result).catch(() => { });
        denied('PROVIDER_SCOPE_ASYNC_VISITOR');
    }
    activeScope(scope);
}
export function matchesSemanticSummaryProviderReservation(scope, snapshot, reservation, lease) {
    const { value } = activeScope(scope);
    return value.input.lease === lease && snapshot.sessionId === value.input.sessionId && reservation.status === 'dispatched' && isDeepStrictEqual(reservation, value.reservation);
}
export function consumeSemanticSummaryProviderScope(scope) {
    const { entry } = activeScope(scope);
    if (!entry.reserved || entry.consumed || entry.transport)
        denied('PROVIDER_SCOPE_USED');
    entry.consumed = true;
}
export function settleSemanticSummaryProviderScope(scope, state) {
    const entry = providerScopes.get(scope);
    if (!entry || !entry.reserved || entry.transport || !['drained', 'unknown', 'cancelled_before_send'].includes(state) || (state === 'drained' && !entry.consumed) || (state === 'cancelled_before_send' && entry.consumed))
        denied('PROVIDER_SCOPE_SETTLEMENT');
    entry.transport = state;
}
