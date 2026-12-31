export declare const GROUP_METADATA_SESSION_QUERIES: Readonly<{
    readonly "groups:dsh_a_profile_migrations": {
        readonly table: "dsh_a_profile_migrations";
        readonly columns: readonly ["migration_id", "store_id", "from_version", "from_profile", "from_digest", "to_version", "to_profile", "to_digest", "ddl_hash", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_domains": {
        readonly table: "dsh_a_domains";
        readonly columns: readonly ["scope_id", "profile_id", "workspace_id", "principal_id", "budget_owner_id", "budget_account_id", "budget_unit_profile", "authority_id", "authority_epoch", "revision", "state", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_source_configurations": {
        readonly table: "dsh_a_source_configurations";
        readonly columns: readonly ["binding_id", "revision", "scope_id", "configuration_hash", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_source_configuration_heads": {
        readonly table: "dsh_a_source_configuration_heads";
        readonly columns: readonly ["binding_id", "revision", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_owner_domains": {
        readonly table: "dsh_a_owner_domains";
        readonly columns: readonly ["scope_id", "owner_domain", "owner_kind", "registration_ref", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_mandates": {
        readonly table: "dsh_a_mandates";
        readonly columns: readonly ["scope_id", "mandate_id", "mandate_revision", "source_binding_id", "content_hash", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_mandate_heads": {
        readonly table: "dsh_a_mandate_heads";
        readonly columns: readonly ["scope_id", "mandate_id", "revision", "mandate_revision", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_control_operations": {
        readonly table: "dsh_a_control_operations";
        readonly columns: readonly ["scope_id", "operation_id", "control_id", "scope_key", "record_kind", "axis_or_leaf", "target_epoch", "previous_revision", "canonical_hash", "domains_hash", "semantic_key", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_control_targets": {
        readonly table: "dsh_a_control_targets";
        readonly columns: readonly ["scope_id", "operation_id", "owner_domain", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_control_heads": {
        readonly table: "dsh_a_control_heads";
        readonly columns: readonly ["scope_id", "control_id", "scope_key", "record_kind", "axis_or_leaf", "epoch", "revision", "operation_id", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_control_domain_receipts": {
        readonly table: "dsh_a_control_domain_receipts";
        readonly columns: readonly ["scope_id", "operation_id", "owner_domain", "receipt_id", "receipt_hash", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_windows": {
        readonly table: "dsh_a_windows";
        readonly columns: readonly ["scope_id", "source_binding_id", "prefix_mode_hash", "window_id", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_assessment_attempts": {
        readonly table: "dsh_a_assessment_attempts";
        readonly columns: readonly ["scope_id", "input_id", "mandate_id", "assessment_version", "attempt_id", "proof_version", "mandate_revision", "previous_selection_revision", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_assessment_candidates": {
        readonly table: "dsh_a_assessment_candidates";
        readonly columns: readonly ["scope_id", "candidate_id", "attempt_id", "output_hash", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_assessments": {
        readonly table: "dsh_a_assessments";
        readonly columns: readonly ["scope_id", "assessment_id", "candidate_id", "attempt_id", "assessment_hash", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_selections": {
        readonly table: "dsh_a_selections";
        readonly columns: readonly ["scope_id", "input_id", "mandate_id", "assessment_version", "assessment_id", "previous_selection_hash", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_selection_heads": {
        readonly table: "dsh_a_selection_heads";
        readonly columns: readonly ["scope_id", "input_id", "mandate_id", "revision", "assessment_version", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_decisions": {
        readonly table: "dsh_a_decisions";
        readonly columns: readonly ["scope_id", "decision_id", "input_id", "mandate_id", "policy_version", "mandate_revision", "evaluated_snapshot_hash", "assessment_version", "supersedes_decision_id", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_work_bindings": {
        readonly table: "dsh_a_work_bindings";
        readonly columns: readonly ["scope_id", "binding_id", "source_binding_id", "stable_thread_key", "generation", "mandate_id", "revision", "transport_kind", "create_command_id", "canonical_initial_input_id", "canonical_manifest_hash", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_command_outbox": {
        readonly table: "dsh_a_command_outbox";
        readonly columns: readonly ["scope_id", "command_id", "binding_id", "input_id", "command_class", "operation_key", "attempt_hash", "semantic_hash", "decision_id", "target_domain", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_delivery_heads": {
        readonly table: "dsh_a_delivery_heads";
        readonly columns: readonly ["scope_id", "command_id", "revision", "fencing_token", "delivery_state", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_owner_receipts": {
        readonly table: "dsh_a_owner_receipts";
        readonly columns: readonly ["scope_id", "command_id", "receipt_id", "receipt_hash", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_source_control_receipts": {
        readonly table: "dsh_a_source_control_receipts";
        readonly columns: readonly ["scope_id", "input_id", "proof_version", "disposition", "command_id", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_shadow_results": {
        readonly table: "dsh_a_shadow_results";
        readonly columns: readonly ["scope_id", "input_id", "mandate_id", "policy_version", "mandate_revision", "evaluated_snapshot_hash", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_source_binding_revisions": {
        readonly table: "dsh_a_source_binding_revisions";
        readonly columns: readonly ["binding_id", "binding_revision", "source_key", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_control_delivery_heads": {
        readonly table: "dsh_a_control_delivery_heads";
        readonly columns: readonly ["scope_id", "operation_id", "owner_domain", "revision", "fencing_token", "delivery_state", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_source_setups": {
        readonly table: "dsh_a_source_setups";
        readonly columns: readonly ["setup_id", "scope_id", "revision", "configuration_hash", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_source_scans": {
        readonly table: "dsh_a_source_scans";
        readonly columns: readonly ["scan_id", "binding_id", "binding_revision", "read_set_id", "body_hash", "data_json", "logical_bytes"];
    };
    readonly "groups:dsh_a_source_reads": {
        readonly table: "dsh_a_source_reads";
        readonly columns: readonly ["attempt_id", "scan_id", "plan_hash", "body_hash", "data_json", "logical_bytes"];
    };
    readonly "groups:dsh_a_source_snapshots": {
        readonly table: "dsh_a_source_snapshots";
        readonly columns: readonly ["snapshot_id", "binding_id", "read_attempt_id", "entry_index", "role", "content_hash", "body_hash", "data_json", "logical_bytes"];
    };
    readonly "groups:dsh_a_source_read_sets": {
        readonly table: "dsh_a_source_read_sets";
        readonly columns: readonly ["read_set_id", "scan_id", "binding_id", "body_hash", "data_json", "logical_bytes"];
    };
    readonly "groups:dsh_a_source_content_checkpoints": {
        readonly table: "dsh_a_source_content_checkpoints";
        readonly columns: readonly ["binding_id", "revision", "scan_id", "read_set_id", "body_hash", "data_json", "logical_bytes"];
    };
    readonly "groups:dsh_a_budget_account_memberships": {
        readonly table: "dsh_a_budget_account_memberships";
        readonly columns: readonly ["scope_id", "account_id", "mandate_id", "owner_id", "unit_profile", "origin_digest", "data_json", "body_hash", "logical_bytes"];
    };
    readonly "groups:dsh_a_profile": {
        readonly table: "dsh_a_profile";
        readonly columns: readonly ["singleton", "profile", "digest", "store_id"];
    };
    readonly "groups:dsh_a_source_bindings": {
        readonly table: "dsh_a_source_bindings";
        readonly columns: readonly ["binding_id", "source_key", "revision", "data_json", "logical_bytes"];
    };
    readonly "groups:dsh_a_inbox": {
        readonly table: "dsh_a_inbox";
        readonly columns: readonly ["input_id", "input_key", "binding_id", "object_id", "data_json", "logical_bytes"];
    };
    readonly "groups:dsh_a_input_proofs": {
        readonly table: "dsh_a_input_proofs";
        readonly columns: readonly ["input_id", "proof_version", "proof_hash", "data_json", "logical_bytes"];
    };
    readonly "groups:dsh_a_object_heads": {
        readonly table: "dsh_a_object_heads";
        readonly columns: readonly ["object_id", "binding_id", "revision", "data_json", "logical_bytes"];
    };
    readonly "groups:activity_runs": {
        readonly table: "activity_runs";
        readonly columns: readonly ["run_id", "group_id", "data_json", "logical_bytes"];
    };
    readonly "groups:activity_members": {
        readonly table: "activity_members";
        readonly columns: readonly ["run_id", "member_id", "group_id", "data_json", "logical_bytes"];
    };
    readonly "groups:thread_bindings-v1-0": {
        readonly table: "thread_bindings";
        readonly columns: readonly ["thread_id", "profile_id", "workspace_id", "cwd", "active_group_id", "thread_revision"];
    };
    readonly "groups:thread_bindings-v1-1": {
        readonly table: "thread_bindings";
        readonly columns: readonly ["thread_id", "profile_id", "workspace_id", "cwd", "active_group_id", "thread_revision", "delete_state"];
    };
    readonly "groups:thread_bindings-v1-2": {
        readonly table: "thread_bindings";
        readonly columns: readonly ["thread_id", "profile_id", "workspace_id", "cwd", "active_group_id", "thread_revision", "delete_state", "delete_json"];
    };
    readonly "groups:agents": {
        readonly table: "agents";
        readonly columns: readonly ["group_id", "agent_id", "parent_id", "created_at", "data_json", "logical_bytes"];
    };
    readonly "groups:boot_owners": {
        readonly table: "boot_owners";
        readonly columns: readonly ["boot_id", "owner_pid", "state"];
    };
    readonly "groups:contents": {
        readonly table: "contents";
        readonly columns: readonly ["content_id", "group_id", "agent_id", "data_json", "logical_bytes"];
    };
    readonly "groups:events": {
        readonly table: "events";
        readonly columns: readonly ["group_id", "seq", "event_id", "agent_id", "data_json", "logical_bytes"];
    };
    readonly "groups:groups": {
        readonly table: "groups";
        readonly columns: readonly ["group_id", "thread_id", "boot_id", "historical_only", "created_at", "byte_usage", "data_json", "logical_bytes"];
    };
    readonly "groups:managed_resources": {
        readonly table: "managed_resources";
        readonly columns: readonly ["resource_id", "group_id", "agent_id", "data_json", "logical_bytes"];
    };
    readonly "groups:messages": {
        readonly table: "messages";
        readonly columns: readonly ["message_id", "group_id", "sender_kind", "sender_agent_id", "sender_actor_id", "receiver_id", "delivery_state", "claim_id", "turn_id", "created_at", "data_json", "logical_bytes"];
    };
    readonly "groups:operations": {
        readonly table: "operations";
        readonly columns: readonly ["group_id", "operation_id", "data_json", "logical_bytes"];
    };
    readonly "groups:root_turns": {
        readonly table: "root_turns";
        readonly columns: readonly ["source_task_id", "group_id", "preparation_id", "boot_id", "data_json", "logical_bytes"];
    };
    readonly "groups:thread_bindings": {
        readonly table: "thread_bindings";
        readonly columns: readonly ["thread_id", "profile_id", "workspace_id", "cwd", "active_group_id", "thread_revision", "delete_state", "delete_json", "pending_approval_count"];
    };
    readonly "groups:workspace_execution_authorizations": {
        readonly table: "workspace_execution_authorizations";
        readonly columns: readonly ["profile_id", "workspace_id", "permission_revision", "execution_allowed", "updated_at", "actor_id", "last_receipt_json"];
    };
}>;
