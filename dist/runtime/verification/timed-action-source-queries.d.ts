/** Fixed SQL columns only; query IDs never accept caller SQL. */
declare const queries: {
    readonly "timed:automation_store_metadata": {
        readonly table: "automation_store_metadata";
        readonly columns: readonly ["key", "value"];
    };
    readonly "timed:loop_timed_action_tombstones": {
        readonly table: "loop_timed_action_tombstones";
        readonly columns: readonly ["action_id", "deleted_at"];
    };
    readonly "timed:loop_timed_completion_receipts": {
        readonly table: "loop_timed_completion_receipts";
        readonly columns: readonly ["timed_run_id", "record_json", "record_hash"];
    };
    readonly "timed:scheduled_task_delivery_receipts": {
        readonly table: "scheduled_task_delivery_receipts";
        readonly columns: readonly ["run_id", "delivered_at", "event_json"];
    };
    readonly "timed:timed_action_runs": {
        readonly table: "timed_action_runs";
        readonly columns: readonly ["run_id", "action_id", "executor_kind", "status", "started_at", "finished_at", "runtime_task_id", "error", "decision_json", "delivery_tracked"];
    };
    readonly "timed:timed_actions": {
        readonly table: "timed_actions";
        readonly columns: readonly ["id", "title", "description", "trigger_kind", "trigger_json", "executor_kind", "executor_json", "policy_json", "status", "source", "owner_kind", "owner_id", "created_by_task_id", "next_due_at", "last_due_at", "run_count", "consecutive_failures", "locked_run_id", "locked_at", "last_runtime_task_id", "last_error", "created_at", "updated_at", "reviewed_at", "user_approved_auto"];
    };
};
export type TimedActionQueryId = keyof typeof queries;
export declare const TIMED_ACTION_QUERIES: Readonly<{
    readonly "timed:automation_store_metadata": {
        readonly table: "automation_store_metadata";
        readonly columns: readonly ["key", "value"];
    };
    readonly "timed:loop_timed_action_tombstones": {
        readonly table: "loop_timed_action_tombstones";
        readonly columns: readonly ["action_id", "deleted_at"];
    };
    readonly "timed:loop_timed_completion_receipts": {
        readonly table: "loop_timed_completion_receipts";
        readonly columns: readonly ["timed_run_id", "record_json", "record_hash"];
    };
    readonly "timed:scheduled_task_delivery_receipts": {
        readonly table: "scheduled_task_delivery_receipts";
        readonly columns: readonly ["run_id", "delivered_at", "event_json"];
    };
    readonly "timed:timed_action_runs": {
        readonly table: "timed_action_runs";
        readonly columns: readonly ["run_id", "action_id", "executor_kind", "status", "started_at", "finished_at", "runtime_task_id", "error", "decision_json", "delivery_tracked"];
    };
    readonly "timed:timed_actions": {
        readonly table: "timed_actions";
        readonly columns: readonly ["id", "title", "description", "trigger_kind", "trigger_json", "executor_kind", "executor_json", "policy_json", "status", "source", "owner_kind", "owner_id", "created_by_task_id", "next_due_at", "last_due_at", "run_count", "consecutive_failures", "locked_run_id", "locked_at", "last_runtime_task_id", "last_error", "created_at", "updated_at", "reviewed_at", "user_approved_auto"];
    };
}>;
export declare const TIMED_ACTION_COLUMNS: Readonly<{
    automation_store_metadata: {
        name: string;
        type: string;
        notnull: number;
        dflt_value: null;
        pk: number;
        hidden: number;
    }[];
    loop_timed_action_tombstones: {
        name: string;
        type: string;
        notnull: number;
        dflt_value: null;
        pk: number;
        hidden: number;
    }[];
    loop_timed_completion_receipts: {
        name: string;
        type: string;
        notnull: number;
        dflt_value: null;
        pk: number;
        hidden: number;
    }[];
    scheduled_task_delivery_receipts: {
        name: string;
        type: string;
        notnull: number;
        dflt_value: null;
        pk: number;
        hidden: number;
    }[];
    timed_action_runs: {
        name: string;
        type: string;
        notnull: number;
        dflt_value: null;
        pk: number;
        hidden: number;
    }[];
    timed_actions: ({
        name: string;
        type: string;
        notnull: number;
        dflt_value: null;
        pk: number;
        hidden: number;
    } | {
        name: string;
        type: string;
        notnull: number;
        dflt_value: string;
        pk: number;
        hidden: number;
    })[];
}>;
export declare const TIMED_ACTION_TABLES: readonly ("timed:automation_store_metadata" | "timed:loop_timed_action_tombstones" | "timed:loop_timed_completion_receipts" | "timed:scheduled_task_delivery_receipts" | "timed:timed_action_runs" | "timed:timed_actions")[];
export {};
