export type RootNmpLedgerCell = readonly ['null'] | readonly ['integer' | 'text' | 'blob', string];
export interface OriginalRootNmpLedger {
    readonly kind: 'original_root_nmp_ledger_v1';
    readonly observation: 'history-observation-only';
    readonly sourceKind: 'live-session' | 'existing-ordinary-readonly';
    readonly poolScope: 'account-global';
    readonly profile: string;
    readonly schemaVersion: 3 | 4;
    readonly semanticDigest: string;
    readonly poolId: string;
    readonly ownerUid: string;
    readonly sourceIdentity: Readonly<{
        kind: 'ordinary-current-files-v1' | 'protected-anchor-birth-audit-v2';
        facts: readonly (readonly string[])[];
    }>;
    readonly schema: readonly (readonly RootNmpLedgerCell[])[];
    readonly tables: readonly Readonly<{
        name: string;
        columns: readonly string[];
        rows: readonly (readonly RootNmpLedgerCell[])[];
    }>[];
}
/** Closed metadata decoder only. Neither these bytes nor their checksum are a
 * Source identity, spendability, terminal fate or enrollment certificate. */
export declare function decodeOriginalRootNmpLedger(raw: unknown): OriginalRootNmpLedger;
/** Fixed existing-only OS-account Native source; no path, SQL or issuer input.
 * Missing/legacy/busy/hot-journal remains a typed refusal, never fresh genesis. */
export declare function captureExistingOriginalRootNmpLedger(): OriginalRootNmpLedger;
/** Negative source custody remains reachable without positive Source current. */
export declare function closeExistingOriginalRootNmpLedgerSource(): void;
