import { type BrokerRoomTable } from './broker-room-source-schema.js';
import type { CapturedSqliteCell as Cell } from './source-sqlite-cell.js';
type Summary = Readonly<{
    sourceId: string;
    snapshotHash: string;
    counts: Readonly<Partial<Record<BrokerRoomTable, number>>>;
}>;
export type BrokerRoomSourceEvent = Readonly<{
    kind: 'source-start';
    sourceId: string;
    snapshotHash: string;
    format: 'broker-room-sqlite-v1';
    schemaVersion: 8 | 9;
}> | Readonly<{
    kind: 'row';
    sourceId: string;
    table: BrokerRoomTable;
    rowid: string;
    record: Readonly<Record<string, Cell>>;
    references: readonly never[];
}> | Readonly<{
    kind: 'source-end';
    sourceId: string;
    counts: Readonly<Partial<Record<BrokerRoomTable, number>>>;
}> | Readonly<{
    kind: 'complete';
    sources: readonly Summary[];
    digest: string;
}>;
/** Complete means every row in supplied original captures. No business grant,
 * discovery-completeness, old-FD terminal fate or canonical enrollment follows. */
export declare function iterateCapturedSQLiteBrokerRoomSources(owner: object, token: object): Generator<BrokerRoomSourceEvent, void, unknown>;
export {};
