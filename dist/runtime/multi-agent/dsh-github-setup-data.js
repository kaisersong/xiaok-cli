import { captureGithubReadData, captureGithubOpaqueRecord, githubReadRecord as record, githubReadFields as fields, githubReadTest as test, githubReadHash as hash, githubReadId as id, githubReadText as text, githubReadFreeze as freeze, githubReadFail as fail, decodeGithubProviderBytes } from './dsh-github-read-data.js';
import { types } from 'node:util';
const apply = Reflect.apply, lower = String.prototype.toLowerCase, safeInteger = Number.isSafeInteger;
const descriptor = Object.getOwnPropertyDescriptor, own = Object.hasOwn, isProxy = types.isProxy;
export function parseGithubRepositoryCandidate(raw) { const r = record(captureGithubReadData(raw)); fields(r, ['owner', 'repo']); if (typeof r.owner !== 'string' || !test(/^[A-Za-z0-9-]{1,39}$/, r.owner) || typeof r.repo !== 'string' || !test(/^[A-Za-z0-9_.-]{1,100}$/, r.repo) || r.repo === '.' || r.repo === '..')
    fail(); return freeze({ owner: apply(lower, r.owner, []), repo: apply(lower, r.repo, []) }); }
export function planGithubSetupRepositoryGet(raw) { const candidateRepository = parseGithubRepositoryCandidate(raw), data = { schemaVersion: 1, kind: 'repository_discovery', method: 'GET', origin: 'https://api.github.com', pathname: `/repos/${candidateRepository.owner}/${candidateRepository.repo}`, query: [], boundRepository: null, candidateRepository, parentIssue: null, expectedBody: '' }; return freeze({ ...data, planHash: hash('dsh-github-setup-repository-plan-v1', data) }); }
export function decodeGithubSetupRepository(raw) {
    const r = captureGithubOpaqueRecord(raw, ['candidateRepository', 'bytes', 'maxBytes']);
    const slot = descriptor(r, 'bytes');
    if (!slot || !own(slot, 'value'))
        fail();
    const candidate = parseGithubRepositoryCandidate(r.candidateRepository), parsed = decodeGithubProviderBytes(slot.value, r.maxBytes);
    let entry;
    try {
        const value = record(parsed.value), owner = record(value.owner), repository = { id: id(value.id), nodeId: text(value.node_id), owner: text(owner.login), repo: text(value.name), ownerId: id(owner.id) };
        entry = apply(lower, repository.owner, []) === candidate.owner && apply(lower, repository.repo, []) === candidate.repo ? { kind: 'value', value: repository } : { kind: 'unavailable', reason: 'SCOPE_MISMATCH' };
    }
    catch {
        entry = { kind: 'unavailable', reason: 'PROVIDER_OBJECT_INVALID' };
    }
    return freeze({ kind: 'repository_discovery', completeness: entry.kind === 'value' ? 'complete' : 'partial', rawBodyHash: parsed.rawBodyHash, entry });
}
import { parseGithubBoundRepository, decodeGithubObject } from './dsh-github-read-data.js';
export function planGithubIssueIdentityGet(raw) {
    const r = record(captureGithubReadData(raw));
    fields(r, ['boundRepository', 'expectedIssueId', 'issueNumber']);
    const bound = parseGithubBoundRepository(r.boundRepository), expectedIssueId = id(r.expectedIssueId);
    if (typeof r.expectedIssueId !== 'string' || typeof r.issueNumber !== 'number' || !safeInteger(r.issueNumber) || r.issueNumber < 1)
        fail();
    const data = { schemaVersion: 1, kind: 'issue_identity', method: 'GET', origin: 'https://api.github.com', pathname: `/repos/${bound.owner}/${bound.repo}/issues/${r.issueNumber}`, query: [], boundRepository: bound, parentIssue: null, commentId: null, page: null, since: null, labelNames: [], expectedBody: '', expectedIssueId, issueNumber: r.issueNumber };
    return freeze({ ...data, planHash: hash('dsh-github-issue-identity-plan-v1', data) });
}
export function decodeGithubIssueIdentity(raw) {
    const r = captureGithubOpaqueRecord(raw, ['boundRepository', 'expectedIssueId', 'issueNumber', 'bytes', 'maxBytes', 'representationTag']), plan = planGithubIssueIdentityGet({ boundRepository: r.boundRepository, expectedIssueId: r.expectedIssueId, issueNumber: r.issueNumber }), parsed = decodeGithubProviderBytes(r.bytes, r.maxBytes);
    let entry = decodeGithubObject({ schemaVersion: 1, kind: 'issue', raw: parsed.value, boundRepository: plan.boundRepository, parentIssue: null, representationTag: r.representationTag });
    if (entry.kind === 'value' && (entry.value.objectId !== plan.expectedIssueId || entry.value.issueNumber !== plan.issueNumber))
        entry = { kind: 'unavailable', reason: 'SCOPE_MISMATCH' };
    return freeze({ kind: 'issue_identity', completeness: entry.kind === 'unavailable' || entry.kind === 'value' && entry.value.completeness !== 'complete' ? 'partial' : 'complete', rawBodyHash: parsed.rawBodyHash, entry });
}
