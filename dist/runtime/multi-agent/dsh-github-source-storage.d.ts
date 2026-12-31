import { type GithubIssueIdentityPlan } from './dsh-github-setup-data.js';
import { type DshARecord } from './dsh-admission-data.js';
import { type GithubBoundRepository, type GithubObjectV1 } from './dsh-github-read-data.js';
import { type GithubGetPlan } from './dsh-github-read-plan.js';
type R = DshARecord;
export interface GithubStoredSnapshot {
    schemaVersion: 1;
    snapshotId: string;
    bindingId: string;
    bindingRevision: number;
    readAttemptId: string;
    entryIndex: number;
    role: 'current' | 'event_payload';
    object: GithubObjectV1;
}
export interface GithubStoredRead {
    schemaVersion: 1;
    scanId: string;
    attemptId: string;
    reservationRef: string;
    plan: GithubGetPlan | GithubIssueIdentityPlan;
    status: number;
    rawBodyHash: string | null;
    responseBytes: number | null;
    etag: string | null;
    requestId: string | null;
    link: string | null;
    retryAfter: string | null;
    sourceSnapshotAt: string;
    connectionEpoch: number;
    physical: 'closed' | 'unknown';
    meter: 'settled' | 'unknown';
    result: R;
}
export interface GithubSelectedParent {
    issueId: string;
    parentReadAttemptId: string;
    parentSnapshotId: string;
    commentListAttemptIds: string[];
    selectedSnapshotIds: string[];
}
export interface GithubSelectedReadSet {
    schemaVersion: 1;
    readSetId: string;
    scanId: string;
    bindingId: string;
    selection: R;
    issueListAttemptIds: string[];
    parents: GithubSelectedParent[];
    pagination: 'complete' | 'partial' | 'unknown';
}
export interface GithubSourceScan {
    schemaVersion: 1;
    scanId: string;
    bindingId: string;
    bindingRevision: number;
    boundRepository: GithubBoundRepository;
    authScope: R;
    sourceBindingVersion: number;
    actorMappingVersion: number;
    provenanceVersion: number;
    selection: R;
    startedAt: string;
    completedAt: string;
    previousCheckpointRevision: number;
    reads: GithubStoredRead[];
    snapshots: GithubStoredSnapshot[];
    selected: GithubSelectedReadSet;
    candidates: R[];
    contentCheckpoint: R | null;
}
export declare const DSH_GITHUB_SOURCE_TABLES: readonly ["dsh_a_source_scans", "dsh_a_source_reads", "dsh_a_source_snapshots", "dsh_a_source_read_sets", "dsh_a_source_content_checkpoints"];
export type GithubSourceTable = typeof DSH_GITHUB_SOURCE_TABLES[number];
/** Fixed data-only DDL. The original A schema owner installs its profile/writer guards. */
export declare const DSH_GITHUB_SOURCE_DDL = "\nCREATE TABLE dsh_a_source_scans(scan_id TEXT PRIMARY KEY,binding_id TEXT NOT NULL,binding_revision INTEGER NOT NULL CHECK(binding_revision>=1),read_set_id TEXT NOT NULL,body_hash TEXT NOT NULL,data_json TEXT NOT NULL,logical_bytes INTEGER NOT NULL CHECK(logical_bytes>=0),FOREIGN KEY(binding_id,binding_revision) REFERENCES dsh_a_source_binding_revisions(binding_id,binding_revision));\nCREATE TABLE dsh_a_source_reads(attempt_id TEXT PRIMARY KEY,scan_id TEXT NOT NULL REFERENCES dsh_a_source_scans(scan_id),plan_hash TEXT NOT NULL,body_hash TEXT NOT NULL,data_json TEXT NOT NULL,logical_bytes INTEGER NOT NULL CHECK(logical_bytes>=0));\nCREATE TABLE dsh_a_source_snapshots(snapshot_id TEXT PRIMARY KEY,binding_id TEXT NOT NULL REFERENCES dsh_a_source_bindings(binding_id),read_attempt_id TEXT NOT NULL REFERENCES dsh_a_source_reads(attempt_id),entry_index INTEGER NOT NULL CHECK(entry_index>=0),role TEXT NOT NULL CHECK(role IN ('current','event_payload')),content_hash TEXT NOT NULL,body_hash TEXT NOT NULL,data_json TEXT NOT NULL,logical_bytes INTEGER NOT NULL CHECK(logical_bytes>=0),UNIQUE(read_attempt_id,entry_index,role));\nCREATE TABLE dsh_a_source_read_sets(read_set_id TEXT PRIMARY KEY,scan_id TEXT NOT NULL UNIQUE REFERENCES dsh_a_source_scans(scan_id),binding_id TEXT NOT NULL REFERENCES dsh_a_source_bindings(binding_id),body_hash TEXT NOT NULL,data_json TEXT NOT NULL,logical_bytes INTEGER NOT NULL CHECK(logical_bytes>=0));\nCREATE TABLE dsh_a_source_content_checkpoints(binding_id TEXT PRIMARY KEY REFERENCES dsh_a_source_bindings(binding_id),revision INTEGER NOT NULL CHECK(revision>=1),scan_id TEXT NOT NULL REFERENCES dsh_a_source_scans(scan_id),read_set_id TEXT NOT NULL REFERENCES dsh_a_source_read_sets(read_set_id),body_hash TEXT NOT NULL,data_json TEXT NOT NULL,logical_bytes INTEGER NOT NULL CHECK(logical_bytes>=0));";
/** Complete deterministic data parser; supplies no Native, provider or budget authority. */
export declare function parseGithubSourceScan(raw: unknown): GithubSourceScan;
export interface GithubSourceStorageRow {
    table: GithubSourceTable;
    key: R;
    index: R;
    data: R;
    json: string;
    hash: string;
    bytes: number;
}
export interface GithubSourceRows {
    scan: GithubSourceStorageRow;
    reads: GithubSourceStorageRow[];
    snapshots: GithubSourceStorageRow[];
    readSet: GithubSourceStorageRow;
    checkpoint: GithubSourceStorageRow | null;
    imports: R[];
    observations: R[];
}
/** Original A executes these fixed rows in its own transaction. This plan is not a writer capability. */
export declare function planGithubSourceRows(raw: unknown, canonicalInputs?: unknown): GithubSourceRows;
/** A must additionally compare its actual SQL columns to this exact row. */
export declare function readGithubSourceRow(table: GithubSourceTable, raw: unknown): R;
export declare function validateGithubSourceRelations(raw: GithubSourceRows): GithubSourceScan;
export {};
