import { validateDshAuthorityColdGraph } from '../multi-agent/dsh-admission-cold-data.js';
import { createHash } from 'node:crypto';
import { readProfileSourceCapture, openProfileSqliteReader, closeProfileSqliteReader, readProfileSqliteReaderSchema, readProfileSqliteReaderUserVersion, iterateProfileSqliteReaderRows, iterateProfileSqliteReaderRelation } from './profile-source-capture.js';
import { METADATA_SESSION_QUERIES } from './metadata-session-query-manifest.js';
import { readCapturedGroupsSchema } from './groups-source-schema.js';
import { readCapturedGroupsRow, capturedGroupsSqlData, groupsObject } from './captured-sqlite-groups-row.js';
import { declareCapturedGroupsRow } from './captured-sqlite-groups-references.js';
import { encodeMultiAgentRow } from '../multi-agent/row-codec.js';
import { freezeCapturedData, capturedFields } from './captured-source-json.js';
const dshAppend = Object.defineProperty;
const dshStartsWith = Function.prototype.call.bind(String.prototype.startsWith);
function fail(reason) { throw Error('captured_groups_' + reason); }
function scalar(row, key) { const cell = row.cells[key]; if (cell?.type !== 'text')
    fail('identity'); return cell.value; }
function integer(row, key) { const cell = row.cells[key]; if (cell?.type !== 'integer' || BigInt(cell.value) < 0n)
    fail('counter'); return BigInt(cell.value); }
