import { appendIntrinsic } from './intrinsic-async-collection.js';
import { createHash } from 'node:crypto';
import { readProfileSourceCapture, readProfileSqliteSchema, assertProfileSqliteIntegrity, readProfileSqliteLosslessRows } from './profile-source-capture.js';
import { BUDGET_SOURCE_LAYOUTS } from './budget-source-schema.js';
import { BUDGET_SOURCE_QUERIES } from './budget-source-queries.js';
import { freezeCapturedData } from './captured-source-json.js';
import { canonicalVerificationJson } from './protocol.js';
const json = JSON.stringify, apply = Reflect.apply, map = Array.prototype.map, sort = Array.prototype.sort, replace = String.prototype.replace, trim = String.prototype.trim, entries = Object.entries, create = Object.create, get = Map.prototype.get, set = Map.prototype.set;
/** Complete raw ledger/receipt enumeration of the supplied capture only. Every
 * cell remains an explicit unverified semantic gap; no balance or refund grant. */
export function* iterateCapturedSQLiteBudgetSources(owner, token) {
    const capture = readProfileSourceCapture(owner, token), sources = [], hash = createHash('sha256').update('xiaok-harness-budget-declarations-v1\0');
    function emit(event) { const bytes = Buffer.from(canonicalVerificationJson(event)); hash.update(String(bytes.length)).update(':').update(bytes); return freezeCapturedData(event); }
    const ordered = [];
    for (let i = 0; i < capture.sources.length; i++)
        appendIntrinsic(ordered, capture.sources[i]);
    apply(sort, ordered, [(a, b) => a.source.sourceId < b.source.sourceId ? -1 : a.source.sourceId > b.source.sourceId ? 1 : 0]);
    for (let sourceIndex = 0; sourceIndex < ordered.length; sourceIndex++) {
        const entry = ordered[sourceIndex];
        const { source, snapshotHash } = entry;
        if (source.kind !== 'sqlite-db' || source.snapshotFormat !== 'harness-budget-sqlite-v1')
            continue;
        const schema = apply(map, readProfileSqliteSchema(owner, token, source.sourceId), [(row) => ({ ...row, sql: typeof row.sql === 'string' ? apply(trim, apply(replace, row.sql, [/\s+/g, ' ']), []) : row.sql })]);
        const digest = createHash('sha256').update(json(schema)).digest('hex');
        let layout;
        for (let i = 0; i < BUDGET_SOURCE_LAYOUTS.length; i++)
            if (BUDGET_SOURCE_LAYOUTS[i].schemaSha256 === digest) {
                layout = BUDGET_SOURCE_LAYOUTS[i];
                break;
            }
        if (!layout)
            throw Error('captured_harness_budget_schema');
        assertProfileSqliteIntegrity(owner, token, source.sourceId);
        const metadata = [...readProfileSqliteLosslessRows(owner, token, source.sourceId, 'budget:metadata')], actual = new Map();
        for (const row of metadata) {
            const key = row.record.key, value = row.record.value;
            if (key?.type !== 'text' || value?.type !== 'text' || apply(get, actual, [key.value]) !== undefined)
                throw Error('captured_harness_budget_metadata');
            apply(set, actual, [key.value, value]);
        }
        const required = { schemaVersion: layout.version, ...layout.profiles };
        for (const [key, value] of entries(required)) {
            const cell = apply(get, actual, [key]);
            if (cell?.type !== 'text' || cell.value !== value)
                throw Error('captured_harness_budget_metadata');
        }
        const counts = create(null);
        yield emit({ kind: 'source-start', sourceId: source.sourceId, snapshotHash, format: 'harness-budget-sqlite-v1' });
        for (let queryIndex = 0; queryIndex < layout.queries.length; queryIndex++) {
            const id = layout.queries[queryIndex], queryId = id, query = BUDGET_SOURCE_QUERIES[queryId];
            counts[id] = 0;
            for (const row of readProfileSqliteLosslessRows(owner, token, source.sourceId, queryId)) {
                counts[id]++;
                yield emit({ kind: 'row', sourceId: source.sourceId, table: query.table, rowid: row.rowid, record: row.record, references: [] });
            }
        }
        readProfileSourceCapture(owner, token);
        yield emit({ kind: 'source-end', sourceId: source.sourceId, counts });
        appendIntrinsic(sources, freezeCapturedData({ sourceId: source.sourceId, snapshotHash, counts }));
    }
    readProfileSourceCapture(owner, token);
    yield freezeCapturedData({ kind: 'complete', sources, digest: hash.digest('hex') });
}
