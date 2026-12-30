export declare const MAIN_ROOT_FAMILY_PURPOSE = "main-root-family-enrollment";
export declare const MAIN_ROOT_FAMILY_METHODS: readonly ["completion.prepare-main-root-family", "completion.authorize-main-root-family", "completion.read-main-root-family", "completion.recover-main-root-family", "completion.cancel-main-root-family"];
export declare const MAIN_ROOT_FAMILY_PENDING_NAME = "main-root-family.pending.json";
export interface MainRootFamilyPrincipal {
    readonly uid: number;
    readonly gid: number;
    readonly auditSessionId: number;
    readonly accountGeneration: string;
}
export declare function parseMainRootFamilyPrincipal(raw: unknown): Readonly<MainRootFamilyPrincipal>;
export interface MainRootFamilyReview {
    readonly version: 1;
    readonly purpose: typeof MAIN_ROOT_FAMILY_PURPOSE;
    /** Consent to prepare a request, never authority to create a pool or fence a writer. */
    readonly authorizationScope: 'pending-only';
    readonly authorityId: string;
    readonly operationId: string;
    readonly challengeId: string;
    readonly profileId: string;
    readonly principal: Readonly<MainRootFamilyPrincipal>;
    readonly deadline: Readonly<{
        domainId: string;
        qualificationEpoch: number;
        notBefore: number;
        validUntil: number;
    }>;
    readonly targets: readonly Readonly<{
        family: string;
        scopeRule: string;
    }>[];
}
export declare function parseMainRootFamilyEnrollmentReview(raw: unknown): Readonly<MainRootFamilyReview>;
export declare function mainRootFamilyTargets(): MainRootFamilyReview['targets'];
export interface MainRootFamilyEnrollmentRecord {
    readonly version: 1;
    readonly purpose: typeof MAIN_ROOT_FAMILY_PURPOSE;
    readonly state: 'pending';
    readonly phase: 'prepared' | 'authorizing' | 'authorized' | 'failed' | 'unknown' | 'cancel_requested' | 'cancelled';
    readonly boot: string;
    readonly requestId: string;
    readonly review: Readonly<MainRootFamilyReview>;
    readonly approval?: Readonly<{
        uid: number;
        auditSessionId: number;
        reviewHash: string;
    }>;
}
export declare function parseMainRootFamilyEnrollmentRecord(raw: unknown): Readonly<MainRootFamilyEnrollmentRecord>;
export declare function mainRootFamilyReviewBytes(review: Readonly<MainRootFamilyReview>): Buffer;
export declare function mainRootFamilyReviewHash(review: Readonly<MainRootFamilyReview>): string;
export declare function mainRootFamilyIntentKey(record: Readonly<MainRootFamilyEnrollmentRecord>): string;
export declare function mainRootFamilyLogicalKey(authorityId: string, principal: Readonly<MainRootFamilyPrincipal>): string;
export declare function parseMainRootFamilyRequest(raw: unknown, mode: 'prepare' | 'read' | 'mutation'): Record<string, any>;
