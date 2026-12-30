import { planGithubIssueIdentityGet } from './dsh-github-setup-data.js';
import { Buffer } from 'node:buffer';
import { createIntrinsicSet } from '../verification/intrinsic-async-collection.js';
import { canonicalVerificationJson as json } from '../verification/protocol.js';
import { dshAAuth, dshAEnvelope, dshAInputKey, dshAObservation, dshAObjectKey } from './dsh-admission-data.js';
import { captureGithubReadData, localObject, githubReadFields as fields, githubReadRecord as record, githubReadHash as hash, githubReadId as id, githubReadText as text, githubReadTimestamp as timestamp, githubReadFreeze as freeze, githubReadTest as test, githubReadMap as map, githubReadSort as sort, parseGithubBoundRepository, matchGithubCreation } from './dsh-github-read-data.js';
import { planGithubGet, planGithubNextPage } from './dsh-github-read-plan.js';
const isArray = Array.isArray, safe = Number.isSafeInteger, byteLength = Buffer.byteLength, parseJson = JSON.parse;
const own = Object.hasOwn, apply = Reflect.apply;
const NativeMap = Map, mapGet = Map.prototype.get, mapSet = Map.prototype.set, mapHas = Map.prototype.has, mapSize = Object.getOwnPropertyDescriptor(Map.prototype, 'size').get;
function makeMap() { const value = new NativeMap(); return freeze({ get(key) { return apply(mapGet, value, [key]); }, set(key, v) { apply(mapSet, value, [key, v]); }, has(key) { return apply(mapHas, value, [key]); }, get size() { return apply(mapSize, value, []); } }); }
function makeSet(initial = []) { const value = createIntrinsicSet(); for (let i = 0; i < initial.length; i++)
    value.add(initial[i]); return value; }
const iteratorKey = Symbol.iterator;
function elements(items) { return { __proto__: null, [iteratorKey]() { let index = 0; return { __proto__: null, next() { return index < items.length ? { __proto__: null, done: false, value: items[index++] } : { __proto__: null, done: true, value: undefined }; } }; } }; }
function fail() { throw Error('DSH_GITHUB_STORAGE_INVALID'); }
function integer(raw, min = 0) { if (typeof raw !== 'number' || !safe(raw) || raw < min)
    fail(); return raw; }
function array(raw) { if (!isArray(raw))
    fail(); return raw; }
function digest(raw) { if (typeof raw !== 'string' || !test(/^[a-f0-9]{64}$/, raw))
    fail(); return raw; }
