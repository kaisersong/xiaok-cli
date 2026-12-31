import type { ReceiverClockEvidence } from './receiver-store.js';
/** Fixed root-broker pending-consent operation. It neither consumes the review
 * for namespace birth nor turns a partial family ledger into activation proof. */
export declare function authorizeMainRootFamilyEnrollmentPending(input: {
    requestSource: 'user' | 'agent' | 'scheduler';
    review: unknown;
}, options: {
    authorityId: string;
    allowedUserIds: readonly number[];
    signal: AbortSignal;
    clock(): Readonly<ReceiverClockEvidence>;
    resolveAccount(uid: number, signal: AbortSignal): Promise<string>;
    approve(input: {
        uid: number;
        auditSessionId: number;
        reviewBytes: Buffer;
        continuousDeadlineMs: number;
    }, signal: AbortSignal): Promise<string>;
    retainPhysicalUnknown(): void;
}): Promise<{
    uid: number;
    auditSessionId: number;
    reviewHash: string;
}>;
