export declare const BUDGET_SOURCE_COLUMNS: Readonly<{
    "budget:dsh_budget_command_receipts": {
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
    "budget:dsh_budget_work_attempts": {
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
    "budget:dsh_budget_work_closures": {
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
    "budget:dsh_budget_work_heads": {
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
    "budget:dsh_budget_work_policies": {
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
    "budget:dsh_budget_work_reservations": {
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
    "budget:dsh_budget_source_accounts": {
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
    "budget:dsh_budget_source_attempts": {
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
    "budget:dsh_budget_source_identity_history": {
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
    "budget:dsh_budget_source_scans": {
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
    "budget:dsh_budget_attempts:conservative": {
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
    "budget:dsh_budget_cost_accounting_receipts": {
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
    "budget:dsh_budget_account_revisions": {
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
    "budget:dsh_budget_draft_usage_receipts": {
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
    "budget:dsh_budget_account_epochs": {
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
    "budget:dsh_budget_source_tenant_transitions": {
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
    "budget:applied_operations": {
        readonly table: "applied_operations";
        readonly columns: readonly [{
            readonly name: "id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "summary";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    "budget:config": {
        readonly table: "config";
        readonly columns: readonly [{
            readonly name: "id";
            readonly type: "INTEGER";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "body";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    "budget:daily_budget": {
        readonly table: "daily_budget";
        readonly columns: readonly [{
            readonly name: "day";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "usedTokens";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: "0";
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "reservedTokens";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: "0";
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "usedRequests";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: "0";
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "reservedRequests";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: "0";
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "guidanceUsed";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: "0";
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "guidanceReserved";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: "0";
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    "budget:disabled_bindings": {
        readonly table: "disabled_bindings";
        readonly columns: readonly [{
            readonly name: "hash";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }];
    };
    "budget:formal_trials": {
        readonly table: "formal_trials";
        readonly columns: readonly [{
            readonly name: "ownerId";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "manifestHash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "spent";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: "0";
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    "budget:forward_steps": {
        readonly table: "forward_steps";
        readonly columns: readonly [{
            readonly name: "id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "beforeMark";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "afterMark";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "activitySeq";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "consumed";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    "budget:grants": {
        readonly table: "grants";
        readonly columns: readonly [{
            readonly name: "runId";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "state";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "epoch";
            readonly type: "INTEGER";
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
        }];
    };
    "budget:intents": {
        readonly table: "intents";
        readonly columns: readonly [{
            readonly name: "id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "manifestId";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "runId";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    "budget:metadata": {
        readonly table: "metadata";
        readonly columns: readonly [{
            readonly name: "key";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "value";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    "budget:outbox": {
        readonly table: "outbox";
        readonly columns: readonly [{
            readonly name: "id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "body";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    "budget:request_attempts": {
        readonly table: "request_attempts";
        readonly columns: readonly [{
            readonly name: "id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "runId";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "stepId";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "bodyHash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "tokens";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "nonce";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "status";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "usage";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "preSend";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: "0";
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "sendStarted";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: "0";
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    "budget:runs": {
        readonly table: "runs";
        readonly columns: readonly [{
            readonly name: "id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "manifest";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "manifestHash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "bindingHash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "day";
            readonly type: "TEXT";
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
            readonly name: "status";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "remainingTokens";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "remainingRequests";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "reason";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    "budget:dsh_budget_accounts": {
        readonly table: "dsh_budget_accounts";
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
            readonly name: "tenant_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "mandate_id";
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
            readonly name: "authority_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "currency";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "scale";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "token_limit";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "cost_limit";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "spent_tokens";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: "0";
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "held_tokens";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: "0";
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "spent_cost";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: "0";
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "held_cost";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: "0";
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "revision";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "status";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "close_reason";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "valid_until";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    "budget:dsh_budget_attempts": {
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
            readonly name: "settlement_revision";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: "0";
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    "budget:dsh_budget_operations": {
        readonly table: "dsh_budget_operations";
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
            readonly name: "purpose";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "input_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "evidence_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "semantic_hash";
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
            readonly name: "work_id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "max_attempts";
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
            readonly name: "payload_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }];
    };
    "budget:dsh_budget_command_attestations": {
        readonly table: "dsh_budget_command_attestations";
        readonly columns: readonly [{
            readonly name: "attestation_id";
            readonly type: "TEXT";
            readonly notnull: 0;
            readonly dflt_value: null;
            readonly pk: 1;
            readonly hidden: 0;
        }, {
            readonly name: "reservation_id";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "operation_key";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "semantic_payload_hash";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "assessment_ref";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "purpose";
            readonly type: "TEXT";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "issuer_domain";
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
            readonly name: "owner_epoch";
            readonly type: "INTEGER";
            readonly notnull: 1;
            readonly dflt_value: null;
            readonly pk: 0;
            readonly hidden: 0;
        }, {
            readonly name: "valid_until";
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
        }];
    };
}>;
declare const queries: {
    readonly "budget:applied_operations": {
        readonly table: "applied_operations";
        readonly columns: readonly ["id", "summary"];
    };
    readonly "budget:config": {
        readonly table: "config";
        readonly columns: readonly ["id", "body"];
    };
    readonly "budget:daily_budget": {
        readonly table: "daily_budget";
        readonly columns: readonly ["day", "usedTokens", "reservedTokens", "usedRequests", "reservedRequests", "guidanceUsed", "guidanceReserved"];
    };
    readonly "budget:disabled_bindings": {
        readonly table: "disabled_bindings";
        readonly columns: readonly ["hash"];
    };
    readonly "budget:formal_trials": {
        readonly table: "formal_trials";
        readonly columns: readonly ["ownerId", "manifestHash", "spent"];
    };
    readonly "budget:forward_steps": {
        readonly table: "forward_steps";
        readonly columns: readonly ["id", "beforeMark", "afterMark", "activitySeq", "consumed"];
    };
    readonly "budget:grants": {
        readonly table: "grants";
        readonly columns: readonly ["runId", "state", "epoch", "generation"];
    };
    readonly "budget:intents": {
        readonly table: "intents";
        readonly columns: readonly ["id", "manifestId", "hash", "runId"];
    };
    readonly "budget:metadata": {
        readonly table: "metadata";
        readonly columns: readonly ["key", "value"];
    };
    readonly "budget:outbox": {
        readonly table: "outbox";
        readonly columns: readonly ["id", "body"];
    };
    readonly "budget:request_attempts": {
        readonly table: "request_attempts";
        readonly columns: readonly ["id", "runId", "stepId", "bodyHash", "tokens", "nonce", "status", "usage", "preSend", "sendStarted"];
    };
    readonly "budget:runs": {
        readonly table: "runs";
        readonly columns: readonly ["id", "manifest", "manifestHash", "bindingHash", "day", "deadline", "status", "remainingTokens", "remainingRequests", "reason"];
    };
    readonly "budget:dsh_budget_accounts": {
        readonly table: "dsh_budget_accounts";
        readonly columns: readonly ["account_id", "owner_id", "profile_id", "workspace_id", "tenant_id", "mandate_id", "mandate_revision", "authorization_epoch", "authority_hash", "currency", "scale", "token_limit", "cost_limit", "spent_tokens", "held_tokens", "spent_cost", "held_cost", "revision", "status", "close_reason", "valid_until"];
    };
    readonly "budget:dsh_budget_attempts": {
        readonly table: "dsh_budget_attempts";
        readonly columns: readonly ["account_id", "operation_key", "attempt_sequence", "attempt_id", "body_hash", "provider_id", "model_id", "model_profile_id", "pricing_hash", "max_input_tokens", "max_output_tokens", "max_tokens", "max_cost", "tool_rounds", "payload_hash", "state", "actual_tokens", "actual_cost", "usage_receipt_hash", "settlement_hash", "settlement_revision"];
    };
    readonly "budget:dsh_budget_operations": {
        readonly table: "dsh_budget_operations";
        readonly columns: readonly ["account_id", "operation_key", "purpose", "input_id", "evidence_hash", "semantic_hash", "thread_hash", "work_id", "max_attempts", "deadline", "payload_hash"];
    };
    readonly "budget:dsh_budget_command_attestations": {
        readonly table: "dsh_budget_command_attestations";
        readonly columns: readonly ["attestation_id", "reservation_id", "operation_key", "semantic_payload_hash", "assessment_ref", "purpose", "issuer_domain", "authority_hash", "owner_epoch", "valid_until", "payload_hash"];
    };
    readonly "budget:dsh_budget_command_receipts": {
        readonly table: "dsh_budget_command_receipts";
        readonly columns: readonly ["attestation_id", "result", "owner_work_id", "command_id", "receipt_json", "receipt_hash"];
    };
    readonly "budget:dsh_budget_work_attempts": {
        readonly table: "dsh_budget_work_attempts";
        readonly columns: readonly ["account_id", "operation_key", "attempt_sequence", "reservation_id", "work_sequence", "charged"];
    };
    readonly "budget:dsh_budget_work_closures": {
        readonly table: "dsh_budget_work_closures";
        readonly columns: readonly ["reservation_id", "closure_id", "receipt_json", "receipt_hash"];
    };
    readonly "budget:dsh_budget_work_heads": {
        readonly table: "dsh_budget_work_heads";
        readonly columns: readonly ["reservation_id", "revision", "state", "owner_work_id", "available_tokens", "available_cost", "held_tokens", "held_cost", "spent_tokens", "spent_cost", "released_tokens", "released_cost", "overrun_tokens", "overrun_cost", "next_sequence", "charged_requests", "closure_receipt_hash"];
    };
    readonly "budget:dsh_budget_work_policies": {
        readonly table: "dsh_budget_work_policies";
        readonly columns: readonly ["account_id", "max_active_works", "max_draft_requests", "authority_hash", "payload_hash"];
    };
    readonly "budget:dsh_budget_work_reservations": {
        readonly table: "dsh_budget_work_reservations";
        readonly columns: readonly ["reservation_id", "account_id", "binding_id", "generation", "scope_json", "scope_hash", "thread_json", "thread_hash", "initial_tokens", "initial_cost", "max_draft_requests", "deadline", "birth_hash"];
    };
    readonly "budget:dsh_budget_source_accounts": {
        readonly table: "dsh_budget_source_accounts";
        readonly columns: readonly ["account_id", "owner_id", "profile_id", "workspace_id", "source_key", "identity_kind", "identity_json", "identity_hash", "active_scan_id", "uncertain"];
    };
    readonly "budget:dsh_budget_source_attempts": {
        readonly table: "dsh_budget_source_attempts";
        readonly columns: readonly ["attempt_id", "scan_id", "request_sequence", "request_digest", "upper_bytes", "state", "request_sent", "actual_bytes", "settlement_json", "settlement_hash"];
    };
    readonly "budget:dsh_budget_source_identity_history": {
        readonly table: "dsh_budget_source_identity_history";
        readonly columns: readonly ["account_id", "revision", "identity_json", "identity_hash", "previous_hash", "owner_epoch"];
    };
    readonly "budget:dsh_budget_source_scans": {
        readonly table: "dsh_budget_source_scans";
        readonly columns: readonly ["scan_id", "account_id", "owner_epoch", "started_at", "deadline", "held_bytes", "spent_bytes", "spent_requests", "held_requests", "next_sequence", "uncertain"];
    };
    readonly "budget:dsh_budget_attempts:conservative": {
        readonly table: "dsh_budget_attempts";
        readonly columns: readonly ["account_id", "operation_key", "attempt_sequence", "attempt_id", "body_hash", "provider_id", "model_id", "model_profile_id", "pricing_hash", "max_input_tokens", "max_output_tokens", "max_tokens", "max_cost", "tool_rounds", "payload_hash", "state", "actual_tokens", "actual_cost", "usage_receipt_hash", "settlement_hash", "cost_basis", "settlement_revision"];
    };
    readonly "budget:dsh_budget_cost_accounting_receipts": {
        readonly table: "dsh_budget_cost_accounting_receipts";
        readonly columns: readonly ["account_id", "operation_key", "attempt_id", "attempt_sequence", "basis", "actual_tokens", "charged_cost_upper", "pricing_hash", "usage_receipt_hash", "settlement_revision", "settlement_hash"];
    };
    readonly "budget:dsh_budget_account_revisions": {
        readonly table: "dsh_budget_account_revisions";
        readonly columns: readonly ["account_id", "ordinal", "previous_mandate_revision", "next_mandate_revision", "previous_account_revision", "next_account_revision", "previous_config", "next_config", "spent_tokens", "spent_cost", "receipt_hash"];
    };
    readonly "budget:dsh_budget_draft_usage_receipts": {
        readonly table: "dsh_budget_draft_usage_receipts";
        readonly columns: readonly ["reservation_id", "operation_key", "account_id", "input_json", "input_hash", "proof_json", "proof_hash"];
    };
    readonly "budget:dsh_budget_account_epochs": {
        readonly table: "dsh_budget_account_epochs";
        readonly columns: readonly ["account_id", "ordinal", "kind", "owner_id", "authority_hash", "mandate_revision", "authorization_epoch", "account_revision", "revision_receipt_hash", "previous_hash", "receipt_hash"];
    };
    readonly "budget:dsh_budget_source_tenant_transitions": {
        readonly table: "dsh_budget_source_tenant_transitions";
        readonly columns: readonly ["account_id", "legacy_identity_json", "legacy_identity_hash", "legacy_source_key", "target_identity_json", "target_identity_hash", "target_source_key", "history_revision", "migration_at", "owner_epoch", "previous_active_scan_id", "receipt_hash"];
    };
};
export type BudgetQueryId = keyof typeof queries;
export declare const BUDGET_SOURCE_QUERIES: Readonly<{
    readonly "budget:applied_operations": {
        readonly table: "applied_operations";
        readonly columns: readonly ["id", "summary"];
    };
    readonly "budget:config": {
        readonly table: "config";
        readonly columns: readonly ["id", "body"];
    };
    readonly "budget:daily_budget": {
        readonly table: "daily_budget";
        readonly columns: readonly ["day", "usedTokens", "reservedTokens", "usedRequests", "reservedRequests", "guidanceUsed", "guidanceReserved"];
    };
    readonly "budget:disabled_bindings": {
        readonly table: "disabled_bindings";
        readonly columns: readonly ["hash"];
    };
    readonly "budget:formal_trials": {
        readonly table: "formal_trials";
        readonly columns: readonly ["ownerId", "manifestHash", "spent"];
    };
    readonly "budget:forward_steps": {
        readonly table: "forward_steps";
        readonly columns: readonly ["id", "beforeMark", "afterMark", "activitySeq", "consumed"];
    };
    readonly "budget:grants": {
        readonly table: "grants";
        readonly columns: readonly ["runId", "state", "epoch", "generation"];
    };
    readonly "budget:intents": {
        readonly table: "intents";
        readonly columns: readonly ["id", "manifestId", "hash", "runId"];
    };
    readonly "budget:metadata": {
        readonly table: "metadata";
        readonly columns: readonly ["key", "value"];
    };
    readonly "budget:outbox": {
        readonly table: "outbox";
        readonly columns: readonly ["id", "body"];
    };
    readonly "budget:request_attempts": {
        readonly table: "request_attempts";
        readonly columns: readonly ["id", "runId", "stepId", "bodyHash", "tokens", "nonce", "status", "usage", "preSend", "sendStarted"];
    };
    readonly "budget:runs": {
        readonly table: "runs";
        readonly columns: readonly ["id", "manifest", "manifestHash", "bindingHash", "day", "deadline", "status", "remainingTokens", "remainingRequests", "reason"];
    };
    readonly "budget:dsh_budget_accounts": {
        readonly table: "dsh_budget_accounts";
        readonly columns: readonly ["account_id", "owner_id", "profile_id", "workspace_id", "tenant_id", "mandate_id", "mandate_revision", "authorization_epoch", "authority_hash", "currency", "scale", "token_limit", "cost_limit", "spent_tokens", "held_tokens", "spent_cost", "held_cost", "revision", "status", "close_reason", "valid_until"];
    };
    readonly "budget:dsh_budget_attempts": {
        readonly table: "dsh_budget_attempts";
        readonly columns: readonly ["account_id", "operation_key", "attempt_sequence", "attempt_id", "body_hash", "provider_id", "model_id", "model_profile_id", "pricing_hash", "max_input_tokens", "max_output_tokens", "max_tokens", "max_cost", "tool_rounds", "payload_hash", "state", "actual_tokens", "actual_cost", "usage_receipt_hash", "settlement_hash", "settlement_revision"];
    };
    readonly "budget:dsh_budget_operations": {
        readonly table: "dsh_budget_operations";
        readonly columns: readonly ["account_id", "operation_key", "purpose", "input_id", "evidence_hash", "semantic_hash", "thread_hash", "work_id", "max_attempts", "deadline", "payload_hash"];
    };
    readonly "budget:dsh_budget_command_attestations": {
        readonly table: "dsh_budget_command_attestations";
        readonly columns: readonly ["attestation_id", "reservation_id", "operation_key", "semantic_payload_hash", "assessment_ref", "purpose", "issuer_domain", "authority_hash", "owner_epoch", "valid_until", "payload_hash"];
    };
    readonly "budget:dsh_budget_command_receipts": {
        readonly table: "dsh_budget_command_receipts";
        readonly columns: readonly ["attestation_id", "result", "owner_work_id", "command_id", "receipt_json", "receipt_hash"];
    };
    readonly "budget:dsh_budget_work_attempts": {
        readonly table: "dsh_budget_work_attempts";
        readonly columns: readonly ["account_id", "operation_key", "attempt_sequence", "reservation_id", "work_sequence", "charged"];
    };
    readonly "budget:dsh_budget_work_closures": {
        readonly table: "dsh_budget_work_closures";
        readonly columns: readonly ["reservation_id", "closure_id", "receipt_json", "receipt_hash"];
    };
    readonly "budget:dsh_budget_work_heads": {
        readonly table: "dsh_budget_work_heads";
        readonly columns: readonly ["reservation_id", "revision", "state", "owner_work_id", "available_tokens", "available_cost", "held_tokens", "held_cost", "spent_tokens", "spent_cost", "released_tokens", "released_cost", "overrun_tokens", "overrun_cost", "next_sequence", "charged_requests", "closure_receipt_hash"];
    };
    readonly "budget:dsh_budget_work_policies": {
        readonly table: "dsh_budget_work_policies";
        readonly columns: readonly ["account_id", "max_active_works", "max_draft_requests", "authority_hash", "payload_hash"];
    };
    readonly "budget:dsh_budget_work_reservations": {
        readonly table: "dsh_budget_work_reservations";
        readonly columns: readonly ["reservation_id", "account_id", "binding_id", "generation", "scope_json", "scope_hash", "thread_json", "thread_hash", "initial_tokens", "initial_cost", "max_draft_requests", "deadline", "birth_hash"];
    };
    readonly "budget:dsh_budget_source_accounts": {
        readonly table: "dsh_budget_source_accounts";
        readonly columns: readonly ["account_id", "owner_id", "profile_id", "workspace_id", "source_key", "identity_kind", "identity_json", "identity_hash", "active_scan_id", "uncertain"];
    };
    readonly "budget:dsh_budget_source_attempts": {
        readonly table: "dsh_budget_source_attempts";
        readonly columns: readonly ["attempt_id", "scan_id", "request_sequence", "request_digest", "upper_bytes", "state", "request_sent", "actual_bytes", "settlement_json", "settlement_hash"];
    };
    readonly "budget:dsh_budget_source_identity_history": {
        readonly table: "dsh_budget_source_identity_history";
        readonly columns: readonly ["account_id", "revision", "identity_json", "identity_hash", "previous_hash", "owner_epoch"];
    };
    readonly "budget:dsh_budget_source_scans": {
        readonly table: "dsh_budget_source_scans";
        readonly columns: readonly ["scan_id", "account_id", "owner_epoch", "started_at", "deadline", "held_bytes", "spent_bytes", "spent_requests", "held_requests", "next_sequence", "uncertain"];
    };
    readonly "budget:dsh_budget_attempts:conservative": {
        readonly table: "dsh_budget_attempts";
        readonly columns: readonly ["account_id", "operation_key", "attempt_sequence", "attempt_id", "body_hash", "provider_id", "model_id", "model_profile_id", "pricing_hash", "max_input_tokens", "max_output_tokens", "max_tokens", "max_cost", "tool_rounds", "payload_hash", "state", "actual_tokens", "actual_cost", "usage_receipt_hash", "settlement_hash", "cost_basis", "settlement_revision"];
    };
    readonly "budget:dsh_budget_cost_accounting_receipts": {
        readonly table: "dsh_budget_cost_accounting_receipts";
        readonly columns: readonly ["account_id", "operation_key", "attempt_id", "attempt_sequence", "basis", "actual_tokens", "charged_cost_upper", "pricing_hash", "usage_receipt_hash", "settlement_revision", "settlement_hash"];
    };
    readonly "budget:dsh_budget_account_revisions": {
        readonly table: "dsh_budget_account_revisions";
        readonly columns: readonly ["account_id", "ordinal", "previous_mandate_revision", "next_mandate_revision", "previous_account_revision", "next_account_revision", "previous_config", "next_config", "spent_tokens", "spent_cost", "receipt_hash"];
    };
    readonly "budget:dsh_budget_draft_usage_receipts": {
        readonly table: "dsh_budget_draft_usage_receipts";
        readonly columns: readonly ["reservation_id", "operation_key", "account_id", "input_json", "input_hash", "proof_json", "proof_hash"];
    };
    readonly "budget:dsh_budget_account_epochs": {
        readonly table: "dsh_budget_account_epochs";
        readonly columns: readonly ["account_id", "ordinal", "kind", "owner_id", "authority_hash", "mandate_revision", "authorization_epoch", "account_revision", "revision_receipt_hash", "previous_hash", "receipt_hash"];
    };
    readonly "budget:dsh_budget_source_tenant_transitions": {
        readonly table: "dsh_budget_source_tenant_transitions";
        readonly columns: readonly ["account_id", "legacy_identity_json", "legacy_identity_hash", "legacy_source_key", "target_identity_json", "target_identity_hash", "target_source_key", "history_revision", "migration_at", "owner_epoch", "previous_active_scan_id", "receipt_hash"];
    };
}>;
export {};