function same(a, b) { return json(a) === json(b); }
function strings(raw) { const a = array(raw), out = []; let previous = ''; for (let i = 0; i < a.length; i++) {
    const v = text(a[i]);
    if (i && v <= previous)
        fail();
    out[out.length] = v;
    previous = v;
} return out; }
function uniqueBy(rows, key) { const out = makeMap(); for (let i = 0; i < rows.length; i++) {
    const k = key(rows[i]);
    if (out.has(k))
        fail();
    out.set(k, rows[i]);
} return out; }
export const DSH_GITHUB_SOURCE_TABLES = freeze(['dsh_a_source_scans', 'dsh_a_source_reads', 'dsh_a_source_snapshots', 'dsh_a_source_read_sets', 'dsh_a_source_content_checkpoints']);
/** Fixed data-only DDL. The original A schema owner installs its profile/writer guards. */
export const DSH_GITHUB_SOURCE_DDL = `
CREATE TABLE dsh_a_source_scans(scan_id TEXT PRIMARY KEY,binding_id TEXT NOT NULL,binding_revision INTEGER NOT NULL CHECK(binding_revision>=1),read_set_id TEXT NOT NULL,body_hash TEXT NOT NULL,data_json TEXT NOT NULL,logical_bytes INTEGER NOT NULL CHECK(logical_bytes>=0),FOREIGN KEY(binding_id,binding_revision) REFERENCES dsh_a_source_binding_revisions(binding_id,binding_revision));
CREATE TABLE dsh_a_source_reads(attempt_id TEXT PRIMARY KEY,scan_id TEXT NOT NULL REFERENCES dsh_a_source_scans(scan_id),plan_hash TEXT NOT NULL,body_hash TEXT NOT NULL,data_json TEXT NOT NULL,logical_bytes INTEGER NOT NULL CHECK(logical_bytes>=0));
CREATE TABLE dsh_a_source_snapshots(snapshot_id TEXT PRIMARY KEY,binding_id TEXT NOT NULL REFERENCES dsh_a_source_bindings(binding_id),read_attempt_id TEXT NOT NULL REFERENCES dsh_a_source_reads(attempt_id),entry_index INTEGER NOT NULL CHECK(entry_index>=0),role TEXT NOT NULL CHECK(role IN ('current','event_payload')),content_hash TEXT NOT NULL,body_hash TEXT NOT NULL,data_json TEXT NOT NULL,logical_bytes INTEGER NOT NULL CHECK(logical_bytes>=0),UNIQUE(read_attempt_id,entry_index,role));
CREATE TABLE dsh_a_source_read_sets(read_set_id TEXT PRIMARY KEY,scan_id TEXT NOT NULL UNIQUE REFERENCES dsh_a_source_scans(scan_id),binding_id TEXT NOT NULL REFERENCES dsh_a_source_bindings(binding_id),body_hash TEXT NOT NULL,data_json TEXT NOT NULL,logical_bytes INTEGER NOT NULL CHECK(logical_bytes>=0));
CREATE TABLE dsh_a_source_content_checkpoints(binding_id TEXT PRIMARY KEY REFERENCES dsh_a_source_bindings(binding_id),revision INTEGER NOT NULL CHECK(revision>=1),scan_id TEXT NOT NULL REFERENCES dsh_a_source_scans(scan_id),read_set_id TEXT NOT NULL REFERENCES dsh_a_source_read_sets(read_set_id),body_hash TEXT NOT NULL,data_json TEXT NOT NULL,logical_bytes INTEGER NOT NULL CHECK(logical_bytes>=0));`;
function selection(raw) { const r = record(raw); if (r.kind === 'issue_ids') {
    fields(r, ['kind', 'issueIds']);
    const ids = strings(r.issueIds);
    if (!ids.length)
        fail();
    for (let i = 0; i < ids.length; i++)
        id(ids[i]);
}
else {
    fields(r, ['kind', 'match', 'labelIds']);
    if (r.kind !== 'label_ids' || r.match !== 'all')
        fail();
    const ids = strings(r.labelIds);
    if (!ids.length)
        fail();
    for (let i = 0; i < ids.length; i++)
        id(ids[i]);
} return r; }
function object(raw, bound) {
    const value = localObject(captureGithubReadData(raw));
    if (value.repositoryId !== bound.repositoryId)
        fail();
    return value;
}
function snapshot(raw, bound) { const r = record(raw); fields(r, ['schemaVersion', 'snapshotId', 'bindingId', 'bindingRevision', 'readAttemptId', 'entryIndex', 'role', 'object']); if (r.schemaVersion !== 1 || r.role !== 'current' && r.role !== 'event_payload')
    fail(); text(r.bindingId); integer(r.bindingRevision, 1); text(r.readAttemptId); integer(r.entryIndex); const value = object(r.object, bound); if (r.snapshotId !== 'dsh-snapshot:' + hash('dsh-source-snapshot-v1', [r.bindingId, r.readAttemptId, r.entryIndex, r.role, value]))
    fail(); return r; }
function previousInput(plan) { const p = record(plan), kind = p.kind; const input = { schemaVersion: 1, kind, boundRepository: p.boundRepository }; if (kind === 'labels' || kind === 'events' || kind === 'issues' || kind === 'issue_comments')
    input.page = p.page; if (kind === 'issues' || kind === 'issue_comments')
    input.since = p.since; if (kind === 'issues')
    input.labelNames = p.labelNames; if (kind === 'issue' || kind === 'comment' || kind === 'issue_comments')
    input.parentIssue = p.parentIssue; if (kind === 'comment')
    input.commentId = p.commentId; return input; }
