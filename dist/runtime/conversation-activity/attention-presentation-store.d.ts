import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod/v3';
import { type WorkAttention } from './attention-projector.js';
export declare const ATTENTION_PRESENTATION_SQL = "\nCREATE TABLE IF NOT EXISTS activity_attention_namespaces(\n profile_id TEXT NOT NULL,workspace_id TEXT NOT NULL,anchor_id TEXT NOT NULL,incarnation TEXT NOT NULL UNIQUE,\n PRIMARY KEY(profile_id,workspace_id,anchor_id));\nCREATE TABLE IF NOT EXISTS activity_attention_heads(\n profile_id TEXT NOT NULL,workspace_id TEXT NOT NULL,anchor_id TEXT NOT NULL,\n incarnation TEXT NOT NULL UNIQUE,version INTEGER NOT NULL CHECK(typeof(version)='integer' AND version>=1 AND version<=9007199254740991),\n source_digest TEXT NOT NULL,membership_digest TEXT NOT NULL,body_digest TEXT NOT NULL,\n dismissed_version INTEGER NOT NULL CHECK(dismissed_version=0 OR dismissed_version=version),\n PRIMARY KEY(profile_id,workspace_id,anchor_id),\n FOREIGN KEY(profile_id,workspace_id,anchor_id) REFERENCES activity_attention_namespaces(profile_id,workspace_id,anchor_id));\nCREATE TABLE IF NOT EXISTS activity_attention_bodies(\n profile_id TEXT NOT NULL,workspace_id TEXT NOT NULL,anchor_id TEXT NOT NULL,data_json TEXT NOT NULL,\n PRIMARY KEY(profile_id,workspace_id,anchor_id),\n FOREIGN KEY(profile_id,workspace_id,anchor_id) REFERENCES activity_attention_heads(profile_id,workspace_id,anchor_id));\nCREATE INDEX IF NOT EXISTS activity_attention_membership ON work_watches(profile_id,\n json_extract(data_json,'$.origin.workspaceId'),json_extract(data_json,'$.source'),json_extract(data_json,'$.logicalSourceId'),\n json_extract(data_json,'$.sourceDataEpoch'),json_extract(data_json,'$.workId'),COALESCE(json_extract(data_json,'$.runId'),''));\nCREATE TRIGGER IF NOT EXISTS activity_attention_namespace_delete BEFORE DELETE ON activity_attention_namespaces\n BEGIN SELECT RAISE(ABORT,'attention_namespace_immutable'); END;\nCREATE TRIGGER IF NOT EXISTS activity_attention_namespace_update BEFORE UPDATE ON activity_attention_namespaces\n BEGIN SELECT RAISE(ABORT,'attention_namespace_immutable'); END;\nCREATE TRIGGER IF NOT EXISTS activity_attention_namespace_insert BEFORE INSERT ON activity_attention_namespaces\n WHEN EXISTS(SELECT 1 FROM activity_attention_namespaces WHERE (profile_id=NEW.profile_id AND workspace_id=NEW.workspace_id AND anchor_id=NEW.anchor_id) OR incarnation=NEW.incarnation)\n BEGIN SELECT RAISE(ABORT,'attention_namespace_immutable'); END;\nCREATE TRIGGER IF NOT EXISTS activity_attention_head_delete BEFORE DELETE ON activity_attention_heads\n BEGIN SELECT RAISE(ABORT,'attention_head_immutable'); END;\nCREATE TRIGGER IF NOT EXISTS activity_attention_head_insert BEFORE INSERT ON activity_attention_heads\n WHEN EXISTS(SELECT 1 FROM activity_attention_heads WHERE (profile_id=NEW.profile_id AND workspace_id=NEW.workspace_id AND anchor_id=NEW.anchor_id) OR incarnation=NEW.incarnation)\n BEGIN SELECT RAISE(ABORT,'attention_head_immutable'); END;\nCREATE TRIGGER IF NOT EXISTS activity_attention_head_update BEFORE UPDATE ON activity_attention_heads\n WHEN NEW.profile_id IS NOT OLD.profile_id OR NEW.workspace_id IS NOT OLD.workspace_id OR NEW.anchor_id IS NOT OLD.anchor_id\n OR NEW.incarnation IS NOT OLD.incarnation\n OR NOT ((NEW.version=OLD.version AND NEW.source_digest=OLD.source_digest AND NEW.dismissed_version>=OLD.dismissed_version)\n OR (NEW.version=OLD.version+1 AND NEW.source_digest IS NOT OLD.source_digest AND NEW.dismissed_version=0))\n BEGIN SELECT RAISE(ABORT,'attention_head_immutable'); END;\n";
declare const rebuildSchema: z.ZodObject<{
    expectedMembershipDigest: z.ZodString;
    expectedProjectionVersion: z.ZodNumber;
    expectedPresentationIncarnation: z.ZodNullable<z.ZodString>;
    sourceFacts: z.ZodArray<z.ZodEffects<z.ZodObject<{
        profile: z.ZodEnum<["dsh", "ordinary", "activity"]>;
        schemaVersion: z.ZodNumber;
        factId: z.ZodString;
        revision: z.ZodNumber;
        reasonCode: z.ZodString;
        evidenceRefs: z.ZodArray<z.ZodString, "many">;
        controlKind: z.ZodOptional<z.ZodEnum<["revoke", "actor_provenance", "policy_change", "mandate_revision", "stop", "mode_change", "input_invalidation", "egress_policy_change"]>>;
        axis: z.ZodOptional<z.ZodEnum<["authorization", "mode", "egress"]>>;
        narrowing: z.ZodOptional<z.ZodBoolean>;
    }, "strict", z.ZodTypeAny, {
        schemaVersion: number;
        revision: number;
        profile: "ordinary" | "activity" | "dsh";
        reasonCode: string;
        evidenceRefs: string[];
        factId: string;
        axis?: "mode" | "egress" | "authorization" | undefined;
        narrowing?: boolean | undefined;
        controlKind?: "stop" | "mandate_revision" | "revoke" | "actor_provenance" | "policy_change" | "mode_change" | "input_invalidation" | "egress_policy_change" | undefined;
    }, {
        schemaVersion: number;
        revision: number;
        profile: "ordinary" | "activity" | "dsh";
        reasonCode: string;
        evidenceRefs: string[];
        factId: string;
        axis?: "mode" | "egress" | "authorization" | undefined;
        narrowing?: boolean | undefined;
        controlKind?: "stop" | "mandate_revision" | "revoke" | "actor_provenance" | "policy_change" | "mode_change" | "input_invalidation" | "egress_policy_change" | undefined;
    }>, {
        schemaVersion: number;
        revision: number;
        profile: "ordinary" | "activity" | "dsh";
        reasonCode: string;
        evidenceRefs: string[];
        factId: string;
        axis?: "mode" | "egress" | "authorization" | undefined;
        narrowing?: boolean | undefined;
        controlKind?: "stop" | "mandate_revision" | "revoke" | "actor_provenance" | "policy_change" | "mode_change" | "input_invalidation" | "egress_policy_change" | undefined;
    }, {
        schemaVersion: number;
        revision: number;
        profile: "ordinary" | "activity" | "dsh";
        reasonCode: string;
        evidenceRefs: string[];
        factId: string;
        axis?: "mode" | "egress" | "authorization" | undefined;
        narrowing?: boolean | undefined;
        controlKind?: "stop" | "mandate_revision" | "revoke" | "actor_provenance" | "policy_change" | "mode_change" | "input_invalidation" | "egress_policy_change" | undefined;
    }>, "many">;
    questions: z.ZodArray<z.ZodEffects<z.ZodObject<{
        questionRef: z.ZodString;
        ownerKind: z.ZodEnum<["mcp", "task_host", "room"]>;
        answerApiRef: z.ZodEnum<["mcpAnswer", "answerQuestion", "answerRoomQuestion"]>;
        sourceRevision: z.ZodNumber;
        permissionRef: z.ZodString;
    }, "strict", z.ZodTypeAny, {
        ownerKind: "room" | "mcp" | "task_host";
        sourceRevision: number;
        questionRef: string;
        answerApiRef: "mcpAnswer" | "answerQuestion" | "answerRoomQuestion";
        permissionRef: string;
    }, {
        ownerKind: "room" | "mcp" | "task_host";
        sourceRevision: number;
        questionRef: string;
        answerApiRef: "mcpAnswer" | "answerQuestion" | "answerRoomQuestion";
        permissionRef: string;
    }>, {
        ownerKind: "room" | "mcp" | "task_host";
        sourceRevision: number;
        questionRef: string;
        answerApiRef: "mcpAnswer" | "answerQuestion" | "answerRoomQuestion";
        permissionRef: string;
    }, {
        ownerKind: "room" | "mcp" | "task_host";
        sourceRevision: number;
        questionRef: string;
        answerApiRef: "mcpAnswer" | "answerQuestion" | "answerRoomQuestion";
        permissionRef: string;
    }>, "many">;
    deliveryStage: z.ZodEnum<["none", "ready_for_acceptance", "ready_to_deliver", "draft_ready"]>;
}, "strict", z.ZodTypeAny, {
    sourceFacts: {
        schemaVersion: number;
        revision: number;
        profile: "ordinary" | "activity" | "dsh";
        reasonCode: string;
        evidenceRefs: string[];
        factId: string;
        axis?: "mode" | "egress" | "authorization" | undefined;
        narrowing?: boolean | undefined;
        controlKind?: "stop" | "mandate_revision" | "revoke" | "actor_provenance" | "policy_change" | "mode_change" | "input_invalidation" | "egress_policy_change" | undefined;
    }[];
    questions: {
        ownerKind: "room" | "mcp" | "task_host";
        sourceRevision: number;
        questionRef: string;
        answerApiRef: "mcpAnswer" | "answerQuestion" | "answerRoomQuestion";
        permissionRef: string;
    }[];
    deliveryStage: "none" | "draft_ready" | "ready_to_deliver" | "ready_for_acceptance";
    expectedMembershipDigest: string;
    expectedProjectionVersion: number;
    expectedPresentationIncarnation: string | null;
}, {
    sourceFacts: {
        schemaVersion: number;
        revision: number;
        profile: "ordinary" | "activity" | "dsh";
        reasonCode: string;
        evidenceRefs: string[];
        factId: string;
        axis?: "mode" | "egress" | "authorization" | undefined;
        narrowing?: boolean | undefined;
        controlKind?: "stop" | "mandate_revision" | "revoke" | "actor_provenance" | "policy_change" | "mode_change" | "input_invalidation" | "egress_policy_change" | undefined;
    }[];
    questions: {
        ownerKind: "room" | "mcp" | "task_host";
        sourceRevision: number;
        questionRef: string;
        answerApiRef: "mcpAnswer" | "answerQuestion" | "answerRoomQuestion";
        permissionRef: string;
    }[];
    deliveryStage: "none" | "draft_ready" | "ready_to_deliver" | "ready_for_acceptance";
    expectedMembershipDigest: string;
    expectedProjectionVersion: number;
    expectedPresentationIncarnation: string | null;
}>;
export type AttentionPresentationRebuild = z.infer<typeof rebuildSchema>;
declare const finalizeSchema: z.ZodObject<{
    expectedMembershipDigest: z.ZodString;
    expectedProjectionVersion: z.ZodNumber;
    expectedPresentationIncarnation: z.ZodNullable<z.ZodString>;
    inventories: z.ZodArray<z.ZodUnion<[z.ZodEffects<z.ZodObject<{
        watchId: z.ZodString;
        readerIncarnation: z.ZodString;
        taskStatus: z.ZodEnum<["working", "input_required", "completed", "failed", "cancelled"]>;
        businessOutcome: z.ZodEnum<["unknown", "success", "error", "cancelled"]>;
        questions: z.ZodArray<z.ZodObject<{
            inputId: z.ZodString;
            expectedDigest: z.ZodString;
        }, "strict", z.ZodTypeAny, {
            inputId: string;
            expectedDigest: string;
        }, {
            inputId: string;
            expectedDigest: string;
        }>, "many">;
    }, "strict", z.ZodTypeAny, {
        questions: {
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        readerIncarnation: string;
        taskStatus: "completed" | "failed" | "cancelled" | "working" | "input_required";
        businessOutcome: "error" | "unknown" | "cancelled" | "success";
    }, {
        questions: {
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        readerIncarnation: string;
        taskStatus: "completed" | "failed" | "cancelled" | "working" | "input_required";
        businessOutcome: "error" | "unknown" | "cancelled" | "success";
    }>, {
        questions: {
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        readerIncarnation: string;
        taskStatus: "completed" | "failed" | "cancelled" | "working" | "input_required";
        businessOutcome: "error" | "unknown" | "cancelled" | "success";
    }, {
        questions: {
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        readerIncarnation: string;
        taskStatus: "completed" | "failed" | "cancelled" | "working" | "input_required";
        businessOutcome: "error" | "unknown" | "cancelled" | "success";
    }>, z.ZodEffects<z.ZodObject<{
        enrollmentIncarnation: z.ZodString;
        bindingDigest: z.ZodString;
        reference: z.ZodObject<{
            sourceKind: z.ZodLiteral<"codex_native_approval">;
            taskId: z.ZodString;
            taskSessionId: z.ZodString;
            executionThreadId: z.ZodString;
            nativeSessionId: z.ZodString;
            nativeThreadId: z.ZodString;
            nativeTurnId: z.ZodString;
            nativeGeneration: z.ZodNumber;
            nativeIncarnation: z.ZodString;
        }, "strict", z.ZodTypeAny, {
            taskSessionId: string;
            nativeIncarnation: string;
            nativeSessionId: string;
            nativeThreadId: string;
            nativeTurnId: string;
            taskId: string;
            sourceKind: "codex_native_approval";
            executionThreadId: string;
            nativeGeneration: number;
        }, {
            taskSessionId: string;
            nativeIncarnation: string;
            nativeSessionId: string;
            nativeThreadId: string;
            nativeTurnId: string;
            taskId: string;
            sourceKind: "codex_native_approval";
            executionThreadId: string;
            nativeGeneration: number;
        }>;
        coverage: z.ZodLiteral<"native_approvals_exclusive_execution_v1">;
        inventoryRevision: z.ZodNumber;
        inventoryDigest: z.ZodString;
        questions: z.ZodArray<z.ZodObject<{
            inputId: z.ZodString;
            expectedDigest: z.ZodString;
            requestDigest: z.ZodString;
        }, "strict", z.ZodTypeAny, {
            requestDigest: string;
            inputId: string;
            expectedDigest: string;
        }, {
            requestDigest: string;
            inputId: string;
            expectedDigest: string;
        }>, "many">;
    } & {
        sourceKind: z.ZodLiteral<"codex_native_approval">;
        watchId: z.ZodString;
        readerIncarnation: z.ZodString;
        taskStatus: z.ZodEnum<["working", "input_required"]>;
        businessOutcome: z.ZodLiteral<"unknown">;
    }, "strict", z.ZodTypeAny, {
        reference: {
            taskSessionId: string;
            nativeIncarnation: string;
            nativeSessionId: string;
            nativeThreadId: string;
            nativeTurnId: string;
            taskId: string;
            sourceKind: "codex_native_approval";
            executionThreadId: string;
            nativeGeneration: number;
        };
        sourceKind: "codex_native_approval";
        bindingDigest: string;
        inventoryDigest: string;
        questions: {
            requestDigest: string;
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        enrollmentIncarnation: string;
        coverage: "native_approvals_exclusive_execution_v1";
        inventoryRevision: number;
        readerIncarnation: string;
        taskStatus: "working" | "input_required";
        businessOutcome: "unknown";
    }, {
        reference: {
            taskSessionId: string;
            nativeIncarnation: string;
            nativeSessionId: string;
            nativeThreadId: string;
            nativeTurnId: string;
            taskId: string;
            sourceKind: "codex_native_approval";
            executionThreadId: string;
            nativeGeneration: number;
        };
        sourceKind: "codex_native_approval";
        bindingDigest: string;
        inventoryDigest: string;
        questions: {
            requestDigest: string;
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        enrollmentIncarnation: string;
        coverage: "native_approvals_exclusive_execution_v1";
        inventoryRevision: number;
        readerIncarnation: string;
        taskStatus: "working" | "input_required";
        businessOutcome: "unknown";
    }>, {
        reference: {
            taskSessionId: string;
            nativeIncarnation: string;
            nativeSessionId: string;
            nativeThreadId: string;
            nativeTurnId: string;
            taskId: string;
            sourceKind: "codex_native_approval";
            executionThreadId: string;
            nativeGeneration: number;
        };
        sourceKind: "codex_native_approval";
        bindingDigest: string;
        inventoryDigest: string;
        questions: {
            requestDigest: string;
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        enrollmentIncarnation: string;
        coverage: "native_approvals_exclusive_execution_v1";
        inventoryRevision: number;
        readerIncarnation: string;
        taskStatus: "working" | "input_required";
        businessOutcome: "unknown";
    }, {
        reference: {
            taskSessionId: string;
            nativeIncarnation: string;
            nativeSessionId: string;
            nativeThreadId: string;
            nativeTurnId: string;
            taskId: string;
            sourceKind: "codex_native_approval";
            executionThreadId: string;
            nativeGeneration: number;
        };
        sourceKind: "codex_native_approval";
        bindingDigest: string;
        inventoryDigest: string;
        questions: {
            requestDigest: string;
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        enrollmentIncarnation: string;
        coverage: "native_approvals_exclusive_execution_v1";
        inventoryRevision: number;
        readerIncarnation: string;
        taskStatus: "working" | "input_required";
        businessOutcome: "unknown";
    }>]>, "many">;
    dismiss: z.ZodOptional<z.ZodObject<{
        expectedProjectionVersion: z.ZodNumber;
        expectedPresentationIncarnation: z.ZodString;
    }, "strict", z.ZodTypeAny, {
        expectedProjectionVersion: number;
        expectedPresentationIncarnation: string;
    }, {
        expectedProjectionVersion: number;
        expectedPresentationIncarnation: string;
    }>>;
}, "strict", z.ZodTypeAny, {
    expectedMembershipDigest: string;
    expectedProjectionVersion: number;
    expectedPresentationIncarnation: string | null;
    inventories: ({
        reference: {
            taskSessionId: string;
            nativeIncarnation: string;
            nativeSessionId: string;
            nativeThreadId: string;
            nativeTurnId: string;
            taskId: string;
            sourceKind: "codex_native_approval";
            executionThreadId: string;
            nativeGeneration: number;
        };
        sourceKind: "codex_native_approval";
        bindingDigest: string;
        inventoryDigest: string;
        questions: {
            requestDigest: string;
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        enrollmentIncarnation: string;
        coverage: "native_approvals_exclusive_execution_v1";
        inventoryRevision: number;
        readerIncarnation: string;
        taskStatus: "working" | "input_required";
        businessOutcome: "unknown";
    } | {
        questions: {
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        readerIncarnation: string;
        taskStatus: "completed" | "failed" | "cancelled" | "working" | "input_required";
        businessOutcome: "error" | "unknown" | "cancelled" | "success";
    })[];
    dismiss?: {
        expectedProjectionVersion: number;
        expectedPresentationIncarnation: string;
    } | undefined;
}, {
    expectedMembershipDigest: string;
    expectedProjectionVersion: number;
    expectedPresentationIncarnation: string | null;
    inventories: ({
        reference: {
            taskSessionId: string;
            nativeIncarnation: string;
            nativeSessionId: string;
            nativeThreadId: string;
            nativeTurnId: string;
            taskId: string;
            sourceKind: "codex_native_approval";
            executionThreadId: string;
            nativeGeneration: number;
        };
        sourceKind: "codex_native_approval";
        bindingDigest: string;
        inventoryDigest: string;
        questions: {
            requestDigest: string;
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        enrollmentIncarnation: string;
        coverage: "native_approvals_exclusive_execution_v1";
        inventoryRevision: number;
        readerIncarnation: string;
        taskStatus: "working" | "input_required";
        businessOutcome: "unknown";
    } | {
        questions: {
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        readerIncarnation: string;
        taskStatus: "completed" | "failed" | "cancelled" | "working" | "input_required";
        businessOutcome: "error" | "unknown" | "cancelled" | "success";
    })[];
    dismiss?: {
        expectedProjectionVersion: number;
        expectedPresentationIncarnation: string;
    } | undefined;
}>;
export type AttentionReadFinalization = z.infer<typeof finalizeSchema>;
declare const projectFinalizeSchema: z.ZodObject<Omit<{
    expectedMembershipDigest: z.ZodString;
    expectedProjectionVersion: z.ZodNumber;
    expectedPresentationIncarnation: z.ZodNullable<z.ZodString>;
    inventories: z.ZodArray<z.ZodUnion<[z.ZodEffects<z.ZodObject<{
        watchId: z.ZodString;
        readerIncarnation: z.ZodString;
        taskStatus: z.ZodEnum<["working", "input_required", "completed", "failed", "cancelled"]>;
        businessOutcome: z.ZodEnum<["unknown", "success", "error", "cancelled"]>;
        questions: z.ZodArray<z.ZodObject<{
            inputId: z.ZodString;
            expectedDigest: z.ZodString;
        }, "strict", z.ZodTypeAny, {
            inputId: string;
            expectedDigest: string;
        }, {
            inputId: string;
            expectedDigest: string;
        }>, "many">;
    }, "strict", z.ZodTypeAny, {
        questions: {
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        readerIncarnation: string;
        taskStatus: "completed" | "failed" | "cancelled" | "working" | "input_required";
        businessOutcome: "error" | "unknown" | "cancelled" | "success";
    }, {
        questions: {
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        readerIncarnation: string;
        taskStatus: "completed" | "failed" | "cancelled" | "working" | "input_required";
        businessOutcome: "error" | "unknown" | "cancelled" | "success";
    }>, {
        questions: {
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        readerIncarnation: string;
        taskStatus: "completed" | "failed" | "cancelled" | "working" | "input_required";
        businessOutcome: "error" | "unknown" | "cancelled" | "success";
    }, {
        questions: {
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        readerIncarnation: string;
        taskStatus: "completed" | "failed" | "cancelled" | "working" | "input_required";
        businessOutcome: "error" | "unknown" | "cancelled" | "success";
    }>, z.ZodEffects<z.ZodObject<{
        enrollmentIncarnation: z.ZodString;
        bindingDigest: z.ZodString;
        reference: z.ZodObject<{
            sourceKind: z.ZodLiteral<"codex_native_approval">;
            taskId: z.ZodString;
            taskSessionId: z.ZodString;
            executionThreadId: z.ZodString;
            nativeSessionId: z.ZodString;
            nativeThreadId: z.ZodString;
            nativeTurnId: z.ZodString;
            nativeGeneration: z.ZodNumber;
            nativeIncarnation: z.ZodString;
        }, "strict", z.ZodTypeAny, {
            taskSessionId: string;
            nativeIncarnation: string;
            nativeSessionId: string;
            nativeThreadId: string;
            nativeTurnId: string;
            taskId: string;
            sourceKind: "codex_native_approval";
            executionThreadId: string;
            nativeGeneration: number;
        }, {
            taskSessionId: string;
            nativeIncarnation: string;
            nativeSessionId: string;
            nativeThreadId: string;
            nativeTurnId: string;
            taskId: string;
            sourceKind: "codex_native_approval";
            executionThreadId: string;
            nativeGeneration: number;
        }>;
        coverage: z.ZodLiteral<"native_approvals_exclusive_execution_v1">;
        inventoryRevision: z.ZodNumber;
        inventoryDigest: z.ZodString;
        questions: z.ZodArray<z.ZodObject<{
            inputId: z.ZodString;
            expectedDigest: z.ZodString;
            requestDigest: z.ZodString;
        }, "strict", z.ZodTypeAny, {
            requestDigest: string;
            inputId: string;
            expectedDigest: string;
        }, {
            requestDigest: string;
            inputId: string;
            expectedDigest: string;
        }>, "many">;
    } & {
        sourceKind: z.ZodLiteral<"codex_native_approval">;
        watchId: z.ZodString;
        readerIncarnation: z.ZodString;
        taskStatus: z.ZodEnum<["working", "input_required"]>;
        businessOutcome: z.ZodLiteral<"unknown">;
    }, "strict", z.ZodTypeAny, {
        reference: {
            taskSessionId: string;
            nativeIncarnation: string;
            nativeSessionId: string;
            nativeThreadId: string;
            nativeTurnId: string;
            taskId: string;
            sourceKind: "codex_native_approval";
            executionThreadId: string;
            nativeGeneration: number;
        };
        sourceKind: "codex_native_approval";
        bindingDigest: string;
        inventoryDigest: string;
        questions: {
            requestDigest: string;
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        enrollmentIncarnation: string;
        coverage: "native_approvals_exclusive_execution_v1";
        inventoryRevision: number;
        readerIncarnation: string;
        taskStatus: "working" | "input_required";
        businessOutcome: "unknown";
    }, {
        reference: {
            taskSessionId: string;
            nativeIncarnation: string;
            nativeSessionId: string;
            nativeThreadId: string;
            nativeTurnId: string;
            taskId: string;
            sourceKind: "codex_native_approval";
            executionThreadId: string;
            nativeGeneration: number;
        };
        sourceKind: "codex_native_approval";
        bindingDigest: string;
        inventoryDigest: string;
        questions: {
            requestDigest: string;
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        enrollmentIncarnation: string;
        coverage: "native_approvals_exclusive_execution_v1";
        inventoryRevision: number;
        readerIncarnation: string;
        taskStatus: "working" | "input_required";
        businessOutcome: "unknown";
    }>, {
        reference: {
            taskSessionId: string;
            nativeIncarnation: string;
            nativeSessionId: string;
            nativeThreadId: string;
            nativeTurnId: string;
            taskId: string;
            sourceKind: "codex_native_approval";
            executionThreadId: string;
            nativeGeneration: number;
        };
        sourceKind: "codex_native_approval";
        bindingDigest: string;
        inventoryDigest: string;
        questions: {
            requestDigest: string;
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        enrollmentIncarnation: string;
        coverage: "native_approvals_exclusive_execution_v1";
        inventoryRevision: number;
        readerIncarnation: string;
        taskStatus: "working" | "input_required";
        businessOutcome: "unknown";
    }, {
        reference: {
            taskSessionId: string;
            nativeIncarnation: string;
            nativeSessionId: string;
            nativeThreadId: string;
            nativeTurnId: string;
            taskId: string;
            sourceKind: "codex_native_approval";
            executionThreadId: string;
            nativeGeneration: number;
        };
        sourceKind: "codex_native_approval";
        bindingDigest: string;
        inventoryDigest: string;
        questions: {
            requestDigest: string;
            inputId: string;
            expectedDigest: string;
        }[];
        watchId: string;
        enrollmentIncarnation: string;
        coverage: "native_approvals_exclusive_execution_v1";
        inventoryRevision: number;
        readerIncarnation: string;
        taskStatus: "working" | "input_required";
        businessOutcome: "unknown";
    }>]>, "many">;
    dismiss: z.ZodOptional<z.ZodObject<{
        expectedProjectionVersion: z.ZodNumber;
        expectedPresentationIncarnation: z.ZodString;
    }, "strict", z.ZodTypeAny, {
        expectedProjectionVersion: number;
        expectedPresentationIncarnation: string;
    }, {
        expectedProjectionVersion: number;
        expectedPresentationIncarnation: string;
    }>>;
}, "inventories"> & {
    demandId: z.ZodString;
}, "strict", z.ZodTypeAny, {
    expectedMembershipDigest: string;
    expectedProjectionVersion: number;
    expectedPresentationIncarnation: string | null;
    demandId: string;
    dismiss?: {
        expectedProjectionVersion: number;
        expectedPresentationIncarnation: string;
    } | undefined;
}, {
    expectedMembershipDigest: string;
    expectedProjectionVersion: number;
    expectedPresentationIncarnation: string | null;
    demandId: string;
    dismiss?: {
        expectedProjectionVersion: number;
        expectedPresentationIncarnation: string;
    } | undefined;
}>;
export type ProjectAttentionFinalization = Omit<z.infer<typeof projectFinalizeSchema>, 'demandId'>;
export interface AttentionPresentationSnapshot {
    anchorFactId: string;
    presentationIncarnation: string;
    projectionVersion: number;
    dismissed: boolean;
    presentation: WorkAttention | null;
}
/** The only transaction callback is the original store's private primitive. */
export declare function createAttentionPresentationStore(db: DatabaseSync, transaction: <T>(action: () => T) => T): Readonly<{
    captureRead(watchId: string): {
        watch: {
            status: "active" | "stopped";
            policyRevision: number;
            operationId: string;
            origin: {
                profileId: string;
                actorId: string;
                workspaceId: string;
                threadId: string;
            };
            source: "kswarm" | "mcp" | "task_host" | "agent_group";
            generation: number;
            workId: string;
            logicalSourceId: string;
            sourceDataEpoch: string;
            watchId: string;
            preference: "normal" | "critical_only" | "quiet";
            nextReportDueAt: number;
            runId?: string | undefined;
            actualExecutionThreadId?: string | undefined;
        };
        projection: {
            revision: number;
            evidenceRefs: string[];
            executionState: "running" | "completed" | "blocked" | "failed" | "cancelled" | "accepted" | "queued" | "input_required";
            freshness: "unavailable" | "stale" | "fresh" | "reconnecting";
            watchId: string;
            businessOutcome: "error" | "unknown" | "cancelled" | "success";
            sourceSequence: number;
            lastProgressAt: number | null;
            lastHeartbeatAt: number | null;
            lastReportAt: number | null;
            summary?: string | undefined;
            errorCode?: string | undefined;
        };
        members: {
            watch: {
                status: "active" | "stopped";
                policyRevision: number;
                operationId: string;
                origin: {
                    profileId: string;
                    actorId: string;
                    workspaceId: string;
                    threadId: string;
                };
                source: "kswarm" | "mcp" | "task_host" | "agent_group";
                generation: number;
                workId: string;
                logicalSourceId: string;
                sourceDataEpoch: string;
                watchId: string;
                preference: "normal" | "critical_only" | "quiet";
                nextReportDueAt: number;
                runId?: string | undefined;
                actualExecutionThreadId?: string | undefined;
            };
            sourceRevision: number;
            projectionDigest: string;
            deleted: number;
        }[];
        membershipDigest: string;
        projectionVersion: number;
        presentationIncarnation: string | null;
    };
    sourceSnapshot(watchId: string): {
        membershipDigest: string;
        sourceRevision: number;
        projectionVersion: number;
        presentationIncarnation: string | null;
    };
    read(watchId: string): AttentionPresentationSnapshot | null;
    readHead(watchId: string): {
        version: number;
        profile_id: string;
        incarnation: string;
        workspace_id: string;
        anchor_id: string;
        source_digest: string;
        membership_digest: string;
        body_digest: string;
        dismissed_version: number;
    } | null;
    rebuild(watchId: string, raw: AttentionPresentationRebuild): AttentionPresentationSnapshot;
    dismiss(watchId: string, expectedVersion: number, expectedIncarnation: string): AttentionPresentationSnapshot;
    finalizeProjectRead(watchId: string, raw: z.infer<typeof projectFinalizeSchema>): {
        view: {
            watch: {
                status: "active" | "stopped";
                policyRevision: number;
                operationId: string;
                origin: {
                    profileId: string;
                    actorId: string;
                    workspaceId: string;
                    threadId: string;
                };
                source: "kswarm" | "mcp" | "task_host" | "agent_group";
                generation: number;
                workId: string;
                logicalSourceId: string;
                sourceDataEpoch: string;
                watchId: string;
                preference: "normal" | "critical_only" | "quiet";
                nextReportDueAt: number;
                runId?: string | undefined;
                actualExecutionThreadId?: string | undefined;
            };
            projection: {
                revision: number;
                evidenceRefs: string[];
                executionState: "running" | "completed" | "blocked" | "failed" | "cancelled" | "accepted" | "queued" | "input_required";
                freshness: "unavailable" | "stale" | "fresh" | "reconnecting";
                watchId: string;
                businessOutcome: "error" | "unknown" | "cancelled" | "success";
                sourceSequence: number;
                lastProgressAt: number | null;
                lastHeartbeatAt: number | null;
                lastReportAt: number | null;
                summary?: string | undefined;
                errorCode?: string | undefined;
            };
            presentation: {
                schemaVersion: 1;
                evidenceRefs: string[];
                reasons: {
                    code: "delivery_unknown" | "revocation_pending" | "source_unavailable" | "draft_ready" | "budget_exhausted" | "authorization_required" | "input_conflict" | "stop_unconfirmed" | "mode_change_pending" | "input_invalidation_pending" | "work_deadline_exceeded" | "egress_policy_changed" | "observation_window_closed" | "review_required" | "artifact_stale" | "budget_reconciliation_pending" | "authority_suspect" | "owner_create_pending";
                    sources: {
                        revision: number;
                        factId: string;
                    }[];
                    severity: "info" | "warning" | "blocking";
                }[];
                freshness: "unavailable" | "stale" | "fresh" | "reconnecting";
                sourceFacts: {
                    schemaVersion: number;
                    revision: number;
                    profile: "ordinary" | "activity" | "dsh";
                    reasonCode: string;
                    evidenceRefs: string[];
                    factId: string;
                    axis?: "mode" | "egress" | "authorization" | undefined;
                    narrowing?: boolean | undefined;
                    controlKind?: "stop" | "mandate_revision" | "revoke" | "actor_provenance" | "policy_change" | "mode_change" | "input_invalidation" | "egress_policy_change" | undefined;
                }[];
                questions: {
                    ownerKind: "room" | "mcp" | "task_host";
                    sourceRevision: number;
                    questionRef: string;
                    answerApiRef: "mcpAnswer" | "answerQuestion" | "answerRoomQuestion";
                    permissionRef: string;
                }[];
                workRef: string;
                factRevision: number;
                projectionVersion: number;
                deliveryStage: "none" | "draft_ready" | "ready_to_deliver" | "ready_for_acceptance";
                severity: "info" | "warning" | "blocking";
                anchorFactId: string;
                sourceSetDigest: string;
                primaryReason: "delivery_unknown" | "revocation_pending" | "source_unavailable" | "draft_ready" | "budget_exhausted" | "authorization_required" | "input_conflict" | "stop_unconfirmed" | "mode_change_pending" | "input_invalidation_pending" | "work_deadline_exceeded" | "egress_policy_changed" | "observation_window_closed" | "review_required" | "artifact_stale" | "budget_reconciliation_pending" | "authority_suspect" | "owner_create_pending" | null;
                categoryRank: number;
                waitingOn: "user" | "event" | "none" | "resource" | "system";
                recommendedAction: "answer" | "inspect" | "none" | "review" | "reconcile";
                protocolUnavailable: boolean;
                automaticActionsAllowed: false;
            };
        };
        presentationIncarnation: string;
        projectionVersion: number;
        dismissed: boolean;
        dismissConflict: boolean;
        membershipDigest: string;
        witnessDigest: string;
    };
    finalizeRead(watchId: string, raw: AttentionReadFinalization): {
        view: {
            watch: {
                status: "active" | "stopped";
                policyRevision: number;
                operationId: string;
                origin: {
                    profileId: string;
                    actorId: string;
                    workspaceId: string;
                    threadId: string;
                };
                source: "kswarm" | "mcp" | "task_host" | "agent_group";
                generation: number;
                workId: string;
                logicalSourceId: string;
                sourceDataEpoch: string;
                watchId: string;
                preference: "normal" | "critical_only" | "quiet";
                nextReportDueAt: number;
                runId?: string | undefined;
                actualExecutionThreadId?: string | undefined;
            };
            projection: {
                revision: number;
                evidenceRefs: string[];
                executionState: "running" | "completed" | "blocked" | "failed" | "cancelled" | "accepted" | "queued" | "input_required";
                freshness: "unavailable" | "stale" | "fresh" | "reconnecting";
                watchId: string;
                businessOutcome: "error" | "unknown" | "cancelled" | "success";
                sourceSequence: number;
                lastProgressAt: number | null;
                lastHeartbeatAt: number | null;
                lastReportAt: number | null;
                summary?: string | undefined;
                errorCode?: string | undefined;
            };
            presentation: {
                schemaVersion: 1;
                evidenceRefs: string[];
                reasons: {
                    code: "delivery_unknown" | "revocation_pending" | "source_unavailable" | "draft_ready" | "budget_exhausted" | "authorization_required" | "input_conflict" | "stop_unconfirmed" | "mode_change_pending" | "input_invalidation_pending" | "work_deadline_exceeded" | "egress_policy_changed" | "observation_window_closed" | "review_required" | "artifact_stale" | "budget_reconciliation_pending" | "authority_suspect" | "owner_create_pending";
                    sources: {
                        revision: number;
                        factId: string;
                    }[];
                    severity: "info" | "warning" | "blocking";
                }[];
                freshness: "unavailable" | "stale" | "fresh" | "reconnecting";
                sourceFacts: {
                    schemaVersion: number;
                    revision: number;
                    profile: "ordinary" | "activity" | "dsh";
                    reasonCode: string;
                    evidenceRefs: string[];
                    factId: string;
                    axis?: "mode" | "egress" | "authorization" | undefined;
                    narrowing?: boolean | undefined;
                    controlKind?: "stop" | "mandate_revision" | "revoke" | "actor_provenance" | "policy_change" | "mode_change" | "input_invalidation" | "egress_policy_change" | undefined;
                }[];
                questions: {
                    ownerKind: "room" | "mcp" | "task_host";
                    sourceRevision: number;
                    questionRef: string;
                    answerApiRef: "mcpAnswer" | "answerQuestion" | "answerRoomQuestion";
                    permissionRef: string;
                }[];
                workRef: string;
                factRevision: number;
                projectionVersion: number;
                deliveryStage: "none" | "draft_ready" | "ready_to_deliver" | "ready_for_acceptance";
                severity: "info" | "warning" | "blocking";
                anchorFactId: string;
                sourceSetDigest: string;
                primaryReason: "delivery_unknown" | "revocation_pending" | "source_unavailable" | "draft_ready" | "budget_exhausted" | "authorization_required" | "input_conflict" | "stop_unconfirmed" | "mode_change_pending" | "input_invalidation_pending" | "work_deadline_exceeded" | "egress_policy_changed" | "observation_window_closed" | "review_required" | "artifact_stale" | "budget_reconciliation_pending" | "authority_suspect" | "owner_create_pending" | null;
                categoryRank: number;
                waitingOn: "user" | "event" | "none" | "resource" | "system";
                recommendedAction: "answer" | "inspect" | "none" | "review" | "reconcile";
                protocolUnavailable: boolean;
                automaticActionsAllowed: false;
            };
        };
        presentationIncarnation: string;
        dismissed: boolean;
        dismissConflict: boolean;
    };
    clearBody(watchId: string, expectedIncarnation: string): void;
}>;
export {};
