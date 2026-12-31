import type { Database } from '../../utils/builtin-sqlite.js';
import type { ControllerPeer } from './controller-public-daemon.js';
import type { ReceiverClockEvidence } from './receiver-store.js';
import type { createMigrationMarkerJournal } from './migration-marker-journal.js';
import { type MainRootFamilyPrincipal as Principal, type MainRootFamilyReview } from './main-root-family-enrollment-data.js';
export interface MainRootFamilyEnrollmentPorts {
    readonly publication: ReturnType<typeof createMigrationMarkerJournal>;
    assertCurrent(): void;
    approve(review: Readonly<MainRootFamilyReview>, signal: AbortSignal): Promise<{
        uid: number;
        auditSessionId: number;
        reviewHash: string;
    }>;
}
/** Private component of the original OwnerEnrollment/database lifetime. This
 * stage collects consent for a pending request; it has no accepted/activation
 * method, and never publishes the global ordinary-writer fence/profile index. */
export declare function createMainRootFamilyEnrollmentAuthority(input: {
    database: Database;
    authorityId: string;
    ports: MainRootFamilyEnrollmentPorts;
    clock(): ReceiverClockEvidence;
    resolvePrincipal(peer: ControllerPeer): Principal & {
        source: 'macos-local-generateduid';
    };
}): Readonly<{
    prepare(raw: unknown, peer: ControllerPeer): Promise<Readonly<{
        blockers: readonly string[];
        physicalCompletion: "not-attested";
        activationOperationId?: string | undefined;
        operationId: string;
        profileId: string;
        phase: "pending" | "cancelled";
        consent: "unknown" | "failed" | "cancelled" | "authorizing" | "authorized" | "cancel_requested" | "required";
        pendingOnly: true;
        activation: "unavailable" | "claim-recorded";
    }>>;
    authorize(raw: unknown, peer: ControllerPeer, signal: AbortSignal): Promise<Readonly<{
        blockers: readonly string[];
        physicalCompletion: "not-attested";
        activationOperationId?: string | undefined;
        operationId: string;
        profileId: string;
        phase: "pending" | "cancelled";
        consent: "unknown" | "failed" | "cancelled" | "authorizing" | "authorized" | "cancel_requested" | "required";
        pendingOnly: true;
        activation: "unavailable" | "claim-recorded";
    }>>;
    read(raw: unknown, peer: ControllerPeer): Promise<Readonly<{
        blockers: readonly string[];
        physicalCompletion: "not-attested";
        activationOperationId?: string | undefined;
        operationId: string;
        profileId: string;
        phase: "pending" | "cancelled";
        consent: "unknown" | "failed" | "cancelled" | "authorizing" | "authorized" | "cancel_requested" | "required";
        pendingOnly: true;
        activation: "unavailable" | "claim-recorded";
    }>>;
    recover(raw: unknown, peer: ControllerPeer): Promise<Readonly<{
        blockers: readonly string[];
        physicalCompletion: "not-attested";
        activationOperationId?: string | undefined;
        operationId: string;
        profileId: string;
        phase: "pending" | "cancelled";
        consent: "unknown" | "failed" | "cancelled" | "authorizing" | "authorized" | "cancel_requested" | "required";
        pendingOnly: true;
        activation: "unavailable" | "claim-recorded";
    }>>;
    cancel(raw: unknown, peer: ControllerPeer): Promise<Readonly<{
        blockers: readonly string[];
        physicalCompletion: "not-attested";
        activationOperationId?: string | undefined;
        operationId: string;
        profileId: string;
        phase: "pending" | "cancelled";
        consent: "unknown" | "failed" | "cancelled" | "authorizing" | "authorized" | "cancel_requested" | "required";
        pendingOnly: true;
        activation: "unavailable" | "claim-recorded";
    }>>;
    close(): Promise<void>;
}>;
