/** Closed projections from actual constructor census; not caller SQL. */
export declare const ASSISTANT_PRODUCT_SESSION_QUERIES: {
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
};
