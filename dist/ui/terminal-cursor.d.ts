export interface TerminalCursor {
    row: number;
    column: number;
    rows?: number;
    columns?: number;
}
export interface CursorQueryIO {
    write(request: string): void;
    read(): Buffer;
    replay(bytes: Buffer): void;
    now(): number;
    pause(): void;
}
/** Consume only the solicited CPR; leave decoding and control keys to stdin. */
export declare function queryTerminalCursor(io: CursorQueryIO, timeoutMs?: number): TerminalCursor | null;
/** Do not hand the physical terminal to a child with an unresolved reply. */
export declare function waitForTerminalCursorReport(timeoutMs?: number): Promise<boolean>;
export declare function cancelPendingCursorReport(): void;
/** Read the reflowed content anchor in one bounded, serialized resize frame. */
export declare function readTerminalCursor(stream: NodeJS.WriteStream, restore: string): TerminalCursor | null;
