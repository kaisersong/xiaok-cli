import { constants, existsSync, lstatSync, realpathSync, mkdirSync, openSync, closeSync, fstatSync, fchmodSync, readFileSync, writeFileSync, renameSync, rmSync, fsyncSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const empty = () => ({ version: 1, backend: 'file', entries: {} });
function fail(code) { throw Error('credential_' + code); }
const object = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const present = (path) => { try {
    lstatSync(path);
    return true;
}
catch (error) {
    if (error.code === 'ENOENT')
        return false;
    throw error;
} };
const identity = (path) => { const s = lstatSync(path); return `${s.dev}:${s.ino}`; };
function owned(stat) {
    if (process.platform !== 'win32' && stat.uid !== process.getuid?.())
        fail('path_unsafe');
}
/** Restrict the dedicated Windows bucket even for a custom config directory. */
export function protectCredentialPath(path, directory, platform = process.platform, run = spawnSync) {
    if (platform !== 'win32')
        return;
    const script = `$ErrorActionPreference='Stop'; $target=$env:XIAOK_CREDENTIAL_ACL_PATH; if($env:XIAOK_CREDENTIAL_ACL_DIRECTORY -eq '1'){$item=New-Object System.IO.DirectoryInfo($target)}else{$item=New-Object System.IO.FileInfo($target)}; if(-not $item.Exists){throw 'missing'}; if(($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){throw 'unsafe'}; $sid=[System.Security.Principal.WindowsIdentity]::GetCurrent().User; $owner=$item.GetAccessControl([System.Security.AccessControl.AccessControlSections]::Owner).GetOwner([System.Security.Principal.SecurityIdentifier]).Value; if($owner -ne $sid.Value -and $owner -ne 'S-1-5-32-544'){throw 'owner'}; if($env:XIAOK_CREDENTIAL_ACL_DIRECTORY -eq '1'){$acl=New-Object System.Security.AccessControl.DirectorySecurity; $inherit=[System.Security.AccessControl.InheritanceFlags]'ContainerInherit,ObjectInherit'}else{$acl=New-Object System.Security.AccessControl.FileSecurity; $inherit=[System.Security.AccessControl.InheritanceFlags]::None}; $acl.SetOwner($sid); $acl.SetAccessRuleProtection($true,$false); foreach($principal in @($sid.Value,'S-1-5-18','S-1-5-32-544')){$identity=New-Object System.Security.Principal.SecurityIdentifier($principal); $rule=New-Object System.Security.AccessControl.FileSystemAccessRule($identity,'FullControl',$inherit,[System.Security.AccessControl.PropagationFlags]::None,[System.Security.AccessControl.AccessControlType]::Allow); $acl.AddAccessRule($rule)}; $item.SetAccessControl($acl); $item.Refresh(); $check=$item.GetAccessControl([System.Security.AccessControl.AccessControlSections]'Owner,Access'); if(-not $check.AreAccessRulesProtected){throw 'inheritance'}; foreach($rule in $check.GetAccessRules($true,$true,[System.Security.Principal.SecurityIdentifier])){if($rule.AccessControlType -eq 'Allow' -and $rule.IdentityReference.Value -notin @($sid.Value,'S-1-5-18','S-1-5-32-544')){throw 'access'}}`;
    // Windows PowerShell 5.1 must not inherit a PowerShell 7 PSModulePath (a pwsh
    // parent makes 5.1 fail to load Microsoft.PowerShell.Security). The script uses
    // .NET SetAccessControl, not Set-Acl, which also writes the SACL and then needs
    // SeSecurityPrivilege that a normal (Medium integrity) process does not hold.
    const env = {};
    for (const [key, value] of Object.entries(process.env))
        if (key.toLowerCase() !== 'psmodulepath')
            env[key] = value;
    const result = run('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')], { env: { ...env, XIAOK_CREDENTIAL_ACL_PATH: path, XIAOK_CREDENTIAL_ACL_DIRECTORY: directory ? '1' : '0' }, stdio: 'pipe', windowsHide: true });
    if (result.error || result.status !== 0) {
        // No secret reaches this script; keep its own reason for support logs.
        const detail = String(result.stderr ?? '').replace(/_x000D__x000A_/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 2000);
        process.stderr.write(`xiaok: credential ACL failed for ${path}: status=${result.status} error=${result.error?.message ?? ''} ${detail}\n`);
        fail('path_unsafe');
    }
}
const protectedWindowsPaths = new Map();
function protectKnownPath(path, directory) {
    if (process.platform !== 'win32')
        return;
    const stamp = () => { const s = lstatSync(path); return `${s.dev}:${s.ino}:${s.ctimeMs}:${directory}`; };
    if (protectedWindowsPaths.get(path) === stamp())
        return;
    protectCredentialPath(path, directory);
    protectedWindowsPaths.set(path, stamp());
}
/** One private atomic vault. The config still holds only owner/field-bound UUIDs. */
export class CredentialStore {
    configRoot;
    keychain;
    vault;
    constructor(configRoot, keychain, vault) {
        this.configRoot = configRoot;
        this.keychain = keychain;
        this.vault = vault;
        if (process.type === 'browser')
            fail('worker_required');
    }
    directory(create) {
        const base = resolve(this.configRoot);
        if (!existsSync(base)) {
            if (!create)
                return;
            mkdirSync(base, { recursive: true });
        }
        const root = join(realpathSync(base), 'credentials');
        if (!present(root)) {
            if (!create)
                return;
            try {
                mkdirSync(root, { mode: 0o700 });
            }
            catch (error) {
                if (error.code !== 'EEXIST')
                    throw error;
            }
        }
        const stat = lstatSync(root);
        if (!stat.isDirectory() || stat.isSymbolicLink())
            fail('path_unsafe');
        owned(stat);
        if (process.platform === 'win32')
            protectKnownPath(root, true);
        else if ((stat.mode & 0o777) !== 0o700) {
            const fd = openSync(root, constants.O_RDONLY | (constants.O_DIRECTORY ?? 0) | (constants.O_NOFOLLOW ?? 0));
            try {
                const opened = fstatSync(fd);
                owned(opened);
                if (!opened.isDirectory() || opened.dev !== stat.dev || opened.ino !== stat.ino)
                    fail('path_unsafe');
                fchmodSync(fd, 0o700);
                if (identity(root) !== `${opened.dev}:${opened.ino}`)
                    fail('path_unsafe');
            }
            finally {
                closeSync(fd);
            }
        }
        return root;
    }
    checkFile(path) {
        const stat = lstatSync(path);
        if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1)
            fail('path_unsafe');
        owned(stat);
    }
    text(path, root) {
        const prior = identity(root);
        let fd;
        try {
            fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
        }
        catch (error) {
            if (error.code === 'ENOENT')
                return;
            if (['ELOOP', 'ENOTDIR'].includes(error.code ?? ''))
                fail('path_unsafe');
            throw error;
        }
        try {
            const stat = fstatSync(fd);
            if (!stat.isFile() || stat.nlink !== 1 || stat.size > 8 * 1024 * 1024)
                fail('path_unsafe');
            owned(stat);
            this.checkFile(path);
            if (process.platform === 'win32')
                protectKnownPath(path, false);
            else if ((stat.mode & 0o777) !== 0o600)
                fchmodSync(fd, 0o600);
            const result = readFileSync(fd, 'utf8'), after = fstatSync(fd), current = lstatSync(path);
            if (after.size !== stat.size || after.mtimeMs !== stat.mtimeMs || after.dev !== current.dev || after.ino !== current.ino || identity(root) !== prior)
                fail('config_changed');
            return result;
        }
        finally {
            closeSync(fd);
        }
    }
    read(root) {
        root ??= this.directory(false);
        if (!root)
            return empty();
        const text = this.text(join(root, 'store.json'), root);
        if (text === undefined)
            return empty();
        let raw;
        try {
            raw = JSON.parse(text);
        }
        catch {
            fail('config_corrupt');
        }
        if (object(raw) && raw.version === 2) {
            if (Object.keys(raw).sort().join(',') !== 'backend,keyId,sealed,version' || raw.backend !== 'keychain' ||
                typeof raw.keyId !== 'string' || !UUID.test(raw.keyId) || typeof raw.sealed !== 'string')
                fail('config_corrupt');
            return raw;
        }
        if (!object(raw) || Object.keys(raw).sort().join(',') !== 'backend,entries,version' || raw.version !== 1 || !['file', 'keychain'].includes(String(raw.backend)) || !object(raw.entries))
            fail('config_corrupt');
        for (const [id, value] of Object.entries(raw.entries))
            if (!UUID.test(id) || typeof value !== 'string')
                fail('config_corrupt');
        if (raw.backend === 'keychain' && Object.keys(raw.entries).length)
            fail('config_corrupt');
        return raw;
    }
    write(root, state, guard) {
        const serialized = JSON.stringify(state);
        if (Buffer.byteLength(serialized) > 8 * 1024 * 1024)
            fail('store_full');
        guard();
        const prior = identity(root), file = join(root, 'store.json'), temporary = join(root, '.store-' + randomUUID());
        let fd;
        try {
            if (existsSync(file))
                this.checkFile(file);
            fd = openSync(temporary, 'wx', 0o600);
            protectKnownPath(temporary, false);
            writeFileSync(fd, serialized);
            fsyncSync(fd);
            closeSync(fd);
            fd = undefined;
            guard();
            if (identity(root) !== prior)
                fail('path_unsafe');
            if (existsSync(file))
                this.checkFile(file);
            renameSync(temporary, file);
            // A failed post-commit confirmation is reported; never roll back a newer state.
            guard();
            if (JSON.stringify(this.read(root)) !== serialized)
                fail('config_changed');
            guard();
        }
        finally {
            if (fd !== undefined)
                closeSync(fd);
            rmSync(temporary, { force: true });
        }
    }
    locked(body) {
        const root = this.directory(true), rootIdentity = identity(root), lock = join(root, '.lock'), owner = join(lock, 'owner.json'), nonce = randomUUID();
        let lockIdentity, ownerPublished = false;
        const guard = () => {
            const directoryStat = lstatSync(root);
            owned(directoryStat);
            if (identity(root) !== rootIdentity || !directoryStat.isDirectory() || directoryStat.isSymbolicLink())
                fail('config_changed');
            if (lockIdentity !== undefined) {
                const lockStat = lstatSync(lock);
                owned(lockStat);
                if (!lockStat.isDirectory() || lockStat.isSymbolicLink() || `${lockStat.dev}:${lockStat.ino}` !== lockIdentity)
                    fail('config_changed');
                if (ownerPublished) {
                    let ownerNonce;
                    try {
                        ownerNonce = JSON.parse(this.text(owner, lock) ?? '').nonce;
                    }
                    catch {
                        fail('config_changed');
                    }
                    if (ownerNonce !== nonce)
                        fail('config_changed');
                }
            }
        };
        for (let attempt = 0;; attempt++) {
            try {
                guard();
                mkdirSync(lock, { mode: 0o700 });
                const acquired = lstatSync(lock);
                if (!acquired.isDirectory() || acquired.isSymbolicLink())
                    fail('path_unsafe');
                owned(acquired);
                lockIdentity = `${acquired.dev}:${acquired.ino}`;
                guard();
                protectKnownPath(lock, true);
                guard();
                break;
            }
            catch (error) {
                if (error.code !== 'EEXIST')
                    throw error;
                const stat = lstatSync(lock);
                if (!stat.isDirectory() || stat.isSymbolicLink())
                    fail('path_unsafe');
                owned(stat);
                let raw, previous;
                try {
                    raw = this.text(owner, lock);
                    previous = JSON.parse(raw ?? '');
                    if (!Number.isSafeInteger(previous.pid) || previous.pid <= 0 || typeof previous.nonce !== 'string')
                        throw Error();
                }
                catch {
                    fail('config_busy');
                }
                let dead = false;
                try {
                    process.kill(previous.pid, 0);
                }
                catch (e) {
                    dead = e.code === 'ESRCH';
                }
                if (!dead || attempt > 0)
                    fail('config_busy');
                const priorLock = identity(lock), claim = join(lock, 'reaper.json');
                let claimed = false;
                try {
                    try {
                        writeFileSync(claim, nonce, { flag: 'wx', mode: 0o600 });
                        claimed = true;
                    }
                    catch {
                        fail('config_busy');
                    }
                    guard();
                    if (identity(lock) !== priorLock || this.text(owner, lock) !== raw)
                        fail('config_busy');
                    try {
                        process.kill(previous.pid, 0);
                        fail('config_busy');
                    }
                    catch (error) {
                        if (error.code !== 'ESRCH')
                            throw error;
                    }
                    const stale = lock + '.stale-' + nonce;
                    renameSync(lock, stale);
                    rmSync(stale, { recursive: true });
                }
                finally {
                    if (claimed) {
                        try {
                            if (identity(lock) === priorLock && readFileSync(claim, 'utf8') === nonce)
                                rmSync(claim);
                        }
                        catch { }
                    }
                }
            }
        }
        try {
            writeFileSync(owner, JSON.stringify({ pid: process.pid, nonce }), { flag: 'wx', mode: 0o600 });
            ownerPublished = true;
            guard();
            const result = body(this.read(root), root, guard);
            guard();
            return result;
        }
        finally {
            try {
                guard();
                if (JSON.parse(this.text(owner, lock) ?? '').nonce === nonce) {
                    rmSync(owner);
                    rmSync(lock, { recursive: true });
                }
            }
            catch { /* Unverifiable locks remain closed. */ }
        }
    }
    kind() { return this.read().backend; }
    entries(state, root) {
        if (state.version === 1)
            return state.entries;
        if (!this.vault)
            fail('store_unavailable');
        const values = this.vault.open(state, root);
        if (!object(values) || Object.entries(values).some(([id, v]) => !UUID.test(id) || typeof v !== 'string'))
            fail('config_corrupt');
        return values;
    }
    persist(state, root, guard, entries) {
        const next = state.backend === 'keychain' && this.vault
            ? this.vault.seal(entries, root, state.version === 2 ? state.keyId : undefined)
            : { version: 1, backend: state.backend, entries };
        this.write(root, next, guard);
    }
    get(id) {
        if (!UUID.test(id))
            fail('invalid_input');
        const root = this.directory(false), state = this.read(root);
        if (state.backend === 'keychain' && !this.vault) {
            if (state.version === 2)
                fail('store_unavailable');
            return this.nativeGet(id);
        }
        if (root) {
            const values = this.entries(state, root);
            if (Object.hasOwn(values, id))
                return values[id];
        }
        return this.locked((current, dir, guard) => {
            const values = this.entries(current, dir);
            if (Object.hasOwn(values, id))
                return values[id];
            if (current.backend === 'keychain' && !this.vault)
                return this.nativeGet(id);
            if (this.vault && !this.vault.allowLegacy(current.backend))
                fail('migration_required');
            const legacy = this.nativeGet(id);
            if (legacy === null)
                return null;
            values[id] = legacy;
            this.persist(current, dir, guard, values);
            return legacy;
        });
    }
    put(id, value) {
        if (!UUID.test(id) || typeof value !== 'string')
            fail('invalid_input');
        this.locked((state, root, guard) => {
            const values = this.entries(state, root);
            if (state.backend === 'keychain' && !this.vault) {
                this.nativePut(id, value);
                guard();
                return;
            }
            values[id] = value;
            this.persist(state, root, guard, values);
        });
    }
    select(kind) {
        if (kind !== 'file' && kind !== 'keychain')
            fail('invalid_input');
        this.locked((state, root, guard) => {
            if (state.backend === kind)
                return;
            const values = this.entries(state, root);
            if (kind === 'keychain' && this.vault) {
                this.write(root, this.vault.seal(values, root), guard);
                return;
            }
            if (kind === 'keychain')
                for (const [id, value] of Object.entries(values))
                    this.nativePut(id, value);
            this.write(root, { version: 1, backend: kind, entries: state.version === 2 ? values : {} }, guard);
        });
    }
    nativeGet(id) { try {
        return this.keychain.get(id);
    }
    catch {
        fail('store_unavailable');
    } }
    nativePut(id, value) { try {
        this.keychain.put(id, value);
        if (this.keychain.get(id) !== value)
            fail('store_unavailable');
    }
    catch {
        fail('store_unavailable');
    } }
}
