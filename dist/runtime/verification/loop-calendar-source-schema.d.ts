/** Fixed two-table readonly-calendar extension. Comparison data, not SQL to execute. */
export declare const LOOP_CALENDAR_SOURCE_SCHEMA: readonly [{
    readonly type: "index";
    readonly name: "assistant_calendar_latest";
    readonly tbl_name: "assistant_calendar_generations";
    readonly sql: "CREATE INDEX assistant_calendar_latest ON assistant_calendar_generations(epoch,id DESC)";
}, {
    readonly type: "table";
    readonly name: "assistant_calendar_connection";
    readonly tbl_name: "assistant_calendar_connection";
    readonly sql: "CREATE TABLE assistant_calendar_connection(id INTEGER PRIMARY KEY CHECK(id=1),epoch INTEGER NOT NULL,enabled INTEGER NOT NULL,binary_path TEXT NOT NULL,account_hash TEXT NOT NULL)";
}, {
    readonly type: "table";
    readonly name: "assistant_calendar_generations";
    readonly tbl_name: "assistant_calendar_generations";
    readonly sql: "CREATE TABLE assistant_calendar_generations(id INTEGER PRIMARY KEY AUTOINCREMENT,epoch INTEGER NOT NULL,collected_at INTEGER NOT NULL,snapshot_json TEXT NOT NULL)";
}];
export declare const LOOP_CALENDAR_COLUMN_TYPES: Readonly<{
    readonly assistant_calendar_connection: readonly [{
        readonly name: "id";
        readonly type: "INTEGER";
        readonly notnull: 0;
        readonly pk: 1;
    }, {
        readonly name: "epoch";
        readonly type: "INTEGER";
        readonly notnull: 1;
        readonly pk: 0;
    }, {
        readonly name: "enabled";
        readonly type: "INTEGER";
        readonly notnull: 1;
        readonly pk: 0;
    }, {
        readonly name: "binary_path";
        readonly type: "TEXT";
        readonly notnull: 1;
        readonly pk: 0;
    }, {
        readonly name: "account_hash";
        readonly type: "TEXT";
        readonly notnull: 1;
        readonly pk: 0;
    }];
    readonly assistant_calendar_generations: readonly [{
        readonly name: "id";
        readonly type: "INTEGER";
        readonly notnull: 0;
        readonly pk: 1;
    }, {
        readonly name: "epoch";
        readonly type: "INTEGER";
        readonly notnull: 1;
        readonly pk: 0;
    }, {
        readonly name: "collected_at";
        readonly type: "INTEGER";
        readonly notnull: 1;
        readonly pk: 0;
    }, {
        readonly name: "snapshot_json";
        readonly type: "TEXT";
        readonly notnull: 1;
        readonly pk: 0;
    }];
}>;
