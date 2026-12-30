type RecordData = Record<string, unknown>;
export declare function githubReadFail(): never;
export declare const githubReadOwn: (o: object, v: PropertyKey) => boolean;
export declare function githubReadTest(regex: RegExp, value: string): boolean;
export declare function githubReadMap<T, R>(values: readonly T[], fn: (value: T) => R): R[];
export declare function githubReadSome<T>(values: readonly T[], fn: (value: T) => unknown): boolean;
export declare function githubReadIncludes<T>(values: readonly T[], value: unknown): boolean;
export declare function githubReadSort<T>(values: T[], compare?: (a: T, b: T) => number): T[];
export declare function githubReadAppend<T>(values: T[], value: T): void;
export declare function githubReadJoin(values: readonly string[], separator: string): string;
export declare function githubReadUnique(values: readonly string[]): boolean;
/** Descriptor capture for this protocol. Does not execute getters, Proxy traps or toJSON. */
export declare function captureGithubReadData(input: unknown): unknown;
/** Shallow fixed-shape host options/opaque-reference capture; does not grant membership. */
export declare function captureGithubOpaqueRecord(raw: unknown, names: readonly string[]): RecordData;
export declare function githubReadRecord(value: unknown): RecordData;
export declare function githubReadFields(value: RecordData, names: readonly string[]): void;
export declare function githubReadText(value: unknown, maximum?: number): string;
export declare function githubReadId(value: unknown): string;
export declare function githubReadTimestamp(value: unknown): string;
export declare function githubReadFreeze<T>(value: T): T;
export declare function githubReadHash(domain: string, value: unknown): string;
export interface GithubBoundRepository {
    repositoryId: string;
    nodeId: string;
    owner: string;
    repo: string;
}
export interface GithubParentIssue {
    repositoryId: string;
    issueId: string;
    nodeId: string;
    number: number;
    isPullRequest: boolean;
}
export declare function parseGithubBoundRepository(input: unknown): GithubBoundRepository;
export declare function parseGithubParentIssue(input: unknown, bound: GithubBoundRepository): GithubParentIssue;
export type GithubRequestKind = 'user' | 'repository' | 'labels' | 'issues' | 'issue' | 'issue_comments' | 'comment' | 'events';
export interface GithubUser {
    id: string;
    nodeId: string;
    login: string;
}
export interface GithubRepository {
    id: string;
    nodeId: string;
    owner: string;
    repo: string;
    ownerId: string;
}
export interface GithubLabel {
    id: string;
    nodeId: string;
    name: string;
}
export interface GithubObjectV1 {
    objectKind: 'issue' | 'comment';
    objectId: string;
    nodeId: string;
    repositoryId: string;
    issueId: string;
    issueNodeId: string;
    issueNumber: number;
    authorId: string | null;
    authorNodeId: string | null;
    title: string | null;
    body: string | null;
    createdAt: string;
    updatedAt: string;
    labelIds: readonly string[];
    state: 'open' | 'closed' | null;
    locked: boolean | null;
    representationTag: string;
    contentHash: string;
    completeness: 'complete' | 'partial';
    partialReasons: readonly ('AUTHOR_UNKNOWN' | 'BODY_UNAVAILABLE')[];
}
export type GithubEntry<T> = Readonly<{
    kind: 'value';
    value: T;
} | {
    kind: 'excluded';
    reason: 'PULL_REQUEST' | 'OTHER_EVENT';
    objectId: string | null;
} | {
    kind: 'unavailable';
    reason: 'PROVIDER_OBJECT_INVALID' | 'SCOPE_MISMATCH';
}>;
export interface GithubEvent {
    eventId: string;
    eventType: 'IssuesEvent' | 'IssueCommentEvent';
    action: string;
    actorId: string | null;
    repositoryId: string;
    repositoryName: string;
    createdAt: string;
    object: GithubObjectV1;
}
export interface GithubObjectInput {
    schemaVersion: 1;
    kind: 'issue' | 'comment';
    raw: unknown;
    boundRepository: GithubBoundRepository;
    parentIssue: GithubParentIssue | null;
    representationTag: string;
}
export declare function decodeGithubObject(input: unknown): GithubEntry<GithubObjectV1>;
export interface GithubPageInput {
    schemaVersion: 1;
    kind: GithubRequestKind;
    boundRepository: GithubBoundRepository | null;
    parentIssue: GithubParentIssue | null;
    bytes: Uint8Array;
    maxBytes: number;
    representationTag: string | null;
}
type PageMeta = {
    completeness: 'complete' | 'partial';
    rawBodyHash: string;
};
export type GithubDecodedPage = Readonly<PageMeta & ({
    kind: 'user';
    entry: GithubEntry<GithubUser>;
} | {
    kind: 'repository';
    entry: GithubEntry<GithubRepository>;
} | {
    kind: 'labels';
    entries: readonly GithubEntry<GithubLabel>[];
} | {
    kind: 'events';
    entries: readonly GithubEntry<GithubEvent>[];
} | {
    kind: 'issues' | 'issue_comments';
    entries: readonly GithubEntry<GithubObjectV1>[];
} | {
    kind: 'issue' | 'comment';
    entry: GithubEntry<GithubObjectV1>;
})>;
/** Shared bounded original-byte parser for fixed GitHub response decoders. Data only. */
export declare function decodeGithubProviderBytes(bytes: unknown, maxBytes: number): {
    value: unknown;
    rawBodyHash: string;
};
export declare function decodeGithubPage(input: unknown): GithubDecodedPage;
export declare function localObject(input: unknown): GithubObjectV1;
export interface GithubMatchContext {
    schemaVersion: 1;
    boundRepository: GithubBoundRepository;
    parentIssue: GithubParentIssue;
    selector: {
        kind: 'issue_ids';
        issueIds: readonly string[];
    } | {
        kind: 'label_ids';
        match: 'all';
        labelIds: readonly string[];
        parentIssueLabelIds: readonly string[];
    };
    window: {
        effectiveAt: string;
        observationsEndAt: string;
        sourceSnapshotAt: string;
    };
    currentRepresentationTag: string;
    currentFreshness: 'current' | 'unknown';
    /** Completeness of this candidate's frozen selected content lists, not the event feed's global history. */
    pagination: 'complete' | 'partial' | 'unknown';
}
export type GithubCreationMatch = Readonly<{
    kind: 'matched';
    action: 'issue.created' | 'comment.created';
    eventId: string;
    eventCreatedAt: string;
    triggerActorId: string;
    objectAuthorId: string;
    repositoryId: string;
    objectId: string;
    eventPayloadHash: string;
    currentSnapshotHash: string;
    representationTag: string;
} | {
    kind: 'excluded';
    reason: 'PULL_REQUEST' | 'OUTSIDE_SELECTOR' | 'OTHER_ACTION';
} | {
    kind: 'unknown';
    reason: 'REPOSITORY_MISMATCH' | 'OBJECT_MISMATCH' | 'CONTENT_CHANGED' | 'CREATOR_MISMATCH' | 'FRESHNESS_UNPROVEN' | 'EVENT_PAYLOAD_INCOMPLETE' | 'SELECTED_PAGINATION_INCOMPLETE';
}>;
/** Compares normalized event/current data only. Caller facts never become authentication. */
export declare function matchGithubCreation(eventInput: unknown, currentInput: unknown, contextInput: unknown): GithubCreationMatch;
export declare function compareGithubRepresentations(previousInput: unknown, currentInput: unknown): 'same' | 'conflict' | 'incomparable' | 'different_object';
export {};
