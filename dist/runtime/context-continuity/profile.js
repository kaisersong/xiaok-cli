import { resolveWindowsDesktopProfile } from './windows-profile.js';
import { readContinuityProfile, desktopContinuityScopeProfileId } from './profile-identity.js';
export { readContinuityProfile } from './profile-identity.js';
import { assertProfileDirectory, readCapturedProfileJson } from './profile-file.js';
import { readProfileDomainCensus } from './profile-probe.js';
import { closeSync, constants, existsSync, fsyncSync, mkdirSync, openSync, writeFileSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { join, resolve } from 'node:path';
import { userInfo } from 'node:os';
/** Identity metadata only. Main must serialize initialization before owners
 * start/migrate; this census never enrolls a Native/source or proves NoEscape. */
export function resolveDesktopProfile(dataRoot) {
    if (process.platform === 'win32')
        return resolveWindowsDesktopProfile(dataRoot);
    const legacy = createHash('sha256').update(resolve(dataRoot)).digest('hex'), aliasFile = join(dataRoot, 'continuity-profile-migration.json');
    try {
        const existing = existsSync(dataRoot);
        if (existing)
            assertProfileDirectory(dataRoot);
        const { domains: values, migrated } = existing ? readProfileDomainCensus(dataRoot) : { domains: [], migrated: false }, domains = new Set(values);
        let alias;
        if (existsSync(aliasFile)) {
            alias = readCapturedProfileJson(dataRoot, 'continuity-profile-migration.json');
            if (!alias || typeof alias !== 'object' || Array.isArray(alias) || !['version', 'profileId', 'legacyProfileId', 'osOwner'].every(key => Object.hasOwn(alias, key)))
                throw Error();
            if (alias.version !== 1 || typeof alias.profileId !== 'string' || typeof alias.legacyProfileId !== 'string' || typeof alias.osOwner !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(alias.profileId) || !/^[a-f0-9]{64}$/.test(alias.legacyProfileId) || alias.osOwner !== String(userInfo().uid))
                throw Error();
        }
        if (!alias && existsSync(join(dataRoot, 'continuity-profile.json')) && domains.has(legacy))
            throw Error('profile_identity_unavailable');
        const legacyProfileId = alias?.legacyProfileId ?? legacy;
        const requireExisting = Boolean(alias) || migrated || existsSync(join(dataRoot, 'continuity.sqlite')) || [...domains].some(id => id !== legacyProfileId);
        const profileId = loadContinuityProfile(dataRoot, { requireExisting });
        // Main's own scope rows for this UUID (desktopContinuityScopeProfileId) are this profile, not a foreign domain.
        const ownScope = desktopContinuityScopeProfileId(profileId);
        if (alias && alias.profileId !== profileId || [...domains].some(id => id !== legacyProfileId && id !== profileId && id !== ownScope))
            throw Error();
        if (!alias && domains.has(legacy)) {
            const fd = openSync(aliasFile, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | (constants.O_NOFOLLOW ?? 0), 0o600);
            try {
                writeFileSync(fd, JSON.stringify({ version: 1, profileId, legacyProfileId: legacy, osOwner: String(userInfo().uid) }));
                fsyncSync(fd);
            }
            finally {
                closeSync(fd);
            }
        }
        return { profileId, ...(alias !== undefined || domains.has(legacyProfileId) ? { legacyProfileId } : {}) };
    }
    catch (raw) {
        throw Error('profile_identity_unavailable', { cause: raw });
    }
}
/** A moved data root retains identity. Corruption never triggers adoption. */
export function loadContinuityProfile(dataRoot, options) {
    if (process.platform === 'win32')
        return resolveWindowsDesktopProfile(dataRoot, options).profileId;
    mkdirSync(dataRoot, { recursive: true, mode: 0o700 });
    assertProfileDirectory(dataRoot);
    const file = join(dataRoot, 'continuity-profile.json'), info = userInfo(), osOwner = String(info.uid);
    if (!options?.requireExisting)
        try {
            const fd = openSync(file, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | (constants.O_NOFOLLOW ?? 0), 0o600);
            try {
                writeFileSync(fd, JSON.stringify({ version: 1, profileId: randomUUID(), osOwner }));
                fsyncSync(fd);
            }
            finally {
                closeSync(fd);
            }
        }
        catch (error) {
            if (error.code !== 'EEXIST')
                throw Error('profile_identity_unavailable');
        }
    return readContinuityProfile(dataRoot);
}
