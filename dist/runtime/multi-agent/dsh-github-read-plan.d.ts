import { type GithubBoundRepository, type GithubParentIssue, type GithubRequestKind } from './dsh-github-read-data.js';
type Bound = {
    schemaVersion: 1;
    boundRepository: GithubBoundRepository;
};
export type GithubGetInput = {
    schemaVersion: 1;
    kind: 'user';
    boundRepository: null;
} | (Bound & {
    kind: 'repository';
}) | (Bound & {
    kind: 'labels' | 'events';
    page: number;
}) | (Bound & {
    kind: 'issues';
    page: number;
    since: string | null;
    labelNames: readonly string[];
}) | (Bound & {
    kind: 'issue';
    parentIssue: GithubParentIssue;
}) | (Bound & {
    kind: 'issue_comments';
    parentIssue: GithubParentIssue;
    page: number;
    since: string | null;
}) | (Bound & {
    kind: 'comment';
    parentIssue: GithubParentIssue;
    commentId: string;
});
export interface GithubGetPlan {
    schemaVersion: 1;
    kind: GithubRequestKind;
    method: 'GET';
    origin: 'https://api.github.com';
    pathname: string;
    query: readonly (readonly [string, string])[];
    boundRepository: GithubBoundRepository | null;
    parentIssue: GithubParentIssue | null;
    commentId: string | null;
    page: number | null;
    since: string | null;
    labelNames: readonly string[];
    expectedBody: '';
    planHash: string;
}
export type GithubNextPage = Readonly<{
    kind: 'next';
    plan: GithubGetPlan;
} | {
    kind: 'end';
    pagination: 'page_end';
    history: 'unknown';
} | {
    kind: 'unknown';
    reason: 'LINK_INVALID' | 'PAGE_LIMIT';
}>;
/** Finite GET data only. This does not authorize or perform a request. */
export declare function planGithubGet(input: unknown): Readonly<GithubGetPlan>;
/** Link end is a page observation; it never certifies an event history. */
export declare function planGithubNextPage(previousInput: unknown, link: string | null, boundInput: unknown): GithubNextPage;
export {};
