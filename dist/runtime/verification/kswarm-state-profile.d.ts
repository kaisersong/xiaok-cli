import type { CapturedSqliteCell } from './source-sqlite-cell.js';
type SchemaRow = Readonly<{
    type: string;
    name: string;
    tbl_name: string;
    sql: string | null;
}>;
/** Reads the original reserved metadata and builds only the fixed expected
 * schema. All other metadata bytes still flow through the lossless collector. */
export declare function expectedKSwarmStateSchema(base: readonly SchemaRow[], rows: Iterable<{
    record: Readonly<Record<string, CapturedSqliteCell>>;
}>): readonly SchemaRow[];
export {};
