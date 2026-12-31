import { type DshARecord } from './dsh-admission-data.js';
import type { FrozenInputEnvelopeV1, FrozenEvidenceManifest, FrozenSemanticAssessment, FrozenThreadKey, StorageScope } from '../admission/types.js';
export interface DshAdmissionOwnerAuthority {
    readonly mandateId: string;
    readonly mandateRevision: number;
    readonly authorizationEpoch: number;
    readonly admissionWindowRef: string;
    readonly freshnessAttestationRef: string;
    readonly authorityValidUntil: string;
    readonly executionDeadline: string;
    readonly executionProfile: string;
    readonly modeGuards: readonly Readonly<{
        scopeKey: string;
        epoch: number;
    }>[];
    readonly controlGuards: Readonly<{
        policies: readonly DshARecord[];
        leaves: readonly DshARecord[];
    }>;
    readonly workGuard: Readonly<{
        scopeKey: string;
        epoch: number;
        revision: number;
    }> | null;
    readonly egressGuard: Readonly<{
        policyRef: string;
        epoch: number;
        policyHash: string;
    }>;
    readonly freshness: Readonly<{
        window: DshARecord;
        eventTimeEvidenceRef: string;
        attestationRef: string;
    }>;
}
export interface DshAdmissionOwnerCommandInput {
    readonly scope: StorageScope;
    readonly thread: FrozenThreadKey;
    readonly bindingId: string;
    readonly generation: 1;
    readonly action: 'create_work' | 'append_input';
    readonly input: FrozenInputEnvelopeV1;
    readonly inputId: string;
    readonly evidenceManifest: FrozenEvidenceManifest;
    readonly assessment: FrozenSemanticAssessment;
    readonly authority: DshAdmissionOwnerAuthority;
    readonly target: Readonly<{
        ownerWorkId: string;
        ownerVersion: number;
    }> | null;
    readonly budgetReservationRef: string;
    readonly attestationRef: string;
    readonly attemptId: string;
}
export interface DshAdmissionOwnerCommandResult {
    readonly command: Readonly<DshARecord>;
    readonly ownerManifest: Readonly<DshARecord>;
    readonly manifestLink: Readonly<{
        schemaVersion: 1;
        adapterVersion: 'a2-to-kswarm-dsh-v1';
        a2ManifestHash: string;
        ownerManifestHash: string;
        entriesHash: string;
        sourceSnapshotAt: string;
        assessmentHash: string;
        assessmentId: string;
        attestationRef: string;
    }>;
}
/** Pure exact A2→original B bytes. Neither a DTO, its digest nor this adapter
 * grants Source, egress, spending, N/M/P or command-delivery authority. */
export declare function buildDshAdmissionOwnerCommand(raw: DshAdmissionOwnerCommandInput): DshAdmissionOwnerCommandResult;
export interface DshDraftPreparationCommandInput {
    readonly acceptedCommand: Readonly<DshARecord>;
    readonly ownerBasis: Readonly<DshARecord>;
    readonly entries: readonly DshARecord[];
    readonly sourceSnapshotAt: string;
    readonly budgetReservationRef: string;
    readonly attemptId: string;
}
/** Pure projection of an authenticated accepted work's next draft command.
 * The caller must independently authenticate A, B, all input snapshots and the
 * original budget reservation. These bytes grant none of those permissions. */
export declare function buildDshDraftPreparationOwnerCommand(raw: DshDraftPreparationCommandInput): Readonly<{
    command: Readonly<DshARecord>;
    ownerManifest: Readonly<DshARecord>;
    draftCommitKey: string;
}>;