function read(raw, bound) { const r = record(raw); fields(r, ['schemaVersion', 'scanId', 'attemptId', 'reservationRef', 'plan', 'status', 'rawBodyHash', 'responseBytes', 'etag', 'requestId', 'link', 'retryAfter', 'sourceSnapshotAt', 'connectionEpoch', 'physical', 'meter', 'result']); if (r.schemaVersion !== 1 || r.physical !== 'closed' && r.physical !== 'unknown' || r.meter !== 'settled' && r.meter !== 'unknown')
    fail(); text(r.scanId); text(r.attemptId); text(r.reservationRef); integer(r.connectionEpoch, 1); timestamp(r.sourceSnapshotAt); const storedPlan = record(r.plan), plan = storedPlan.kind === 'issue_identity' ? planGithubIssueIdentityGet({ boundRepository: storedPlan.boundRepository, expectedIssueId: storedPlan.expectedIssueId, issueNumber: storedPlan.issueNumber }) : planGithubGet(previousInput(storedPlan)); if (!same(plan, r.plan) || plan.boundRepository && !same(plan.boundRepository, bound))
    fail(); const status = integer(r.status); if (status < 100 || status > 599)
    fail(); if (r.rawBodyHash !== null)
    digest(r.rawBodyHash); if (r.responseBytes !== null && integer(r.responseBytes) > 1024 * 1024)
    fail(); for (const key of elements(['etag', 'requestId', 'link', 'retryAfter']))
    if (r[key] !== null)
        text(r[key], key === 'link' ? 16384 : 2048); const result = record(r.result); if (result.kind === 'decoded') {
    fields(result, ['kind', 'page']);
    if (r.status !== 200 || r.rawBodyHash === null || r.responseBytes === null)
        fail();
    const page = record(result.page);
    if (page.kind !== plan.kind || page.completeness !== 'complete' && page.completeness !== 'partial')
        fail();
    const list = plan.page !== null;
    fields(page, ['kind', 'completeness', list ? 'entries' : 'entry']);
    if (list)
        array(page.entries);
    else
        record(page.entry);
}
else {
    fields(result, ['kind', 'reason']);
    if (result.kind !== 'unavailable' || result.reason !== 'HTTP' && result.reason !== 'BODY_LIMIT' && result.reason !== 'DECODE' && result.reason !== 'SDK_UNKNOWN')
        fail();
} return r; }
function readSet(raw) { const r = record(raw); fields(r, ['schemaVersion', 'readSetId', 'scanId', 'bindingId', 'selection', 'issueListAttemptIds', 'parents', 'pagination']); if (r.schemaVersion !== 1 || r.pagination !== 'complete' && r.pagination !== 'partial' && r.pagination !== 'unknown')
    fail(); text(r.scanId); text(r.bindingId); selection(r.selection); for (const value of elements(array(r.issueListAttemptIds)))
    text(value); const parents = array(r.parents); let previous = ''; for (let i = 0; i < parents.length; i++) {
    const p = record(parents[i]);
    fields(p, ['issueId', 'parentReadAttemptId', 'parentSnapshotId', 'commentListAttemptIds', 'selectedSnapshotIds']);
    const key = id(p.issueId);
    if (i && key <= previous)
        fail();
    previous = key;
    text(p.parentReadAttemptId);
    text(p.parentSnapshotId);
    for (const v of elements(array(p.commentListAttemptIds)))
        text(v);
    strings(p.selectedSnapshotIds);
} if (r.readSetId !== 'dsh-read-set:' + hash('dsh-source-read-set-v1', { ...r, readSetId: null }))
    fail(); return r; }
function checkpoint(raw) { const r = record(raw); fields(r, ['schemaVersion', 'bindingId', 'expectedRevision', 'scanId', 'selectedReadSetId', 'since', 'overlapSeconds', 'lastFullReconcileScanId']); if (r.schemaVersion !== 1 || r.overlapSeconds !== 300)
    fail(); text(r.bindingId); integer(r.expectedRevision); text(r.scanId); text(r.selectedReadSetId); if (r.since !== null)
    timestamp(r.since); if (r.lastFullReconcileScanId !== null)
    text(r.lastFullReconcileScanId); return r; }
