/** Fixed data from genuine LoopStore constructor census; no executable SQL or authority. */
export declare const LOOP_ASSISTANT_PRODUCT_SCHEMAS: Readonly<{
    assistantAnalysisSelection: {
        type: string;
        name: string;
        tbl_name: string;
        sql: string;
    }[];
    assistantAnalysisBudget: ({
        type: string;
        name: string;
        tbl_name: string;
        sql: null;
    } | {
        type: string;
        name: string;
        tbl_name: string;
        sql: string;
    })[];
    assistantQuality: ({
        type: string;
        name: string;
        tbl_name: string;
        sql: null;
    } | {
        type: string;
        name: string;
        tbl_name: string;
        sql: string;
    })[];
    assistantSources: ({
        type: string;
        name: string;
        tbl_name: string;
        sql: string;
    } | {
        type: string;
        name: string;
        tbl_name: string;
        sql: null;
    })[];
    assistantActions: ({
        type: string;
        name: string;
        tbl_name: string;
        sql: null;
    } | {
        type: string;
        name: string;
        tbl_name: string;
        sql: string;
    })[];
    assistantLaunch: ({
        type: string;
        name: string;
        tbl_name: string;
        sql: null;
    } | {
        type: string;
        name: string;
        tbl_name: string;
        sql: string;
    })[];
    assistantPeriodic: ({
        type: string;
        name: string;
        tbl_name: string;
        sql: null;
    } | {
        type: string;
        name: string;
        tbl_name: string;
        sql: string;
    })[];
}>;
export declare const LOOP_ASSISTANT_PRODUCT_COLUMNS: Readonly<{
    assistant_analysis_selection: {
        name: string;
        type: string;
        notnull: boolean;
    }[];
    assistant_analysis_clock: {
        name: string;
        type: string;
        notnull: boolean;
    }[];
    assistant_analysis_runs: {
        name: string;
        type: string;
        notnull: boolean;
    }[];
    assistant_analysis_attempts: {
        name: string;
        type: string;
        notnull: boolean;
    }[];
    assistant_quality_context: {
        name: string;
        type: string;
        notnull: boolean;
    }[];
    assistant_quality_state: {
        name: string;
        type: string;
        notnull: boolean;
    }[];
    assistant_quality_assessments: {
        name: string;
        type: string;
        notnull: boolean;
    }[];
    assistant_source_runs: {
        name: string;
        type: string;
        notnull: boolean;
    }[];
    assistant_action_proposals: {
        name: string;
        type: string;
        notnull: boolean;
    }[];
    assistant_launch_drafts: {
        name: string;
        type: string;
        notnull: boolean;
    }[];
    assistant_launch_operations: {
        name: string;
        type: string;
        notnull: boolean;
    }[];
    assistant_active_work_claims: {
        name: string;
        type: string;
        notnull: boolean;
    }[];
    assistant_launch_draft_links: {
        name: string;
        type: string;
        notnull: boolean;
    }[];
    assistant_launch_confirmation_history: {
        name: string;
        type: string;
        notnull: boolean;
    }[];
    assistant_launch_events: {
        name: string;
        type: string;
        notnull: boolean;
    }[];
    assistant_periodic_policy: {
        name: string;
        type: string;
        notnull: boolean;
    }[];
    assistant_digest_clock: {
        name: string;
        type: string;
        notnull: boolean;
    }[];
    assistant_digest_deliveries: {
        name: string;
        type: string;
        notnull: boolean;
    }[];
    assistant_notification_revision_ledger: {
        name: string;
        type: string;
        notnull: boolean;
    }[];
}>;
export declare const LOOP_ASSISTANT_PRODUCT_TABLES: readonly string[];
