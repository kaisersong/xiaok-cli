/** Bytes and relation binding only. Encoding or decoding is never a Source,
 * writer-close, Native approval, activation or namespace-birth grant. */
export declare const MAIN_ROOT_ACCEPTED_BYTES = 2080;
export declare const MAIN_ROOT_CONSUME_BYTES = 320;
export type MainRootEnrollmentBuildKind = 'production' | 'component';
export declare function encodeMainRootAcceptedProjection(raw: unknown): Buffer;
export declare function decodeMainRootAcceptedProjection(raw: unknown, expectedKind?: MainRootEnrollmentBuildKind): Readonly<Record<string, any>>;
export declare function encodeMainRootConsumeReceipt(raw: unknown): Buffer;
export declare function decodeMainRootConsumeReceipt(raw: unknown, expectedKind?: MainRootEnrollmentBuildKind): Readonly<Record<string, any>>;
/** Attestation preimage only, not evidence that SQLite committed. The existing
 * controller may sign this core only after its original transaction commits. */
export declare function mainRootActivationClaimCoreHash(raw: unknown): string;
