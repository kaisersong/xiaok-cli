/** Original fixed consent/derived extension comparison data; not executable SQL. */
export declare const LOOP_DERIVED_SOURCE_SCHEMA: readonly [{
    readonly type: "index";
    readonly name: "sqlite_autoindex_assistant_calendar_memory_settings_1";
    readonly tbl_name: "assistant_calendar_memory_settings";
    readonly sql: null;
}, {
    readonly type: "index";
    readonly name: "sqlite_autoindex_assistant_derived_lineage_1";
    readonly tbl_name: "assistant_derived_lineage";
    readonly sql: null;
}, {
    readonly type: "index";
    readonly name: "sqlite_autoindex_assistant_derived_run_markers_1";
    readonly tbl_name: "assistant_derived_run_markers";
    readonly sql: null;
}, {
    readonly type: "table";
    readonly name: "assistant_calendar_memory_settings";
    readonly tbl_name: "assistant_calendar_memory_settings";
    readonly sql: "CREATE TABLE assistant_calendar_memory_settings(owner_id TEXT NOT NULL,profile_id TEXT NOT NULL,enabled INTEGER NOT NULL,revision INTEGER NOT NULL,PRIMARY KEY(owner_id,profile_id))";
}, {
    readonly type: "table";
    readonly name: "assistant_derived_run_markers";
    readonly tbl_name: "assistant_derived_run_markers";
    readonly sql: "CREATE TABLE assistant_derived_run_markers(run_id TEXT PRIMARY KEY,profile_id TEXT NOT NULL)";
}, {
    readonly type: "table";
    readonly name: "assistant_derived_lineage";
    readonly tbl_name: "assistant_derived_lineage";
    readonly sql: "CREATE TABLE assistant_derived_lineage(run_id TEXT PRIMARY KEY,profile_id TEXT NOT NULL,lineage_json TEXT NOT NULL)";
}];
export declare const LOOP_DERIVED_COLUMN_TYPES: Readonly<{
    readonly assistant_calendar_memory_settings: readonly [{
        readonly name: "owner_id";
        readonly type: "TEXT";
        readonly notnull: 1;
        readonly pk: 1;
    }, {
        readonly name: "profile_id";
        readonly type: "TEXT";
        readonly notnull: 1;
        readonly pk: 2;
    }, {
        readonly name: "enabled";
        readonly type: "INTEGER";
        readonly notnull: 1;
        readonly pk: 0;
    }, {
        readonly name: "revision";
        readonly type: "INTEGER";
        readonly notnull: 1;
        readonly pk: 0;
    }];
    readonly assistant_derived_run_markers: readonly [{
        readonly name: "run_id";
        readonly type: "TEXT";
        readonly notnull: 0;
        readonly pk: 1;
    }, {
        readonly name: "profile_id";
        readonly type: "TEXT";
        readonly notnull: 1;
        readonly pk: 0;
    }];
    readonly assistant_derived_lineage: readonly [{
        readonly name: "run_id";
        readonly type: "TEXT";
        readonly notnull: 0;
        readonly pk: 1;
    }, {
        readonly name: "profile_id";
        readonly type: "TEXT";
        readonly notnull: 1;
        readonly pk: 0;
    }, {
        readonly name: "lineage_json";
        readonly type: "TEXT";
        readonly notnull: 1;
        readonly pk: 0;
    }];
}>;
