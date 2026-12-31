import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod/v3';
import type { WorkEvent, WorkProjection, WorkWatch } from './types.js';
import { type NativeInventorySnapshot } from './native-attention-inventory-data.js';
export declare const ORDINARY_ATTENTION_FACT_SQL = "\nCREATE TABLE IF NOT EXISTS activity_state_facts(\n watch_id TEXT NOT NULL,incarnation TEXT NOT NULL,revision INTEGER NOT NULL,\n fact_digest TEXT NOT NULL,data_json TEXT NOT NULL,PRIMARY KEY(watch_id,revision));\nCREATE TABLE IF NOT EXISTS activity_state_heads(\n watch_id TEXT PRIMARY KEY,incarnation TEXT NOT NULL UNIQUE,revision INTEGER NOT NULL,\n binding_digest TEXT NOT NULL,projection_digest TEXT NOT NULL,fact_digest TEXT NOT NULL,\n FOREIGN KEY(watch_id,revision) REFERENCES activity_state_facts(watch_id,revision));\nCREATE TRIGGER IF NOT EXISTS activity_state_fact_insert BEFORE INSERT ON activity_state_facts\n WHEN EXISTS(SELECT 1 FROM activity_state_facts WHERE watch_id=NEW.watch_id AND revision=NEW.revision)\n BEGIN SELECT RAISE(ABORT,'attention_fact_immutable'); END;\nCREATE TRIGGER IF NOT EXISTS activity_state_fact_update BEFORE UPDATE ON activity_state_facts\n BEGIN SELECT RAISE(ABORT,'attention_fact_immutable'); END;\nCREATE TRIGGER IF NOT EXISTS activity_state_fact_delete BEFORE DELETE ON activity_state_facts\n BEGIN SELECT RAISE(ABORT,'attention_fact_immutable'); END;\nCREATE TRIGGER IF NOT EXISTS activity_state_head_insert BEFORE INSERT ON activity_state_heads\n WHEN NEW.revision<>1 OR EXISTS(SELECT 1 FROM activity_state_heads WHERE watch_id=NEW.watch_id OR incarnation=NEW.incarnation)\n BEGIN SELECT RAISE(ABORT,'attention_fact_head_immutable'); END;\nCREATE TRIGGER IF NOT EXISTS activity_state_head_delete BEFORE DELETE ON activity_state_heads\n BEGIN SELECT RAISE(ABORT,'attention_fact_head_immutable'); END;\nCREATE TRIGGER IF NOT EXISTS activity_state_head_update BEFORE UPDATE ON activity_state_heads\n WHEN NEW.watch_id IS NOT OLD.watch_id OR NEW.incarnation IS NOT OLD.incarnation OR NEW.binding_digest IS NOT OLD.binding_digest\n OR NOT ((NEW.revision=OLD.revision AND NEW.fact_digest=OLD.fact_digest)\n OR (NEW.revision=OLD.revision+1 AND NEW.fact_digest<>OLD.fact_digest\n AND EXISTS(SELECT 1 FROM activity_state_facts f WHERE f.watch_id=NEW.watch_id AND f.incarnation=NEW.incarnation AND f.revision=NEW.revision AND f.fact_digest=NEW.fact_digest)))\n BEGIN SELECT RAISE(ABORT,'attention_fact_head_immutable'); END;\n";
declare const coreSchema: z.ZodObject<{
    executionState: z.ZodEnum<["accepted", "queued", "running", "blocked", "input_required", "completed", "failed", "cancelled"]>;
    businessOutcome: z.ZodEnum<["unknown", "success", "error", "cancelled"]>;
}, "strict", z.ZodTypeAny, {
    executionState: "running" | "completed" | "blocked" | "failed" | "cancelled" | "accepted" | "queued" | "input_required";
    businessOutcome: "error" | "unknown" | "cancelled" | "success";
}, {
    executionState: "running" | "completed" | "blocked" | "failed" | "cancelled" | "accepted" | "queued" | "input_required";
    businessOutcome: "error" | "unknown" | "cancelled" | "success";
}>;
type StateCore = z.infer<typeof coreSchema>;
export type OrdinaryStateWitness = {
    kind: 'bind' | 'event' | 'snapshot';
    id: string;
    core: StateCore;
    invalidatesNativeOwnership?: true;
} | {
    kind: 'native_inventory';
    id: string;
    core: StateCore;
    native: NativeInventorySnapshot;
    invalidatesNativeOwnership?: never;
};
declare const factSchema: z.ZodUnion<[z.ZodObject<{
    executionState: z.ZodEnum<["accepted", "queued", "running", "blocked", "input_required", "completed", "failed", "cancelled"]>;
    businessOutcome: z.ZodEnum<["unknown", "success", "error", "cancelled"]>;
} & {
    schemaVersion: z.ZodLiteral<1>;
    watchId: z.ZodString;
    factId: z.ZodString;
    incarnation: z.ZodString;
    revision: z.ZodNumber;
    bindingDigest: z.ZodString;
    sourceRef: z.ZodObject<{
        kind: z.ZodEnum<["bind", "event", "snapshot"]>;
        id: z.ZodString;
    }, "strict", z.ZodTypeAny, {
        id: string;
        kind: "event" | "bind" | "snapshot";
    }, {
        id: string;
        kind: "event" | "bind" | "snapshot";
    }>;
}, "strict", z.ZodTypeAny, {
    schemaVersion: 1;
    revision: number;
    incarnation: string;
    bindingDigest: string;
    executionState: "running" | "completed" | "blocked" | "failed" | "cancelled" | "accepted" | "queued" | "input_required";
    factId: string;
    watchId: string;
    businessOutcome: "error" | "unknown" | "cancelled" | "success";
    sourceRef: {
        id: string;
        kind: "event" | "bind" | "snapshot";
    };
}, {
    schemaVersion: 1;
    revision: number;
    incarnation: string;
    bindingDigest: string;
    executionState: "running" | "completed" | "blocked" | "failed" | "cancelled" | "accepted" | "queued" | "input_required";
    factId: string;
    watchId: string;
    businessOutcome: "error" | "unknown" | "cancelled" | "success";
    sourceRef: {
        id: string;
        kind: "event" | "bind" | "snapshot";
    };
}>, z.ZodEffects<z.ZodObject<{
    executionState: z.ZodEnum<["accepted", "queued", "running", "blocked", "input_required", "completed", "failed", "cancelled"]>;
    businessOutcome: z.ZodEnum<["unknown", "success", "error", "cancelled"]>;
} & {
    schemaVersion: z.ZodLiteral<2>;
    watchId: z.ZodString;
    factId: z.ZodString;
    incarnation: z.ZodString;
    revision: z.ZodNumber;
    bindingDigest: z.ZodString;
    sourceRef: z.ZodObject<{
        kind: z.ZodLiteral<"native_inventory">;
        id: z.ZodString;
        native: z.ZodObject<{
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
    }, "strict", z.ZodTypeAny, {
        id: string;
        kind: "native_inventory";
        native: {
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
        };
    }, {
        id: string;
        kind: "native_inventory";
        native: {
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
        };
    }>;
}, "strict", z.ZodTypeAny, {
    schemaVersion: 2;
    revision: number;
    incarnation: string;
    bindingDigest: string;
    executionState: "running" | "completed" | "blocked" | "failed" | "cancelled" | "accepted" | "queued" | "input_required";
    factId: string;
    watchId: string;
    businessOutcome: "error" | "unknown" | "cancelled" | "success";
    sourceRef: {
        id: string;
        kind: "native_inventory";
        native: {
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
        };
    };
}, {
    schemaVersion: 2;
    revision: number;
    incarnation: string;
    bindingDigest: string;
    executionState: "running" | "completed" | "blocked" | "failed" | "cancelled" | "accepted" | "queued" | "input_required";
    factId: string;
    watchId: string;
    businessOutcome: "error" | "unknown" | "cancelled" | "success";
    sourceRef: {
        id: string;
        kind: "native_inventory";
        native: {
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
        };
    };
}>, {
    schemaVersion: 2;
    revision: number;
    incarnation: string;
    bindingDigest: string;
    executionState: "running" | "completed" | "blocked" | "failed" | "cancelled" | "accepted" | "queued" | "input_required";
    factId: string;
    watchId: string;
    businessOutcome: "error" | "unknown" | "cancelled" | "success";
    sourceRef: {
        id: string;
        kind: "native_inventory";
        native: {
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
        };
    };
}, {
    schemaVersion: 2;
    revision: number;
    incarnation: string;
    bindingDigest: string;
    executionState: "running" | "completed" | "blocked" | "failed" | "cancelled" | "accepted" | "queued" | "input_required";
    factId: string;
    watchId: string;
    businessOutcome: "error" | "unknown" | "cancelled" | "success";
    sourceRef: {
        id: string;
        kind: "native_inventory";
        native: {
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
        };
    };
}>]>;
export type OrdinaryStateFact = z.infer<typeof factSchema>;
export { factSchema as ordinaryStateFactSchema };
/** Independent source semantics, never inferred backwards from the final
 * projection (which may preserve an older terminal latch). */
export declare function ordinaryEventWitness(event: WorkEvent, watch: WorkWatch, eventKey: string): Exclude<OrdinaryStateWitness, {
    kind: 'native_inventory';
}> | undefined;
export declare function createOrdinaryAttentionFacts(db: DatabaseSync): Readonly<{
    advance(watch: WorkWatch, previousBytes: string | null, next: WorkProjection, witness?: OrdinaryStateWitness | false): void;
    read(watch: WorkWatch, projectionBytes: string): OrdinaryStateFact;
}>;
