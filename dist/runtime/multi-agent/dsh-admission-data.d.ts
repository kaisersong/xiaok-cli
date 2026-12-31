export type DshARecord = Record<string, unknown>;
export declare const DSH_A_PROFILE = "main_dsh_source_ingress_writer_v1";
export declare const DSH_A_TABLES: readonly ["dsh_a_profile", "dsh_a_source_bindings", "dsh_a_inbox", "dsh_a_input_proofs", "dsh_a_object_heads"];
export declare const DSH_A_DIGEST: string;
export declare const DSH_A_FUNCTION = "xiaok_main_dsh_source_ingress_v1";
export declare const DSH_A_DDL = "CREATE TABLE dsh_a_profile(singleton INTEGER PRIMARY KEY CHECK(singleton=1),profile TEXT NOT NULL,digest TEXT NOT NULL,store_id TEXT NOT NULL);\nCREATE TABLE dsh_a_source_bindings(binding_id TEXT PRIMARY KEY,source_key TEXT NOT NULL UNIQUE,revision INTEGER NOT NULL,data_json TEXT NOT NULL,logical_bytes INTEGER NOT NULL);\nCREATE TABLE dsh_a_inbox(input_id TEXT PRIMARY KEY,input_key TEXT NOT NULL UNIQUE,binding_id TEXT NOT NULL REFERENCES dsh_a_source_bindings(binding_id),object_id TEXT NOT NULL,data_json TEXT NOT NULL,logical_bytes INTEGER NOT NULL);\nCREATE TABLE dsh_a_input_proofs(input_id TEXT NOT NULL REFERENCES dsh_a_inbox(input_id),proof_version INTEGER NOT NULL,proof_hash TEXT NOT NULL,data_json TEXT NOT NULL,logical_bytes INTEGER NOT NULL,PRIMARY KEY(input_id,proof_version));\nCREATE TABLE dsh_a_object_heads(object_id TEXT PRIMARY KEY,binding_id TEXT NOT NULL REFERENCES dsh_a_source_bindings(binding_id),revision INTEGER NOT NULL,data_json TEXT NOT NULL,logical_bytes INTEGER NOT NULL);";
export declare function dshAHash(value: unknown): string;
export declare function dshAJson(value: unknown): string;
export declare function dshAFail(code?: string): never;
export declare function dshAFields(value: unknown, names: readonly string[], optional?: readonly string[]): asserts value is DshARecord;
export declare function dshAText(value: unknown): asserts value is string;
export declare function dshARevision(value: unknown): asserts value is number;
export declare function dshAAuth(value: unknown): asserts value is DshARecord;
export declare function dshAThread(value: unknown): asserts value is DshARecord;
export declare function dshASourceKey(provider: unknown, auth: DshARecord): string;
export declare function dshABinding(value: unknown): asserts value is DshARecord;
export declare function dshAEnvelope(value: unknown): asserts value is DshARecord;
/** Canonical identity includes kind per frozen5.2; proof upgrades are separate. */
export declare function dshAInputKey(e: DshARecord): string;
export declare function dshAProof(e: DshARecord): DshARecord;
export declare function dshAObservation(e: DshARecord): DshARecord;
/** Shared identity tuple for the original Head and original SQL capture.
 * Data only; callers authenticate and validate the already captured record. */
export declare function dshAObjectKey(e: DshARecord): string;
/** Stored metadata validation for original SQL readers; supplies no authority. */
export declare function validateDshAStoredBody(table: string, value: unknown): asserts value is DshARecord;
export declare function dshHeadIdentity(value: unknown): asserts value is string;
export declare function dshHeadHash(value: unknown): asserts value is string;
/** The original Head observation parser, shared with cold SQL metadata reads. */
export declare function validateDshAObservation(value: unknown): asserts value is DshARecord;
