import type { DatabaseSync } from 'node:sqlite';
import type { WorkWatch, WorkProjection } from './types.js';
export declare const PROJECT_DELIVERY_FACT_SQL: string;
interface SourceContext {
    watch: WorkWatch;
    projection: WorkProjection;
    members: Array<{
        watch: WorkWatch;
        deleted: number;
    }>;
    membershipDigest: string;
}
/** Any surviving reserved row prevents damaged storage becoming legacy. */
export declare function hasProjectDeliveryLineage(db: DatabaseSync, anchorId: string): boolean;
/** Both calls run under the ORIGINAL store transaction. `source` is its fixed
 * full-membership query, never a caller-supplied DTO or RPC callback. Source
 * authority/currentness and presentation CAS remain above this data helper. */
export declare function createProjectDeliveryFacts(db: DatabaseSync, source: (watchId: string) => SourceContext): Readonly<{
    accept(watchId: string, raw: unknown, after: number, demandId: string): void;
    read(watchId: string, demandId: string): {
        head: {
            schemaVersion: 1;
            kind: "project_delivery_attention";
            projectId: string;
            incarnation: string;
            core: {
                stage: "unavailable" | "none" | "ready_for_acceptance";
                evidenceRefs: string[];
                action: "review_final_deliverable" | "confirm_final_deliverable" | "revise_plan" | "resolve_project_blocker" | "activate_project" | null;
                diagnostics: string[];
                lifecycleState: "unknown" | "running" | "blocked" | "active" | "closed" | "created" | "ready_to_deliver" | "planning" | "ready_to_start" | "delivered" | "legacy_needs_reconciliation";
            };
            semanticDigest: string;
            inputDigest: string;
            recordDigest: string;
            factId: string;
            sourceDataEpoch: string;
            deliveryRevision: number;
        };
        namespaceIncarnation: string;
        bindingDigest: string;
        membershipDigest: string;
        witnessDigest: string;
    } | null;
    invalidate(watchId: string): void;
}>;
export {};
