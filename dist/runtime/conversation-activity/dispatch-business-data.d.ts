/** Closed JSON data only. This is never an admission proof. Unsafe originals
 * are retained by the owner before this function rejects their shape. */
export declare function captureDispatchBusinessData(raw: unknown, onUnsafe?: (raw: unknown) => void, omitUndefinedObjectFields?: boolean): unknown;
/** Fixed foreign-protocol routing, never sender or user authentication. */
export declare function dispatchBusinessProtocolTag(raw: unknown): string | undefined;
