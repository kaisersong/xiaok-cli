/** Fixed columns captured from the original budget DDL and validated by its schema/graph readers. */
export declare const budgetColumns1: {
    readonly "budget:applied_operations": {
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
    readonly "budget:config": {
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
    readonly "budget:daily_budget": {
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
    readonly "budget:disabled_bindings": {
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
    readonly "budget:formal_trials": {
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
    readonly "budget:forward_steps": {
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
    readonly "budget:grants": {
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
    readonly "budget:intents": {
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
    readonly "budget:metadata": {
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
    readonly "budget:outbox": {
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
    readonly "budget:request_attempts": {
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
    readonly "budget:runs": {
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
    readonly "budget:dsh_budget_accounts": {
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
    readonly "budget:dsh_budget_attempts": {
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
    readonly "budget:dsh_budget_operations": {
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
    readonly "budget:dsh_budget_command_attestations": {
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
};
