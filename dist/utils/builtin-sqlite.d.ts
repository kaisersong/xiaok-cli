import { DatabaseSync, StatementSync, type DatabaseSyncOptions } from 'node:sqlite';
/** Store conveniences over the runtime's own SQLite. No addon or alternate driver. */
export interface Options {
    readonly?: boolean;
    fileMustExist?: boolean;
    timeout?: number;
    verbose?: null;
    nativeBinding?: null;
}
export interface RunResult {
    changes: number | bigint;
    lastInsertRowid: number | bigint;
}
type NativeBase = Omit<DatabaseSync, 'open' | 'prepare' | 'exec' | 'close' | 'function' | 'loadExtension'>;
declare const Base: {
    new (path: string, options?: DatabaseSyncOptions): NativeBase;
};
export declare class Statement<BindParameters extends unknown[] | {} = unknown[], Result = unknown> {
    #private;
    readonly database: Database;
    constructor(statement: StatementSync, database: Database);
    get source(): string;
    get reader(): boolean;
    run(...args: unknown[]): RunResult;
    get(...args: unknown[]): Result | undefined;
    all(...args: unknown[]): Result[];
    iterate(...args: unknown[]): IterableIterator<Result>;
    raw(enabled?: boolean): this;
    safeIntegers(enabled?: boolean): this;
    pluck(enabled?: boolean): this;
    bind(...args: unknown[]): this;
    columns(): ReturnType<StatementSync['columns']>;
}
export type Transaction<F extends (...args: any[]) => any> = F & {
    deferred: F;
    immediate: F;
    exclusive: F;
};
export declare class Database extends Base {
    readonly name: string;
    readonly readonly: boolean;
    readonly memory: boolean;
    constructor(path?: string, options?: Options);
    get open(): boolean;
    get inTransaction(): boolean;
    exec(sql: string): this;
    close(): this;
    prepare<BindParameters extends unknown[] | {} = unknown[], Result = unknown>(sql: string): Statement<BindParameters, Result>;
    pragma(source: string, options?: {
        simple?: boolean;
    }): any;
    transaction<F extends (...args: any[]) => any>(work: F): Transaction<F>;
    function(name: string, optionsOrFn: Record<string, unknown> | ((...args: any[]) => any), fn?: (...args: any[]) => any): this;
}
type Connection = Database;
type PreparedStatement<B extends unknown[] | {} = unknown[], R = unknown> = Statement<B, R>;
type OpenOptions = Options;
export declare namespace Database {
    type Database = Connection;
    type Statement<B extends unknown[] | {} = unknown[], R = unknown> = PreparedStatement<B, R>;
    type Options = OpenOptions;
}
export default Database;
