export declare const METADATA_SESSION_QUERIES: Readonly<{
    readonly "codex-native:codex_native_sessions": {
        readonly table: "codex_native_sessions";
        readonly columns: readonly ["id", "owner", "native_id", "snapshot"];
    };
    readonly "codex-routes:settings": {
        readonly table: "settings";
        readonly columns: readonly ["key", "value"];
    };
    readonly "codex-routes:threads": {
        readonly table: "threads";
        readonly columns: readonly ["id", "native_id"];
    };
    readonly "codex-routes:routes": {
        readonly table: "routes";
        readonly columns: readonly ["task_id", "thread_id"];
    };
    readonly "loop:assistant_calendar_memory_settings": {
        readonly table: "assistant_calendar_memory_settings";
        readonly columns: readonly ["owner_id", "profile_id", "enabled", "revision"];
    };
    readonly "loop:assistant_derived_run_markers": {
        readonly table: "assistant_derived_run_markers";
        readonly columns: readonly ["run_id", "profile_id"];
    };
    readonly "loop:assistant_derived_lineage": {
        readonly table: "assistant_derived_lineage";
        readonly columns: readonly ["run_id", "profile_id", "lineage_json"];
    };
    readonly "loop:assistant_calendar_connection": {
        readonly table: "assistant_calendar_connection";
        readonly columns: readonly ["id", "epoch", "enabled", "binary_path", "account_hash"];
    };
    readonly "loop:assistant_calendar_generations": {
        readonly table: "assistant_calendar_generations";
        readonly columns: readonly ["id", "epoch", "collected_at", "snapshot_json"];
    };
    readonly "loop:sqlite_sequence": {
        readonly table: "sqlite_sequence";
        readonly columns: readonly ["name", "seq"];
    };
    readonly "loop:assistant_candidates": {
        readonly table: "assistant_candidates";
        readonly columns: readonly ["id", "run_id", "kind", "title", "content", "scope", "project_id", "confidence", "evidence_refs_json", "dedupe_key", "status", "target_kind", "target_id", "accepted_target_ref", "created_at", "decided_at"];
    };
    readonly "loop:assistant_profiles": {
        readonly table: "assistant_profiles";
        readonly columns: readonly ["id", "status", "locale", "time_zone", "evening_time", "morning_time", "workdays_json", "quiet_hours_json", "data_scopes_json", "created_at", "updated_at"];
    };
    readonly "loop:assistant_promotion_intents": {
        readonly table: "assistant_promotion_intents";
        readonly columns: readonly ["candidate_id", "revision", "record_json"];
    };
    readonly "loop:automation_store_metadata": {
        readonly table: "automation_store_metadata";
        readonly columns: readonly ["key", "value"];
    };
    readonly "loop:loop_artifact_exports": {
        readonly table: "loop_artifact_exports";
        readonly columns: readonly ["sequence", "id", "revision", "parent_device", "parent_inode", "temporary_name", "record_json", "record_hash"];
    };
    readonly "loop:loop_definitions": {
        readonly table: "loop_definitions";
        readonly columns: readonly ["id", "title", "description", "status", "origin", "active_run_id", "deleted_at", "delete_reason", "created_at", "updated_at"];
    };
    readonly "loop:loop_learned_constraints": {
        readonly table: "loop_learned_constraints";
        readonly columns: readonly ["id", "loop_id", "source", "rule", "source_run_id", "failure_kind", "failure_reason", "active", "hit_count", "consecutive_ineffective_count", "created_at", "updated_at", "last_hit_at", "superseded_by", "deactivation_reason", "extraction_context"];
    };
    readonly "loop:loop_native_attempts": {
        readonly table: "loop_native_attempts";
        readonly columns: readonly ["attempt_id", "candidate_id", "revision", "ordinal", "original_source", "binding_hash", "source_vector_hash", "configuration_revision", "definition_hash", "enrollment_request_id", "application_request_id", "phase", "created_at", "updated_at", "kind", "enrollment_source_attempt_id", "reauthorizes_attempt_id"];
    };
    readonly "loop:loop_producer_results": {
        readonly table: "loop_producer_results";
        readonly columns: readonly ["run_id", "revision", "body_json", "body_hash", "stage_id", "evidence_ids_json", "terminal_at"];
    };
    readonly "loop:loop_projection_generations": {
        readonly table: "loop_projection_generations";
        readonly columns: readonly ["run_id", "generation", "generation_hash", "record_json"];
    };
    readonly "loop:loop_projection_origins": {
        readonly table: "loop_projection_origins";
        readonly columns: readonly ["run_id", "origin_hash", "record_json"];
    };
    readonly "loop:loop_publication_attempts": {
        readonly table: "loop_publication_attempts";
        readonly columns: readonly ["attempt_id", "native_attempt_id", "candidate_id", "sequence", "revision", "record_json"];
    };
    readonly "loop:loop_publication_candidate_members": {
        readonly table: "loop_publication_candidate_members";
        readonly columns: readonly ["candidate_id", "assistant_candidate_id", "original_row_json"];
    };
    readonly "loop:loop_publication_candidates": {
        readonly table: "loop_publication_candidates";
        readonly columns: readonly ["candidate_id", "run_id", "stage_id", "subject_key", "revision", "binding_json", "binding_hash", "source_vector_hash", "publication_state", "created_at"];
    };
    readonly "loop:loop_publication_configs": {
        readonly table: "loop_publication_configs";
        readonly columns: readonly ["loop_id", "revision", "configuration_json", "created_at", "updated_at"];
    };
    readonly "loop:loop_run_publication_basis": {
        readonly table: "loop_run_publication_basis";
        readonly columns: readonly ["run_id", "basis_json", "basis_hash"];
    };
    readonly "loop:loop_runs": {
        readonly table: "loop_runs";
        readonly columns: readonly ["id", "loop_id", "status", "trigger_json", "evidence_ids_json", "started_at", "finished_at", "updated_at", "failure_kind", "message", "summary", "next_action_kind", "next_action_summary", "duration_ms", "logical_run_key"];
    };
    readonly "loop:loop_stage_execution_results": {
        readonly table: "loop_stage_execution_results";
        readonly columns: readonly ["stage_id", "run_id", "revision", "body_json", "body_hash", "task_snapshot_json", "task_snapshot_hash", "evidence_ids_json", "terminal_at"];
    };
    readonly "loop:loop_stages": {
        readonly table: "loop_stages";
        readonly columns: readonly ["id", "run_id", "loop_id", "stage_kind", "status", "started_at", "finished_at", "evidence_ids_json", "summary", "failure_kind", "message", "metadata_json", "created_at", "updated_at"];
    };
    readonly "loop:loop_verification_executions": {
        readonly table: "loop_verification_executions";
        readonly columns: readonly ["id", "session_record_id", "revision", "record_json"];
    };
    readonly "loop:loop_verification_sessions": {
        readonly table: "loop_verification_sessions";
        readonly columns: readonly ["id", "native_attempt_id", "candidate_id", "obligation_id", "session_id", "operation_id", "validation_invocation_id", "enrollment_request_id", "phase", "revision", "created_at", "updated_at"];
    };
    readonly "loop:user_loop_templates": {
        readonly table: "user_loop_templates";
        readonly columns: readonly ["loop_id", "kind", "prompt", "output_directory", "output_file_name", "schedule_action_id", "schedule_enabled", "schedule_trigger_json", "auto_run_approved", "contract_json", "contract_schema_version", "created_at", "updated_at"];
    };
    readonly "completion:completion_evidence": {
        readonly table: "completion_evidence";
        readonly columns: readonly ["id", "schema_version", "owner_kind", "owner_id", "kind", "summary", "uri", "metadata_json", "created_at", "orphaned_at"];
    };
    readonly "completion:completion_expectations": {
        readonly table: "completion_expectations";
        readonly columns: readonly ["id", "schema_version", "owner_kind", "owner_id", "expected_kinds_json", "source", "confidence", "metadata_json", "created_at", "updated_at"];
    };
    readonly "completion:completion_records": {
        readonly table: "completion_records";
        readonly columns: readonly ["id", "owner_kind", "owner_id", "status", "ok", "failure_kind", "message", "expectation_id", "evidence_ids_json", "created_at"];
    };
    readonly "artifactScanner:evidence_anomalies": {
        readonly table: "evidence_anomalies";
        readonly columns: readonly ["id", "loop_id", "owner_kind", "owner_id", "kind", "status", "first_seen_at", "last_seen_at", "last_resolved_at", "seen_count", "ignored_until", "message", "evidence_ids_json", "metadata_json"];
    };
    readonly "healthScanner:evidence_anomalies": {
        readonly table: "evidence_anomalies";
        readonly columns: readonly ["id", "loop_id", "owner_kind", "owner_id", "kind", "status", "first_seen_at", "last_seen_at", "last_resolved_at", "seen_count", "ignored_until", "message", "evidence_ids_json", "metadata_json"];
    };
    readonly "goal:goal_completion_intents": {
        readonly table: "goal_completion_intents";
        readonly columns: readonly ["intent_id", "goal_id", "epoch", "turn_id", "revision", "intent_json"];
    };
    readonly "goal:goal_events": {
        readonly table: "goal_events";
        readonly columns: readonly ["event_id", "session_id", "goal_id", "revision", "event_json", "recorded_at"];
    };
    readonly "goal:goal_evidence": {
        readonly table: "goal_evidence";
        readonly columns: readonly ["evidence_id", "goal_id", "epoch", "goal_turn_id", "evidence_json", "recorded_at"];
    };
    readonly "goal:goal_publication_attempts": {
        readonly table: "goal_publication_attempts";
        readonly columns: readonly ["attempt_id", "intent_id", "goal_id", "sequence", "revision", "attempt_json"];
    };
    readonly "goal:goal_sessions": {
        readonly table: "goal_sessions";
        readonly columns: readonly ["session_id", "current_goal_id", "updated_at"];
    };
    readonly "goal:goal_thread_context_tasks": {
        readonly table: "goal_thread_context_tasks";
        readonly columns: readonly ["context_id", "goal_id", "thread_id", "task_id", "ordinal", "recorded_at"];
    };
    readonly "goal:goal_thread_tasks": {
        readonly table: "goal_thread_tasks";
        readonly columns: readonly ["binding_id", "goal_id", "epoch", "goal_turn_id", "thread_id", "task_id", "origin", "ordinal", "attached_at"];
    };
    readonly "goal:goal_turns": {
        readonly table: "goal_turns";
        readonly columns: readonly ["goal_id", "epoch", "turn_id", "turn_json", "recorded_at"];
    };
    readonly "goal:goals": {
        readonly table: "goals";
        readonly columns: readonly ["goal_id", "session_id", "revision", "epoch", "state_json", "created_at", "updated_at"];
    };
    readonly "session:session_messages": {
        readonly table: "session_messages";
        readonly columns: readonly ["message_id", "session_id", "message_index", "role", "content_json", "text_content"];
    };
    readonly "session:session_meta": {
        readonly table: "session_meta";
        readonly columns: readonly ["key", "value"];
    };
    readonly "session:session_migrations": {
        readonly table: "session_migrations";
        readonly columns: readonly ["session_id", "marker_json"];
    };
    readonly "session:sessions": {
        readonly table: "sessions";
        readonly columns: readonly ["session_id", "cwd", "model", "created_at", "updated_at", "forked_from_session_id", "lineage_json", "usage_json", "compactions_json", "prompt_snapshot_id", "memory_refs_json", "approval_refs_json", "background_job_refs_json", "semantic_compaction_json", "compound_operations_json", "store_revision", "history_digest", "execution_protected", "intent_delegation_json", "skill_eval_json", "skill_execution_json", "protected_observation_closure_json"];
    };
    readonly "session:session_messages_fts": {
        readonly table: "session_messages_fts";
        readonly columns: readonly ["rowid", "session_id", "message_index", "text_content"];
    };
    readonly "session:sqlite_sequence": {
        readonly table: "sqlite_sequence";
        readonly columns: readonly ["name", "seq"];
    };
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
    readonly "loop:assistant_analysis_selection": {
        readonly table: "assistant_analysis_selection";
        readonly columns: readonly ["singleton", "revision", "model_id"];
    };
    readonly "loop:assistant_analysis_clock": {
        readonly table: "assistant_analysis_clock";
        readonly columns: readonly ["id", "logical_now"];
    };
    readonly "loop:assistant_analysis_runs": {
        readonly table: "assistant_analysis_runs";
        readonly columns: readonly ["attempt_id", "run_id"];
    };
    readonly "loop:assistant_analysis_attempts": {
        readonly table: "assistant_analysis_attempts";
        readonly columns: readonly ["attempt_id", "occurrence_id", "logical_at", "payload_json"];
    };
    readonly "loop:assistant_quality_context": {
        readonly table: "assistant_quality_context";
        readonly columns: readonly ["singleton", "payload_json"];
    };
    readonly "loop:assistant_quality_state": {
        readonly table: "assistant_quality_state";
        readonly columns: readonly ["singleton", "generation", "reimport_id"];
    };
    readonly "loop:assistant_quality_assessments": {
        readonly table: "assistant_quality_assessments";
        readonly columns: readonly ["assessment_id", "payload_json"];
    };
    readonly "loop:assistant_source_runs": {
        readonly table: "assistant_source_runs";
        readonly columns: readonly ["run_id", "profile_id", "collected_at", "analysis_status", "payload_json"];
    };
    readonly "loop:assistant_action_proposals": {
        readonly table: "assistant_action_proposals";
        readonly columns: readonly ["proposal_id", "profile_id", "work_identity", "revision", "payload_json"];
    };
    readonly "loop:assistant_launch_drafts": {
        readonly table: "assistant_launch_drafts";
        readonly columns: readonly ["id", "proposal_id", "payload_json"];
    };
    readonly "loop:assistant_launch_operations": {
        readonly table: "assistant_launch_operations";
        readonly columns: readonly ["id", "draft_id", "proposal_id", "state", "payload_json"];
    };
    readonly "loop:assistant_active_work_claims": {
        readonly table: "assistant_active_work_claims";
        readonly columns: readonly ["work_identity", "operation_id"];
    };
    readonly "loop:assistant_launch_draft_links": {
        readonly table: "assistant_launch_draft_links";
        readonly columns: readonly ["draft_id", "operation_id"];
    };
    readonly "loop:assistant_launch_confirmation_history": {
        readonly table: "assistant_launch_confirmation_history";
        readonly columns: readonly ["sequence", "operation_id", "payload_json"];
    };
    readonly "loop:assistant_launch_events": {
        readonly table: "assistant_launch_events";
        readonly columns: readonly ["sequence", "operation_id", "code", "digest", "observed_at"];
    };
    readonly "loop:assistant_periodic_policy": {
        readonly table: "assistant_periodic_policy";
        readonly columns: readonly ["profile_id", "revision", "payload_json"];
    };
    readonly "loop:assistant_digest_clock": {
        readonly table: "assistant_digest_clock";
        readonly columns: readonly ["id", "logical_now"];
    };
    readonly "loop:assistant_digest_deliveries": {
        readonly table: "assistant_digest_deliveries";
        readonly columns: readonly ["id", "source_run_id", "committed_at", "policy_revision", "envelope_json", "scope_hash", "dispatch_state", "receipt_json"];
    };
    readonly "loop:assistant_notification_revision_ledger": {
        readonly table: "assistant_notification_revision_ledger";
        readonly columns: readonly ["work_identity", "notifiable_revision", "delivery_id"];
    };
}>;
export type MetadataSessionQueryId = keyof typeof METADATA_SESSION_QUERIES;
