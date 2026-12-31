import type { ReceiverClockEvidence } from './receiver-store.js';
export interface SourceCustodyPeer {
    readonly uid: number;
    readonly gid: number;
    readonly pid: number;
    readonly auditSessionId: number;
}
/** Root-only composition component. It executes the native approval itself;
 * external receipt JSON is never an issuer. Fixed helper paths and kernel peer
 * observation must be supplied by the installed broker, not an RPC payload. */
export declare function createProfileSourceCustodyRegistry(input: {
    authorityId: string;
    allowedUserIds: readonly number[];
    directoryHelper: string;
    sqliteHelper: string;
    rootNmpHelper?: string;
    clock(): Readonly<ReceiverClockEvidence>;
    observe(peer: Readonly<SourceCustodyPeer>, signal: AbortSignal): Promise<string>;
    resolveAccount(uid: number, signal: AbortSignal): Promise<string>;
    approve(input: {
        uid: number;
        auditSessionId: number;
        reviewBytes: Buffer;
        continuousDeadlineMs: number;
    }, signal: AbortSignal): Promise<string>;
}): Readonly<{
    runNative<T>(work: () => Promise<T>): Promise<T>;
    authorize(raw: unknown, peer: SourceCustodyPeer, signal: AbortSignal): Promise<Readonly<import("./profile-source-authorization.js").ProfileSourceApprovalReceipt>>;
    capture(request: {
        challengeId: string;
        reviewHash: string;
    }, peer: SourceCustodyPeer, signal: AbortSignal): Promise<Readonly<{
        handle: string;
        reviewHash: string;
        inventoryHash: string;
        manifestHash: string;
        manifestBytes: number;
        capturedBytes: number;
    }>>;
    captureRootNmp(request: {
        challengeId: string;
        reviewHash: string;
    }, peer: SourceCustodyPeer, signal: AbortSignal): Promise<Readonly<{
        handle: string;
        reviewHash: string;
        inventoryHash: string;
        byteCount: number;
        sha256: string;
    }>>;
    readRootNmp(handle: string, offset: number, length: number, peer: SourceCustodyPeer, signal: AbortSignal): Promise<Buffer<ArrayBufferLike>>;
    startPhysicalObservation(handle: string, peer: SourceCustodyPeer, signal: AbortSignal): Promise<Readonly<{
        observationId: `${string}-${string}-${string}-${string}-${string}`;
        manifestHash: string;
        reviewHash: string;
        inventoryHash: string;
        observationHash: string;
        observationBytes: number;
    }>>;
    readPhysicalObservation(handle: string, id: string, offset: number, length: number, peer: SourceCustodyPeer, signal: AbortSignal): Promise<Buffer<ArrayBuffer>>;
    releasePhysicalObservation(handle: string, id: string, peer: SourceCustodyPeer, signal: AbortSignal): Promise<void>;
    readManifest(handle: string, offset: number, length: number, peer: SourceCustodyPeer, signal: AbortSignal): Promise<Buffer<ArrayBuffer>>;
    readFile(handle: string, sourceId: string, entryIndex: number, offset: number, length: number, peer: SourceCustodyPeer, signal: AbortSignal): Promise<Buffer<ArrayBufferLike>>;
    readSqlitePage(handle: string, sourceId: string, pageNo: number, peer: SourceCustodyPeer, signal: AbortSignal): Promise<Buffer<ArrayBufferLike>>;
    check(handle: string, peer: SourceCustodyPeer, signal: AbortSignal): Promise<undefined>;
    release(handle: string, peer: SourceCustodyPeer): Promise<void>;
    close(): Promise<void>;
}>;
