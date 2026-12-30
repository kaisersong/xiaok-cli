import type { Readable } from 'node:stream';
export interface PendingCursorReport {
    readonly active: boolean;
    replay(bytes: Buffer): void;
    cancel(): void;
}
/** Keep a timed-out private CPR out of every stdin owner, including modal input. */
export declare function deferCursorReport(input: Readable): PendingCursorReport;
