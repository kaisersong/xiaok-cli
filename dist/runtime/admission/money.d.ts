/** Canonical dollar text -> exact integer microUSD, never binary dollar math. */
export declare function parseDshUsdAmount(input: unknown): number;
/** Integer microUSD -> exact canonical dollar text. Zero stays zero. */
export declare function formatDshUsdAmount(input: unknown): string;