/** Complete deterministic data parser; supplies no Native, provider or budget authority. */
export function parseGithubSourceScan(raw) {
    const r = record(captureGithubReadData(raw));
    fields(r, ['schemaVersion', 'scanId', 'bindingId', 'bindingRevision', 'boundRepository', 'authScope', 'sourceBindingVersion', 'actorMappingVersion', 'provenanceVersion', 'selection', 'startedAt', 'completedAt', 'previousCheckpointRevision', 'reads', 'snapshots', 'selected', 'candidates', 'contentCheckpoint']);
    if (r.schemaVersion !== 1)
        fail();
    text(r.scanId);
    text(r.bindingId);
    integer(r.bindingRevision, 1);
    const bound = parseGithubBoundRepository(r.boundRepository);
    dshAAuth(r.authScope);
    if (r.authScope.repositoryId !== bound.repositoryId)
        fail();
    for (const key of elements(['sourceBindingVersion', 'actorMappingVersion', 'provenanceVersion']))
        integer(r[key], 1);
    timestamp(r.startedAt);
    timestamp(r.completedAt);
    if (r.startedAt > r.completedAt)
        fail();
    integer(r.previousCheckpointRevision);
    selection(r.selection);
    const reads = [], snapshots = [];
    let bytes = 0;
    for (const v of elements(array(r.reads))) {
        const value = read(v, bound);
        reads[reads.length] = value;
        bytes += value.responseBytes ?? 0;
        if (bytes > 4 * 1024 * 1024)
            fail();
    }
    for (const v of elements(array(r.snapshots)))
        snapshots[snapshots.length] = snapshot(v, bound);
    const selected = readSet(r.selected);
    if (!same(selected.selection, r.selection) || selected.scanId !== r.scanId || selected.bindingId !== r.bindingId)
        fail();
    const result = { ...r, reads, snapshots, selected };
    if (r.contentCheckpoint !== null)
        checkpoint(r.contentCheckpoint);
    validateRelations(result);
    return freeze(result);
}
function validateRelations(scan) {
    const reads = uniqueBy(scan.reads, r => r.attemptId), snapshots = uniqueBy(scan.snapshots, r => r.snapshotId), usedSnapshots = makeSet();
    for (const s of elements(scan.snapshots))
        if (s.bindingId !== scan.bindingId || s.bindingRevision !== scan.bindingRevision || !reads.has(s.readAttemptId))
            fail();
    for (const r of elements(scan.reads)) {
        if (r.scanId !== scan.scanId || r.connectionEpoch !== scan.authScope.credentialEpoch)
            fail();
        if (r.result.kind !== 'decoded')
            continue;
        const page = record(r.result.page), entries = r.plan.page !== null ? array(page.entries) : [page.entry];
        let partial = false;
        for (let i = 0; i < entries.length; i++) {
            const e = record(entries[i]);
            if (e.kind === 'value') {
                if (r.plan.kind === 'issues' || r.plan.kind === 'issue_comments' || r.plan.kind === 'issue' || r.plan.kind === 'comment' || r.plan.kind === 'issue_identity') {
                    fields(e, ['kind', 'snapshotId']);
                    const s = snapshots.get(text(e.snapshotId));
                    if (!s || s.readAttemptId !== r.attemptId || s.entryIndex !== i || s.role !== 'current')
                        fail();
                    if (r.plan.parentIssue && (s.object.issueId !== r.plan.parentIssue.issueId || s.object.issueNodeId !== r.plan.parentIssue.nodeId || s.object.issueNumber !== r.plan.parentIssue.number))
                        fail();
                    if (r.plan.commentId && s.object.objectId !== r.plan.commentId)
                        fail();
                    if ((r.plan.kind === 'issue' || r.plan.kind === 'issues' || r.plan.kind === 'issue_identity') !== (s.object.objectKind === 'issue'))
                        fail();
                    if (r.plan.kind === 'issue_identity' && (s.object.objectId !== r.plan.expectedIssueId || s.object.issueNumber !== r.plan.issueNumber))
                        fail();
                    usedSnapshots.add(s.snapshotId);
                    if (s.object.completeness !== 'complete')
                        partial = true;
                }
                else if (r.plan.kind === 'events') {
                    fields(e, ['kind', 'event']);
                    const event = record(e.event);
                    fields(event, ['eventId', 'eventType', 'action', 'actorId', 'repositoryId', 'repositoryName', 'createdAt', 'objectSnapshotId']);
                    id(event.eventId);
                    timestamp(event.createdAt);
                    if (event.eventType !== 'IssuesEvent' && event.eventType !== 'IssueCommentEvent' || event.repositoryId !== scan.boundRepository.repositoryId || event.repositoryName !== `${scan.boundRepository.owner}/${scan.boundRepository.repo}`)
                        fail();
                    text(event.action);
                    if (event.actorId !== null)
                        id(event.actorId);
                    const s = snapshots.get(text(event.objectSnapshotId));
                    if (!s || s.role !== 'event_payload' || s.readAttemptId !== r.attemptId || s.entryIndex !== i)
                        fail();
                    usedSnapshots.add(s.snapshotId);
                    if (event.actorId === null || s.object.completeness !== 'complete')
                        partial = true;
                }
                else {
                    fields(e, ['kind', 'value']);
                    const value = record(e.value);
                    if (r.plan.kind === 'user') {
                        fields(value, ['id', 'nodeId', 'login']);
                        id(value.id);
                        text(value.nodeId);
                        text(value.login);
                    }
                    else if (r.plan.kind === 'repository') {
                        fields(value, ['id', 'nodeId', 'owner', 'repo', 'ownerId']);
                        if (value.id !== scan.boundRepository.repositoryId || value.nodeId !== scan.boundRepository.nodeId || value.owner !== scan.boundRepository.owner || value.repo !== scan.boundRepository.repo)
                            fail();
                        id(value.ownerId);
                    }
                    else {
                        fields(value, ['id', 'nodeId', 'name']);
                        id(value.id);
                        text(value.nodeId);
                        text(value.name);
                    }
                }
            }
            else if (e.kind === 'excluded') {
                fields(e, ['kind', 'reason', 'objectId']);
                if (e.reason !== 'PULL_REQUEST' && e.reason !== 'OTHER_EVENT')
                    fail();
                if (e.objectId !== null)
                    id(e.objectId);
            }
            else {
                fields(e, ['kind', 'reason']);
                if (e.kind !== 'unavailable' || e.reason !== 'PROVIDER_OBJECT_INVALID' && e.reason !== 'SCOPE_MISMATCH')
                    fail();
                partial = true;
            }
        }
        if (page.completeness !== (partial ? 'partial' : 'complete'))
            fail();
    }
    if (usedSnapshots.size !== snapshots.size)
        fail();
    function chain(ids, kind, issueId) {
        if (!ids.length)
            return false;
        const seen = makeSet();
        for (let i = 0; i < ids.length; i++) {
            const r = reads.get(ids[i]);
            if (!r || seen.has(r.attemptId) || r.plan.kind !== kind || r.plan.page !== i + 1 || r.physical !== 'closed' || r.meter !== 'settled' || r.result.kind !== 'decoded' || record(r.result.page).completeness !== 'complete' || issueId && r.plan.parentIssue?.issueId !== issueId)
                return false;
            seen.add(r.attemptId);
            const next = planGithubNextPage(r.plan, r.link, scan.boundRepository);
            if (i === ids.length - 1) {
                if (next.kind !== 'end')
                    return false;
            }
            else if (next.kind !== 'next' || !same(next.plan, reads.get(ids[i + 1])?.plan))
                return false;
        }
        return true;
    }
    let complete = true;
    const selected = scan.selected;
    if (scan.selection.kind === 'issue_ids') {
        if (selected.issueListAttemptIds.length)
            fail();
        if (!same(scan.selection.issueIds, map(selected.parents, p => p.issueId)))
            complete = false;
    }
    else {
        if (!chain(selected.issueListAttemptIds, 'issues'))
            complete = false;
        const labelAttempts = [], selectedIds = strings(scan.selection.labelIds), names = [], issueIds = makeSet();
        for (const r of elements(scan.reads))
            if (r.plan.kind === 'labels')
                labelAttempts[labelAttempts.length] = r.attemptId;
        if (!chain(labelAttempts, 'labels'))
            complete = false;
        for (const attempt of elements(labelAttempts)) {
            const r = reads.get(attempt);
            if (r?.result.kind === 'decoded')
                for (const rawEntry of elements(array(record(r.result.page).entries))) {
                    const e = record(rawEntry);
                    if (e.kind === 'value') {
                        const value = record(e.value);
                        for (let i = 0; i < selectedIds.length; i++)
                            if (value.id === selectedIds[i])
                                names[names.length] = text(value.name);
                    }
                }
        }
        if (names.length !== selectedIds.length)
            complete = false;
        sort(names);
        for (const attempt of elements(selected.issueListAttemptIds)) {
            const r = reads.get(attempt);
            if (!r || !same(r.plan.labelNames, names))
                complete = false;
            if (r?.result.kind === 'decoded')
                for (const rawEntry of elements(array(record(r.result.page).entries))) {
                    const e = record(rawEntry);
                    if (e.kind === 'value') {
                        const s = snapshots.get(text(e.snapshotId));
                        if (!s)
                            fail();
                        issueIds.add(s.object.issueId);
                        for (let i = 0; i < selectedIds.length; i++) {
                            let found = false;
                            for (let j = 0; j < s.object.labelIds.length; j++)
                                if (s.object.labelIds[j] === selectedIds[i])
                                    found = true;
                            if (!found)
                                complete = false;
                        }
                    }
                }
        }
        if (!same(sort(issueIds.snapshot()), map(selected.parents, p => p.issueId)))
            complete = false;
    }
    for (const p of elements(selected.parents)) {
        const r = reads.get(p.parentReadAttemptId), s = snapshots.get(p.parentSnapshotId);
        if (!r || !s || r.plan.kind !== 'issue' || s.object.objectKind !== 'issue' || s.object.objectId !== p.issueId || s.readAttemptId !== r.attemptId)
            fail();
        if (r.physical !== 'closed' || r.meter !== 'settled' || s.object.completeness !== 'complete')
            complete = false;
        if (!chain(p.commentListAttemptIds, 'issue_comments', p.issueId))
            complete = false;
        const expected = makeSet([p.parentSnapshotId]);
        for (const attempt of elements(p.commentListAttemptIds)) {
            const read = reads.get(attempt);
            if (read?.result.kind === 'decoded')
                for (const e of elements(array(record(read.result.page).entries))) {
                    const entry = record(e);
                    if (entry.kind === 'value')
                        expected.add(text(entry.snapshotId));
                }
        }
        if (!same(sort(expected.snapshot()), p.selectedSnapshotIds))
            fail();
    }
    if (selected.pagination === 'complete' && !complete)
        fail();
    const candidates = array(scan.candidates);
    for (const value of elements(candidates)) {
        const c = record(value);
        fields(c, ['currentSnapshotId', 'eventReadAttemptId', 'eventEntryIndex', 'matchContext', 'envelope', 'comparison']);
        const s = snapshots.get(text(c.currentSnapshotId));
        if (!s || s.role !== 'current')
            fail();
        dshAEnvelope(c.envelope);
        if (c.envelope.contentHash !== s.object.contentHash || c.envelope.snapshotRef !== s.snapshotId || c.envelope.objectId !== s.object.objectId || c.envelope.objectKind !== s.object.objectKind || !same(c.envelope.authScope, scan.authScope))
            fail();
        if (c.envelope.provenanceVersion !== scan.provenanceVersion || c.envelope.actorMappingVersion !== scan.actorMappingVersion)
            fail();
        const thread = record(c.envelope.thread);
        if (thread.sourceBindingId !== scan.bindingId || thread.threadId !== s.object.issueId || c.envelope.objectAuthorId !== s.object.authorId || c.envelope.providerRevision !== s.object.representationTag || c.envelope.completeness !== s.object.completeness || c.envelope.paginationComplete !== (selected.pagination === 'complete') || c.envelope.kind === 'deleted')
            fail();
        timestamp(c.envelope.receivedAt);
        timestamp(c.envelope.authorizationCheckedAt);
        if (c.comparison !== null) {
            const comparison = record(c.comparison);
            fields(comparison, ['objectIdentity', 'previousRevision', 'candidateRevision', 'relation', 'evidenceHash']);
            digest(comparison.objectIdentity);
            digest(comparison.evidenceHash);
            text(comparison.previousRevision);
            if (comparison.objectIdentity !== dshAObjectKey(dshAObservation(c.envelope)) || comparison.candidateRevision !== c.envelope.providerRevision || comparison.relation !== 'same' && comparison.relation !== 'newer' && comparison.relation !== 'older' && comparison.relation !== 'incomparable' || (comparison.relation === 'same') !== (comparison.previousRevision === comparison.candidateRevision))
                fail();
        }
        if (c.eventReadAttemptId !== null) {
            const r = reads.get(text(c.eventReadAttemptId));
            if (!r || r.plan.kind !== 'events' || r.result.kind !== 'decoded')
                fail();
            const event = record(record(array(record(r.result.page).entries)[integer(c.eventEntryIndex)]).event), payload = snapshots.get(text(event.objectSnapshotId));
            if (!payload)
                fail();
            const { objectSnapshotId: _ref, ...e } = event;
            const context = record(c.matchContext);
            if (context.pagination !== selected.pagination)
                fail();
            const matched = matchGithubCreation({ ...e, object: payload.object }, s.object, context);
            if (c.envelope.kind === 'created') {
                if (matched.kind !== 'matched')
                    fail();
                const actor = record(c.envelope.actorEvidence);
                if (actor.kind !== 'verified_event' || actor.triggerActorId !== matched.triggerActorId || actor.eventRef !== 'dsh-github-event:' + hash('dsh-github-event-ref-v1', [scan.boundRepository.repositoryId, matched.eventId, matched.eventPayloadHash]) || c.envelope.providerEventId !== matched.eventId || c.envelope.actorEvidenceHash !== matched.eventPayloadHash)
                    fail();
                const occurred = own(c.envelope, 'providerOccurredAt'), basis = own(c.envelope, 'providerTimeEvidenceRef');
                if (occurred !== basis || occurred && (c.envelope.providerOccurredAt !== matched.eventCreatedAt || c.envelope.providerTimeEvidenceRef !== actor.eventRef))
                    fail();
            }
        }
        else if (c.eventEntryIndex !== null || c.envelope.kind === 'created' || record(c.envelope.actorEvidence).kind !== 'unknown')
            fail();
    }
    if (scan.contentCheckpoint) {
        const c = scan.contentCheckpoint;
        if (c.bindingId !== scan.bindingId || c.scanId !== scan.scanId || c.selectedReadSetId !== selected.readSetId || c.expectedRevision !== scan.previousCheckpointRevision || selected.pagination !== 'complete' || !complete)
            fail();
    }
}
const domains = { dsh_a_source_scans: 'dsh-source-scan-v1', dsh_a_source_reads: 'dsh-source-read-v1', dsh_a_source_snapshots: 'dsh-source-snapshot-v1', dsh_a_source_read_sets: 'dsh-source-read-set-v1', dsh_a_source_content_checkpoints: 'dsh-source-checkpoint-v1' };
function row(table, key, index, data) { const encoded = json(data), bytes = byteLength(encoded); if (bytes > 1024 * 1024)
    fail(); return freeze({ table, key, index, data, json: encoded, hash: hash(domains[table], data), bytes }); }
