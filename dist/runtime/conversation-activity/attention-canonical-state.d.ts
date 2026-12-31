import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod/v3';
import type { OrdinaryStateFact } from './ordinary-attention-facts.js';
import { type NativeTerminalAttentionInventory } from './native-attention-inventory-data.js';
export declare const attentionInventorySchema: z.ZodUnion<[z.ZodEffects<z.ZodObject<{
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
}>]>;
export type AttentionInventory = z.infer<typeof attentionInventorySchema>;
export type AttentionCanonicalInventory = AttentionInventory | NativeTerminalAttentionInventory;
export declare const ATTENTION_CANONICAL_SQL: string;
/** Ordinary project facts do not imply a task inventory or fabricate questions. */
export declare function canonicalOrdinaryAttentionState(db: DatabaseSync, anchorId: string, facts: OrdinaryStateFact[]): {
    canonicalRef: {
        factId: string;
        revision: number;
    };
    sourceFacts: {
        profile: "activity";
        schemaVersion: number;
        factId: string;
        revision: number;
        reasonCode: string;
        evidenceRefs: string[];
    }[];
};
/** Called only inside the original activity transaction, after complete source
 * membership, native reader and source-core validation. No callback or owner. */
export declare function canonicalAttentionState(db: DatabaseSync, anchorId: string, facts: OrdinaryStateFact[], inventory: AttentionCanonicalInventory): {
    canonicalRef: {
        factId: string;
        revision: number;
    };
    questions: {
        questionRef: string;
        ownerKind: "mcp" | "task_host";
        answerApiRef: "mcpAnswer" | "answerQuestion";
        sourceRevision: number;
        permissionRef: string;
    }[];
    sourceFacts: {
        profile: "activity";
        schemaVersion: number;
        factId: string;
        revision: number;
        reasonCode: string;
        evidenceRefs: string[];
    }[];
};
