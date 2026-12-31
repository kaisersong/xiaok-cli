/** Fixed columns captured from the original budget DDL and validated by its schema/graph readers. */
export declare const budgetColumns2: {
    readonly "budget:dsh_budget_command_receipts": {
        readonly table: "dsh_budget_command_receipts";
        readonly columns: readonly [{
            readonly name: "attestation_id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "result";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "owner_work_id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "command_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "receipt_json";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "receipt_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    readonly "budget:dsh_budget_work_attempts": {
        readonly table: "dsh_budget_work_attempts";
        readonly columns: readonly [{
            readonly name: "account_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "operation_key";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 2;
            readonly hidden: 0;
        }, {
            readonly name: "attempt_sequence";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 3;
            readonly hidden: 0;
        }, {
            readonly name: "reservation_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "work_sequence";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "charged";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    readonly "budget:dsh_budget_work_closures": {
        readonly table: "dsh_budget_work_closures";
        readonly columns: readonly [{
            readonly name: "reservation_id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "closure_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "receipt_json";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "receipt_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    readonly "budget:dsh_budget_work_heads": {
        readonly table: "dsh_budget_work_heads";
        readonly columns: readonly [{
            readonly name: "reservation_id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "revision";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "state";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "owner_work_id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "available_tokens";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "available_cost";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "held_tokens";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "held_cost";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "spent_tokens";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "spent_cost";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "released_tokens";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "released_cost";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "overrun_tokens";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "overrun_cost";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "next_sequence";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "charged_requests";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "closure_receipt_hash";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    readonly "budget:dsh_budget_work_policies": {
        readonly table: "dsh_budget_work_policies";
        readonly columns: readonly [{
            readonly name: "account_id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "max_active_works";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "max_draft_requests";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "authority_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "payload_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    readonly "budget:dsh_budget_work_reservations": {
        readonly table: "dsh_budget_work_reservations";
        readonly columns: readonly [{
            readonly name: "reservation_id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "account_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "binding_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "generation";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "scope_json";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "scope_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "thread_json";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "thread_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "initial_tokens";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "initial_cost";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "max_draft_requests";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "deadline";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "birth_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    readonly "budget:dsh_budget_source_accounts": {
        readonly table: "dsh_budget_source_accounts";
        readonly columns: readonly [{
            readonly name: "account_id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "owner_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "profile_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "workspace_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "source_key";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "identity_kind";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "identity_json";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "identity_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "active_scan_id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "uncertain";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    readonly "budget:dsh_budget_source_attempts": {
        readonly table: "dsh_budget_source_attempts";
        readonly columns: readonly [{
            readonly name: "attempt_id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "scan_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "request_sequence";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "request_digest";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "upper_bytes";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "state";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "request_sent";
            readonly type: "INTEGER";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "actual_bytes";
            readonly type: "INTEGER";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "settlement_json";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "settlement_hash";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    readonly "budget:dsh_budget_source_identity_history": {
        readonly table: "dsh_budget_source_identity_history";
        readonly columns: readonly [{
            readonly name: "account_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "revision";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 2;
            readonly hidden: 0;
        }, {
            readonly name: "identity_json";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "identity_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "previous_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "owner_epoch";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    readonly "budget:dsh_budget_source_scans": {
        readonly table: "dsh_budget_source_scans";
        readonly columns: readonly [{
            readonly name: "scan_id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "account_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "owner_epoch";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "started_at";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "deadline";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "held_bytes";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "spent_bytes";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "spent_requests";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "held_requests";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "next_sequence";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "uncertain";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    readonly "budget:dsh_budget_attempts:conservative": {
        readonly table: "dsh_budget_attempts";
        readonly columns: readonly [{
            readonly name: "account_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "operation_key";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 2;
            readonly hidden: 0;
        }, {
            readonly name: "attempt_sequence";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 3;
            readonly hidden: 0;
        }, {
            readonly name: "attempt_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "body_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "provider_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "model_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "model_profile_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "pricing_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "max_input_tokens";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "max_output_tokens";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "max_tokens";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "max_cost";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "tool_rounds";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "payload_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "state";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "actual_tokens";
            readonly type: "INTEGER";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "actual_cost";
            readonly type: "INTEGER";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "usage_receipt_hash";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "settlement_hash";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "cost_basis";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: "'actual'";
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "settlement_revision";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: "0";
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    readonly "budget:dsh_budget_cost_accounting_receipts": {
        readonly table: "dsh_budget_cost_accounting_receipts";
        readonly columns: readonly [{
            readonly name: "account_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "operation_key";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 2;
            readonly hidden: 0;
        }, {
            readonly name: "attempt_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "attempt_sequence";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 3;
            readonly hidden: 0;
        }, {
            readonly name: "basis";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "actual_tokens";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "charged_cost_upper";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "pricing_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "usage_receipt_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "settlement_revision";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "settlement_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    readonly "budget:dsh_budget_account_revisions": {
        readonly table: "dsh_budget_account_revisions";
        readonly columns: readonly [{
            readonly name: "account_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "ordinal";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 2;
            readonly hidden: 0;
        }, {
            readonly name: "previous_mandate_revision";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "next_mandate_revision";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "previous_account_revision";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "next_account_revision";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "previous_config";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "next_config";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "spent_tokens";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "spent_cost";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "receipt_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    readonly "budget:dsh_budget_draft_usage_receipts": {
        readonly table: "dsh_budget_draft_usage_receipts";
        readonly columns: readonly [{
            readonly name: "reservation_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "operation_key";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 2;
            readonly hidden: 0;
        }, {
            readonly name: "account_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "input_json";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "input_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "proof_json";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "proof_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    readonly "budget:dsh_budget_account_epochs": {
        readonly table: "dsh_budget_account_epochs";
        readonly columns: readonly [{
            readonly name: "account_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "ordinal";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 2;
            readonly hidden: 0;
        }, {
            readonly name: "kind";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "owner_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "authority_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "mandate_revision";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "authorization_epoch";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "account_revision";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "revision_receipt_hash";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "previous_hash";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "receipt_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    readonly "budget:dsh_budget_source_tenant_transitions": {
        readonly table: "dsh_budget_source_tenant_transitions";
        readonly columns: readonly [{
            readonly name: "account_id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "legacy_identity_json";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "legacy_identity_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "legacy_source_key";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "target_identity_json";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "target_identity_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "target_source_key";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "history_revision";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "migration_at";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "owner_epoch";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "previous_active_scan_id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "receipt_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
};
