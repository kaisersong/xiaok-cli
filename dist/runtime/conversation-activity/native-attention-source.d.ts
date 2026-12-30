import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod/v3';
import type { WorkWatch } from './types.js';
import type { NativeApprovalOwnerMetadata } from '../task-host/native-approval-owner.js';
export declare const nativeAttentionReferenceSchema: z.ZodObject<{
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
export type NativeAttentionReference = z.infer<typeof nativeAttentionReferenceSchema>;
export declare const nativeApprovalOwnerMatchesReference: (owner: NativeApprovalOwnerMetadata, reference: NativeAttentionReference) => boolean;
export interface NativeAttentionEnrollment {
    watchId: string;
    enrollmentIncarnation: string;
    bindingDigest: string;
    reference: NativeAttentionReference;
    coverageLost: boolean;
}
/** Opaque VM-local delivery, not a serialized enrollment or Native execution grant. */
export type NativeActivitySourceDelivery = Readonly<{
    watchId: string;
    enrollmentIncarnation: string;
}>;
export declare const NATIVE_ATTENTION_SOURCE_SQL = "\nCREATE TABLE IF NOT EXISTS activity_attention_native_sources(\n watch_id TEXT PRIMARY KEY REFERENCES work_watches(watch_id),source_kind TEXT NOT NULL CHECK(source_kind='codex_native_approval'),\n enrollment_incarnation TEXT NOT NULL UNIQUE,binding_digest TEXT NOT NULL,reference_json TEXT NOT NULL,digest TEXT NOT NULL);\nCREATE TRIGGER IF NOT EXISTS activity_native_source_insert BEFORE INSERT ON activity_attention_native_sources\n WHEN EXISTS(SELECT 1 FROM activity_attention_native_sources WHERE watch_id=NEW.watch_id OR enrollment_incarnation=NEW.enrollment_incarnation)\n BEGIN SELECT RAISE(ABORT,'activity_native_source_immutable'); END;\nCREATE TRIGGER IF NOT EXISTS activity_native_source_update BEFORE UPDATE ON activity_attention_native_sources\n BEGIN SELECT RAISE(ABORT,'activity_native_source_immutable'); END;\nCREATE TRIGGER IF NOT EXISTS activity_native_source_delete BEFORE DELETE ON activity_attention_native_sources\n BEGIN SELECT RAISE(ABORT,'activity_native_source_immutable'); END;\nCREATE TABLE IF NOT EXISTS activity_attention_native_coverage_lost(watch_id TEXT PRIMARY KEY REFERENCES activity_attention_native_sources(watch_id),enrollment_incarnation TEXT NOT NULL,event_key TEXT NOT NULL,digest TEXT NOT NULL);\nCREATE TRIGGER IF NOT EXISTS activity_native_coverage_insert BEFORE INSERT ON activity_attention_native_coverage_lost\n WHEN EXISTS(SELECT 1 FROM activity_attention_native_coverage_lost WHERE watch_id=NEW.watch_id) BEGIN SELECT RAISE(ABORT,'activity_native_coverage_immutable'); END;\nCREATE TRIGGER IF NOT EXISTS activity_native_coverage_update BEFORE UPDATE ON activity_attention_native_coverage_lost BEGIN SELECT RAISE(ABORT,'activity_native_coverage_immutable'); END;\nCREATE TRIGGER IF NOT EXISTS activity_native_coverage_delete BEFORE DELETE ON activity_attention_native_coverage_lost BEGIN SELECT RAISE(ABORT,'activity_native_coverage_immutable'); END;\nCREATE TABLE IF NOT EXISTS activity_attention_native_inventory_heads(watch_id TEXT PRIMARY KEY REFERENCES activity_attention_native_sources(watch_id),enrollment_incarnation TEXT NOT NULL,inventory_revision INTEGER NOT NULL,inventory_digest TEXT NOT NULL,questions_json TEXT NOT NULL,digest TEXT NOT NULL);\nCREATE TRIGGER IF NOT EXISTS activity_native_inventory_delete BEFORE DELETE ON activity_attention_native_inventory_heads BEGIN SELECT RAISE(ABORT,'activity_native_inventory_immutable'); END;\nCREATE TRIGGER IF NOT EXISTS activity_native_inventory_insert BEFORE INSERT ON activity_attention_native_inventory_heads\n WHEN EXISTS(SELECT 1 FROM activity_attention_native_inventory_heads WHERE watch_id=NEW.watch_id) BEGIN SELECT RAISE(ABORT,'activity_native_inventory_immutable'); END;\nCREATE TRIGGER IF NOT EXISTS activity_native_inventory_update BEFORE UPDATE ON activity_attention_native_inventory_heads\n WHEN NEW.watch_id IS NOT OLD.watch_id OR NEW.enrollment_incarnation IS NOT OLD.enrollment_incarnation OR NEW.inventory_revision<OLD.inventory_revision\n OR (NEW.inventory_revision=OLD.inventory_revision AND (NEW.inventory_digest<>OLD.inventory_digest OR NEW.questions_json<>OLD.questions_json OR NEW.digest<>OLD.digest))\n BEGIN SELECT RAISE(ABORT,'activity_native_inventory_immutable'); END;\n";
export declare const nativeAttentionBindingDigest: (watch: WorkWatch) => string;
export declare function readNativeAttentionEnrollment(db: DatabaseSync, watch: WorkWatch): NativeAttentionEnrollment | null;
export declare function markNativeAttentionCoverageLostLocked(db: DatabaseSync, watch: WorkWatch, eventKey: string): void;
export declare function markNativeAttentionCoverageUnknownLocked(db: DatabaseSync, watch: WorkWatch, kind: 'gap' | 'snapshot' | 'schema_invalid', observation: unknown): void;
/** Fixed metadata operation on the original connection, inside its original
 * transaction. The original source factory supplies verified owner facts. */
export declare function enrollNativeAttentionSourceLocked(db: DatabaseSync, watch: WorkWatch, raw: unknown): NativeAttentionEnrollment;
