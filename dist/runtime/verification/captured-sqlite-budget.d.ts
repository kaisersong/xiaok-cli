import type { CapturedSqliteCell as Cell } from './source-sqlite-cell.js';
type Counts = Readonly<Record<string, number>>;
export type BudgetSourceEvent = Readonly<{
    kind: 'source-start';
    sourceId: string;
    snapshotHash: string;
    format: 'harness-budget-sqlite-v1';
} | {
    kind: 'row';
    sourceId: string;
    table: string;
    rowid: string;
    record: Readonly<Record<string, Cell>>;
    references: readonly never[];
} | {
    kind: 'source-end';
    sourceId: string;
    counts: Counts;
} | {
    kind: 'complete';
    sources: readonly {
        sourceId: string;
        snapshotHash: string;
        counts: Counts;
    }[];
    digest: string;
}>;
/** Complete raw ledger/receipt enumeration of the supplied capture only. Every
 * cell remains an explicit unverified semantic gap; no balance or refund grant. */
export declare function iterateCapturedSQLiteBudgetSources(owner: object, token: object): Generator<BudgetSourceEvent, void, unknown>;
export {};
