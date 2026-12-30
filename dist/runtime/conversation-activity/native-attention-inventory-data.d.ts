import { z } from 'zod/v3';
import { nativeAttentionReferenceSchema } from './native-attention-source.js';
export declare const nativeInventorySnapshotSchema: z.ZodObject<{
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
    bindingDigest: string;
    inventoryDigest: string;
    questions: {
        requestDigest: string;
        inputId: string;
        expectedDigest: string;
    }[];
    enrollmentIncarnation: string;
    coverage: "native_approvals_exclusive_execution_v1";
    inventoryRevision: number;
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
    bindingDigest: string;
    inventoryDigest: string;
    questions: {
        requestDigest: string;
        inputId: string;
        expectedDigest: string;
    }[];
    enrollmentIncarnation: string;
    coverage: "native_approvals_exclusive_execution_v1";
    inventoryRevision: number;
}>;
export declare const nativeAttentionInventorySchema: z.ZodEffects<z.ZodObject<{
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
}>;
export type NativeAttentionInventory = z.infer<typeof nativeAttentionInventorySchema>;
export type NativeInventorySnapshot = z.infer<typeof nativeInventorySnapshotSchema>;
/** Internal original-receipt result. Deliberately absent from public schemas. */
export interface NativeTerminalAttentionInventory {
    sourceKind: 'codex_native_terminal';
    watchId: string;
    readerIncarnation: string;
    reference: z.infer<typeof nativeAttentionReferenceSchema>;
    enrollmentIncarnation: string;
    bindingDigest: string;
    taskStatus: 'completed' | 'failed' | 'cancelled';
    businessOutcome: 'success' | 'error' | 'cancelled';
    questions: [];
    terminalReceipt: {
        factId: string;
        revision: number;
        eventKey: string;
    };
}
export declare function nativeInventorySnapshot(inventory: NativeAttentionInventory): NativeInventorySnapshot;