/** Original A executes these fixed rows in its own transaction. This plan is not a writer capability. */
export function planGithubSourceRows(raw, canonicalInputs = []) {
    const scan = parseGithubSourceScan(raw), existing = makeMap();
    for (const value of elements(array(captureGithubReadData(canonicalInputs)))) {
        const input = record(value);
        fields(input, ['inputId', 'envelope']);
        dshAEnvelope(input.envelope);
        if (input.inputId !== 'dsh-input:' + dshAInputKey(input.envelope))
            fail();
        if (existing.has(text(input.inputId)))
            fail();
        existing.set(input.inputId, input);
    }
    const observations = [], imports = [];
    for (const value of elements(scan.candidates)) {
        const c = record(value), envelope = record(c.envelope), inputId = 'dsh-input:' + dshAInputKey(envelope), prior = existing.get(inputId);
        if (!prior)
            imports[imports.length] = { bindingId: scan.bindingId, expectedBindingRevision: scan.bindingRevision, envelope, comparison: c.comparison };
        observations[observations.length] = { inputId, canonicalSnapshotRef: prior ? record(prior.envelope).snapshotRef : envelope.snapshotRef, observedSnapshotId: c.currentSnapshotId, eventReadAttemptId: c.eventReadAttemptId, eventEntryIndex: c.eventEntryIndex };
    }
    const { reads: _reads, snapshots: _snapshots, selected: _selected, candidates: _candidates, contentCheckpoint: _checkpoint, ...head } = scan;
    const scanRow = row('dsh_a_source_scans', { scan_id: scan.scanId }, { binding_id: scan.bindingId, binding_revision: scan.bindingRevision, read_set_id: scan.selected.readSetId }, { ...head, readSetId: scan.selected.readSetId, readAttemptIds: map(scan.reads, r => r.attemptId), snapshotIds: map(scan.snapshots, s => s.snapshotId), candidates: scan.candidates, observations });
    const reads = [], snapshots = [];
    for (const r of elements(scan.reads))
        reads[reads.length] = row('dsh_a_source_reads', { attempt_id: r.attemptId }, { scan_id: r.scanId, plan_hash: r.plan.planHash }, r);
    for (const s of elements(scan.snapshots))
        snapshots[snapshots.length] = row('dsh_a_source_snapshots', { snapshot_id: s.snapshotId }, { binding_id: s.bindingId, read_attempt_id: s.readAttemptId, entry_index: s.entryIndex, role: s.role, content_hash: s.object.contentHash }, s);
    return freeze({ scan: scanRow, reads, snapshots, readSet: row('dsh_a_source_read_sets', { read_set_id: scan.selected.readSetId }, { scan_id: scan.scanId, binding_id: scan.bindingId }, scan.selected), checkpoint: scan.contentCheckpoint ? row('dsh_a_source_content_checkpoints', { binding_id: scan.bindingId }, { revision: scan.previousCheckpointRevision + 1, scan_id: scan.scanId, read_set_id: scan.selected.readSetId }, { ...scan.contentCheckpoint, revision: scan.previousCheckpointRevision + 1 }) : null, imports, observations });
}
/** A must additionally compare its actual SQL columns to this exact row. */
export function readGithubSourceRow(table, raw) {
    const r = record(captureGithubReadData(raw));
    fields(r, ['table', 'key', 'index', 'data', 'json', 'hash', 'bytes']);
    if (!own(domains, table) || r.table !== table || typeof r.json !== 'string' || r.bytes !== byteLength(r.json))
        fail();
    const data = record(captureGithubReadData(apply(parseJson, JSON, [r.json])));
    if (!same(data, r.data) || json(data) !== r.json || r.hash !== hash(domains[table], data))
        fail();
    const key = record(r.key), index = record(r.index);
    let expectedKey, expectedIndex;
    if (table === 'dsh_a_source_snapshots') {
        expectedKey = { snapshot_id: data.snapshotId };
        expectedIndex = { binding_id: data.bindingId, read_attempt_id: data.readAttemptId, entry_index: data.entryIndex, role: data.role, content_hash: record(data.object).contentHash };
    }
    else if (table === 'dsh_a_source_reads') {
        expectedKey = { attempt_id: data.attemptId };
        expectedIndex = { scan_id: data.scanId, plan_hash: record(data.plan).planHash };
    }
    else if (table === 'dsh_a_source_scans') {
        expectedKey = { scan_id: data.scanId };
        expectedIndex = { binding_id: data.bindingId, binding_revision: data.bindingRevision, read_set_id: data.readSetId };
    }
    else if (table === 'dsh_a_source_read_sets') {
        expectedKey = { read_set_id: data.readSetId };
        expectedIndex = { scan_id: data.scanId, binding_id: data.bindingId };
    }
    else {
        expectedKey = { binding_id: data.bindingId };
        expectedIndex = { revision: data.revision, scan_id: data.scanId, read_set_id: data.selectedReadSetId };
    }
    if (!same(key, expectedKey) || !same(index, expectedIndex))
        fail();
    return freeze(data);
}
export function validateGithubSourceRelations(raw) { const head = readGithubSourceRow('dsh_a_source_scans', raw.scan), reads = [], snapshots = []; for (const r of elements(raw.reads))
    reads[reads.length] = readGithubSourceRow('dsh_a_source_reads', r); for (const r of elements(raw.snapshots))
    snapshots[snapshots.length] = readGithubSourceRow('dsh_a_source_snapshots', r); const selected = readGithubSourceRow('dsh_a_source_read_sets', raw.readSet); const { readSetId: _id, readAttemptIds, snapshotIds, observations: _obs, ...body } = head; if (!same(readAttemptIds, map(reads, r => record(r).attemptId)) || !same(snapshotIds, map(snapshots, s => record(s).snapshotId)))
    fail(); let c = null; if (raw.checkpoint) {
    const { revision: _rev, ...rest } = readGithubSourceRow('dsh_a_source_content_checkpoints', raw.checkpoint);
    c = rest;
} return parseGithubSourceScan({ ...body, reads, snapshots, selected, contentCheckpoint: c }); }
