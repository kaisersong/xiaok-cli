export declare function prepareRootNmpCustodyAttempt(): object;
export declare function closeRootNmpCustodyAttempt(token: object): Promise<void>;
export declare function readRootNmpCustodyAttemptFate(token: object): Readonly<{
    assertPhysicalKnown(): void;
    waitPhysicalKnown(): Promise<void>;
}>;
interface Header {
    state: 'held';
    databaseBytes: string;
    pid: number;
    uid: number;
    directoryPath: string;
    byteCount: number;
    sha256: string;
    ledgerSha256: string;
    facts: string[][];
}
/** The root broker alone supplies its deployment-bound helper. The child drops
 * to the reviewed UID and Native itself chooses the fixed existing namespace. */
export declare function startRootNmpCustodyProcess(token: object, input: {
    executable: string;
    uid: number;
    signal: AbortSignal;
    maximumBytes: number;
}): Promise<Readonly<{
    header: Header;
    pid: number;
    checkCurrent(): Promise<void>;
    read(): Promise<any>;
    close(): Promise<void>;
}>>;
export {};
