import type { Entry } from './profile-source-custody-types.js';
import type { ProfileSourceDescriptor } from './profile-source-descriptor.js';
import type { startRootNmpCustodyProcess } from './root-nmp-custody-process.js';
/** Data comparison only; never a Source/custody/physical-known issuer. */
export declare function assertRootNmpReviewedIdentity(source: ProfileSourceDescriptor, h: Awaited<ReturnType<typeof startRootNmpCustodyProcess>>['header']): void;
export declare function sliceRootNmpLedgerBytes(bytes: Buffer | undefined, offset: number, length: number): Buffer;
export declare function physicalBody(e: Entry, files: unknown): {
    version: number;
    manifestHash: string;
    reviewHash: string;
    inventoryHash: string;
    files: unknown;
};
export declare function rootNmpCaptureReply(e: Entry): Readonly<{
    handle: string;
    reviewHash: string;
    inventoryHash: string;
    byteCount: number;
    sha256: string;
}>;