function one(reader, relation, table, keys) {
    const iterator = iterateProfileSqliteReaderRelation(reader, relation, keys);
    try {
        const first = iterator.next();
        if (first.done)
            fail('relation');
        const row = readCapturedGroupsRow(table, first.value);
        if (!iterator.next().done)
            fail('relation_cardinality');
        return row;
    }
    finally {
        iterator.return();
    }
}
function messageDigest(value) { const { groupId, messageId, sender, receiverId, kind, preview, contentId, truncated, createdAt, bodyUnavailable } = value; return createHash('sha256').update(encodeMultiAgentRow({ groupId, messageId, sender, receiverId, kind, preview, contentId, truncated, createdAt, bodyUnavailable })).digest('hex'); }
function relationships(reader, row, activityTables) {
    const body = row.json.data_json === undefined ? undefined : groupsObject(row.json.data_json);
    if (row.table === 'dsh_a_profile_migrations') {
        const profile = one(reader, 'groups:dsh-profile-store', 'dsh_a_profile', [String(body.storeId)]);
        if (scalar(profile, 'profile') !== body.toProfile || scalar(profile, 'digest') !== body.toDigest)
            fail('dsh_ancestry');
    }
    if (row.table === 'dsh_a_source_binding_revisions') {
        const original = one(reader, 'groups:dsh-source-binding', 'dsh_a_source_bindings', [scalar(row, 'binding_id')]), current = groupsObject(original.json.data_json);
        if (integer(row, 'binding_revision') > integer(original, 'revision') || scalar(row, 'source_key') !== scalar(original, 'source_key'))
            fail('dsh_binding_history');
        if (integer(row, 'binding_revision') === integer(original, 'revision') && encodeMultiAgentRow(body.binding) !== encodeMultiAgentRow(current.binding))
            fail('dsh_binding_history');
    }
    if (row.table === 'dsh_a_inbox' || row.table === 'dsh_a_object_heads') {
        const original = one(reader, 'groups:dsh-source-binding', 'dsh_a_source_bindings', [scalar(row, 'binding_id')]), binding = groupsObject(groupsObject(original.json.data_json).binding);
        if (row.table === 'dsh_a_inbox') {
            const envelope = groupsObject(body.envelope);
            if (encodeMultiAgentRow(envelope.authScope) !== encodeMultiAgentRow(binding.authScope))
                fail('dsh_input_binding_scope');
        }
        else {
            // The Head can legitimately have current:null after an incomplete source
            // observation. Its canonical inbox edge still establishes original scope.
            const iterator = iterateProfileSqliteReaderRelation(reader, 'groups:dsh-object-inputs', [scalar(row, 'object_id')]);
            let found = false;
            try {
                for (;;) {
                    const next = iterator.next();
                    if (next.done)
                        break;
                    const input = readCapturedGroupsRow('dsh_a_inbox', next.value);
                    if (scalar(input, 'binding_id') !== scalar(row, 'binding_id'))
                        fail('dsh_head_binding');
                    relationships(reader, input, activityTables);
                    found = true;
                }
            }
            finally {
                iterator.return();
            }
            if (!found)
                fail('dsh_head_input');
        }
    }
    if (row.table === 'dsh_a_input_proofs') {
        const original = one(reader, 'groups:dsh-input', 'dsh_a_inbox', [scalar(row, 'input_id')]), input = groupsObject(original.json.data_json), envelope = groupsObject(input.envelope), proof = groupsObject(row.json.data_json);
        if (encodeMultiAgentRow(proof.authScope) !== encodeMultiAgentRow(envelope.authScope))
            fail('dsh_proof_scope');
    }
    if (row.table === 'thread_bindings' && row.cells.active_group_id?.type === 'text') {
        const group = one(reader, 'groups:group', 'groups', [row.cells.active_group_id.value]);
        if (scalar(group, 'thread_id') !== scalar(row, 'thread_id'))
            fail('active_thread');
    }
    if (row.table === 'groups') {
        let bytes = integer(row, 'logical_bytes'), events = 0n;
        const id = scalar(row, 'group_id');
        const tables = activityTables ? ['agents', 'events', 'messages', 'contents', 'operations', 'root_turns', 'managed_resources', 'activity_runs', 'activity_members'] : ['agents', 'events', 'messages', 'contents', 'operations', 'root_turns', 'managed_resources'];
        for (const table of tables)
            for (const raw of iterateProfileSqliteReaderRelation(reader, ('groups:group-' + table), [id])) {
                const item = readCapturedGroupsRow(table, raw);
                bytes += integer(item, 'logical_bytes');
                if (table === 'events') {
                    events++;
                    if (integer(item, 'seq') !== events)
                        fail('event_sequence');
                }
            }
        if (integer(row, 'byte_usage') !== bytes || typeof body?.lastSeq !== 'number' || !Number.isSafeInteger(body.lastSeq) || BigInt(body.lastSeq) !== events)
            fail('group_accounting');
    }
    if (activityTables && row.table === 'activity_runs') {
        const group = one(reader, 'groups:group', 'groups', [scalar(row, 'group_id')]);
        if (body?.threadId !== scalar(group, 'thread_id'))
            fail('activity_thread');
    }
    if (activityTables && row.table === 'activity_members') {
        const run = one(reader, 'groups:activity-run', 'activity_runs', [scalar(row, 'run_id')]);
        if (scalar(run, 'group_id') !== scalar(row, 'group_id'))
            fail('activity_group');
    }
    if (row.table === 'messages' && body?.contentId !== undefined) {
        if (typeof body.contentId !== 'string')
            fail('content');
        const content = one(reader, 'groups:content', 'contents', [body.contentId]);
        if (scalar(content, 'group_id') !== scalar(row, 'group_id'))
            fail('content_group');
    }
    if (row.table === 'operations' && body && ['published_message', 'published_message_unavailable'].includes(String(body.command))) {
        const result = groupsObject(body.result);
        if (body.applyState !== 'applied' || typeof result.messageId !== 'string' || typeof result.messageSeq !== 'number' || !Number.isSafeInteger(result.messageSeq) || result.messageSeq < 1)
            fail('anchor');
        const event = groupsObject(one(reader, 'groups:event', 'events', [scalar(row, 'group_id'), String(result.messageSeq)]).json.data_json), original = groupsObject(groupsObject(event.payload).message);
        if (event.kind !== 'message_sent' || original.groupId !== body.groupId || original.messageId !== result.messageId || messageDigest(original) !== body.requestHash)
            fail('anchor_event');
        const current = groupsObject(one(reader, 'groups:message', 'messages', [result.messageId]).json.data_json);
        if (current.groupId !== original.groupId || current.originalReceiverId !== undefined && current.originalReceiverId !== original.receiverId || messageDigest({ ...current, receiverId: current.originalReceiverId ?? current.receiverId }) !== body.requestHash)
            fail('anchor_message');
        if (body.command === 'published_message') {
            const facts = groupsObject(result.facts);
            capturedFields(facts, ['version', 'sourceSessionId', 'recipientSessionId', 'historyDigest', 'closure']);
            if (facts.version !== 1 || typeof facts.sourceSessionId !== 'string' || !facts.sourceSessionId || typeof facts.recipientSessionId !== 'string' || !facts.recipientSessionId || typeof facts.historyDigest !== 'string' || !/^[a-f0-9]{64}$/.test(facts.historyDigest))
                fail('anchor_facts');
        }
        if (body.command === 'published_message_unavailable' && (current.bodyUnavailable !== true || current.preview !== 'FINAL_CONTENT_NOT_PERSISTED' || result.bodyUnavailable !== true))
            fail('anchor_unavailable');
    }
}
/** Complete internal capture declarations; neither these rows nor the final
 * digest are an authorization, source lock, read grant, or import capability. */
