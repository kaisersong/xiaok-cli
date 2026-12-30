import { type GithubEntry, type GithubRepository } from './dsh-github-read-data.js';
export interface GithubRepositoryCandidate {
    owner: string;
    repo: string;
}
export declare function parseGithubRepositoryCandidate(raw: unknown): GithubRepositoryCandidate;
export interface GithubSetupRepositoryPlan {
    schemaVersion: 1;
    kind: 'repository_discovery';
    method: 'GET';
    origin: 'https://api.github.com';
    pathname: string;
    query: readonly [];
    boundRepository: null;
    candidateRepository: GithubRepositoryCandidate;
    parentIssue: null;
    expectedBody: '';
    planHash: string;
}
export declare function planGithubSetupRepositoryGet(raw: unknown): GithubSetupRepositoryPlan;
export interface GithubSetupRepositoryPage {
    kind: 'repository_discovery';
    completeness: 'complete' | 'partial';
    rawBodyHash: string;
    entry: GithubEntry<GithubRepository>;
}
export declare function decodeGithubSetupRepository(raw: unknown): GithubSetupRepositoryPage;
import { type GithubBoundRepository, type GithubObjectV1 } from './dsh-github-read-data.js';
export interface GithubIssueIdentityPlan {
    schemaVersion: 1;
    kind: 'issue_identity';
    method: 'GET';
    origin: 'https://api.github.com';
    pathname: string;
    query: readonly [];
    boundRepository: GithubBoundRepository;
    parentIssue: null;
    commentId: null;
    page: null;
    since: null;
    labelNames: readonly [];
    expectedBody: '';
    expectedIssueId: string;
    issueNumber: number;
    planHash: string;
}
export declare function planGithubIssueIdentityGet(raw: unknown): GithubIssueIdentityPlan;
export interface GithubIssueIdentityPage {
    kind: 'issue_identity';
    completeness: 'complete' | 'partial';
    rawBodyHash: string;
    entry: GithubEntry<GithubObjectV1>;
}
export declare function decodeGithubIssueIdentity(raw: unknown): GithubIssueIdentityPage;
