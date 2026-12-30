import { type DshARecord } from "./dsh-admission-data.js";
import { type GithubSourceTable, type GithubSourceStorageRow } from "./dsh-github-source-storage.js";
type R = DshARecord;
/** One inert parser shared by original writer reads and captured SQLite. A
 * successful parse says nothing about present Native/Source/budget authority. */
export declare function readDshAuthorityColdRow(table: string, raw: unknown): R;
/** Closed SQL projection, shared with row/cold validation. */
export declare function dshAuthorityColdIndices(table: string, b: R, row?: R): R;
export interface DshAuthorityColdSqlRow {
    readonly table: string;
    readonly row: Readonly<R>;
}
/** Validate the complete original A child snapshot. This does not construct
 * any opaque proof, command eligibility or restored authority. */
export declare function validateDshAuthorityColdGraph(rows: readonly DshAuthorityColdSqlRow[]): void;
export declare function dshGithubColdStorageRow(table: GithubSourceTable, row: R): GithubSourceStorageRow;
export {};