export function* iterateCapturedSQLiteGroupsSources(owner, token) {
    const facts = readProfileSourceCapture(owner, token), sources = [], hash = createHash('sha256').update('xiaok-captured-groups-stream-v1\0');
    const frame = (event) => { readProfileSourceCapture(owner, token); const raw = Buffer.from(JSON.stringify(event)); hash.update(String(raw.length) + '\0'); hash.update(raw); return event; };
    for (const item of facts.sources.filter(item => item.source.kind === 'sqlite-db' && item.source.snapshotFormat === 'multi-agent-groups-sqlite-v1').sort((a, b) => Buffer.compare(Buffer.from(a.source.sourceId), Buffer.from(b.source.sourceId)))) {
        const sourceId = item.source.sourceId, reader = openProfileSqliteReader(owner, token, sourceId), counts = [];
        try {
            const schema = readCapturedGroupsSchema(readProfileSqliteReaderSchema(reader), readProfileSqliteReaderUserVersion(reader));
            if (schema.version === 6) {
                const child = [];
                for (let i = 0; i < schema.tables.length; i++) {
                    const table = schema.tables[i];
                    if (!dshStartsWith(table, 'dsh_a_'))
                        continue;
                    for (const raw of iterateProfileSqliteReaderRows(reader, ('groups:' + table))) {
                        readCapturedGroupsRow(table, raw);
                        dshAppend(child, child.length, { __proto__: null, value: { table, row: capturedGroupsSqlData(raw.record) }, enumerable: true });
                    }
                }
                validateDshAuthorityColdGraph(child);
            }
            yield frame({ kind: 'source-start', sourceId, snapshotHash: item.snapshotHash, userVersion: schema.version });
            for (const table of [...schema.tables].sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)))) {
                const query = (table === 'thread_bindings' ? schema.threadQuery : 'groups:' + table);
                let count = 0n;
                yield frame({ kind: 'table-start', sourceId, table, columns: METADATA_SESSION_QUERIES[query].columns });
                for (const raw of iterateProfileSqliteReaderRows(reader, query)) {
                    const row = readCapturedGroupsRow(table, raw);
                    relationships(reader, row, schema.version >= 4);
                    const declared = declareCapturedGroupsRow(row);
                    count++;
                    yield frame({ kind: 'row', sourceId, table, rowid: row.rowid, ordinal: String(count), cells: row.cells, parsed: row.json, references: declared.references, unmapped: declared.unmapped, observationDeclarations: declared.observationDeclarations });
                }
                counts.push(Object.freeze({ table, count: String(count) }));
                yield frame({ kind: 'table-end', sourceId, table, count: String(count) });
            }
        }
        finally {
            closeProfileSqliteReader(reader);
        }
        readProfileSourceCapture(owner, token);
        const source = freezeCapturedData({ sourceId, snapshotHash: item.snapshotHash, tables: counts });
        sources.push(source);
        yield frame({ kind: 'source-end', ...source });
    }
    readProfileSourceCapture(owner, token);
    yield freezeCapturedData({ kind: 'complete', version: 1, sources, digest: hash.digest('hex') });
}
