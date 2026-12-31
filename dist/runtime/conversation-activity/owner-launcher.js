import { resolveNodeChildRuntime, nodeChildArgs } from '../node-child-runtime.js';
import { chmodPrivateActivityFile, writePrivateActivityFile, ensurePrivateActivityFile } from './storage-permissions.js';
import { ACTIVITY_STORAGE_NAMES } from './storage-permissions.js';
import './owner-entry.js';
import { spawn } from 'node:child_process';
import { renameSync, openSync, closeSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { ConversationActivityOwnerClient } from './owner-client.js';
import { retireOutdatedOwner } from './owner-retire.js';
import { ACTIVITY_OWNER_GENERATION, activityOwnerAddress } from './owner-protocol.js';
import { activityOwnerConfigDigest } from './owner-runtime.js';
/** Only operational environment is inherited by the long-lived owner. */
export function buildActivityOwnerEnv(parent, platform = process.platform) {
    const allowed = new Set(['PATH', 'Path', 'HOME', 'USER', 'LOGNAME', 'SHELL', 'TMPDIR', 'TEMP', 'TMP', 'TZ', 'LANG', 'LANGUAGE',
        'DISPLAY', 'WAYLAND_DISPLAY', 'DBUS_SESSION_BUS_ADDRESS', 'XDG_RUNTIME_DIR', 'XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'XDG_CACHE_HOME',
        'NODE_OPTIONS', 'NODE_EXTRA_CA_CERTS', 'SSL_CERT_FILE', 'SSL_CERT_DIR', 'HTTP_PROXY', 'HTTPS_PROXY', 'NO_PROXY', 'http_proxy', 'https_proxy', 'no_proxy']);
    if (platform === 'win32')
        for (const name of ['USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'SystemRoot', 'SYSTEMROOT', 'windir', 'ComSpec', 'PATHEXT', 'HOMEDRIVE', 'HOMEPATH'])
            allowed.add(name);
    return Object.fromEntries(Object.entries(parent).filter(([name, value]) => value !== undefined && (allowed.has(name) || name.startsWith('LC_') || name.startsWith('XIAOK_') && !/KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL/i.test(name))));
}
/** Native callers attach instead of competing for a writer. An outdated owner
 * may be retired after identity checks; RPC mutations are never retried. */
export async function ensureConversationActivityOwner(config, options = {}) {
    const address = activityOwnerAddress(config.dataRoot);
    const normalized = { ...config, dataRoot: address.dataRoot };
    const expectedDigest = activityOwnerConfigDigest(normalized);
    const attach = async () => {
        const client = new ConversationActivityOwnerClient(address.dataRoot, 'producer', options.instanceId);
        try {
            const status = await client.request('status');
            if (status.profileId !== config.profileId)
                throw new Error('activity_owner_profile_mismatch');
            if (typeof status.generation !== 'number' || status.generation < ACTIVITY_OWNER_GENERATION) {
                const outcome = await (options.retire ?? retireOutdatedOwner)(address.dataRoot, status);
                if (outcome === 'retired') {
                    options.onLegacyOwner?.('replaced');
                    throw new Error('activity_owner_retired');
                }
                if (outcome === 'kept_pending')
                    options.onLegacyOwner?.('reused_pending');
                return client;
            }
            if (status.configDigest !== expectedDigest)
                throw new Error('activity_owner_config_mismatch');
            if (status.ready === false)
                throw new Error('activity_owner_initializing');
            if (options.nativeSource && config.identity.kind === 'desktop' && status.nativeSourceProtocol === 1)
                try {
                    const connection = await client.authorizeNativeSource();
                    client.assertNativeConnectionCurrent(connection);
                }
                catch (error) {
                    options.onNativeSourceUnavailable?.(error);
                }
            return client;
        }
        catch (error) {
            client.dispose();
            throw error;
        }
    };
    try {
        return await attach();
    }
    catch (error) {
        if (error instanceof Error && ['activity_owner_profile_mismatch', 'activity_owner_config_mismatch'].includes(error.message))
            throw error;
    }
    const configFile = join(address.dataRoot, ACTIVITY_STORAGE_NAMES.config);
    const temporary = `${configFile}.${randomUUID()}.tmp`;
    writePrivateActivityFile(temporary, JSON.stringify(normalized), true);
    renameSync(temporary, configFile);
    ensurePrivateActivityFile(join(address.dataRoot, ACTIVITY_STORAGE_NAMES.log));
    const logFile = openSync(join(address.dataRoot, ACTIVITY_STORAGE_NAMES.log), 'a', 0o600);
    let child;
    try {
        chmodPrivateActivityFile(join(address.dataRoot, ACTIVITY_STORAGE_NAMES.log));
        const runtime = resolveNodeChildRuntime(buildActivityOwnerEnv(process.env));
        child = (options.spawn ?? spawn)(options.executable ?? runtime.command, nodeChildArgs(runtime, [options.entryPath ?? fileURLToPath(new URL('./owner-entry.js', import.meta.url)), configFile]), {
            detached: true, stdio: ['ignore', logFile, logFile], windowsHide: true, env: runtime.env,
        });
    }
    finally {
        closeSync(logFile);
    }
    let spawnError;
    child.once('error', error => { spawnError = error; });
    let exitedAt;
    child.once('exit', () => { exitedAt = Date.now(); });
    child.unref();
    const deadline = Date.now() + (options.timeoutMs ?? 30_000);
    let lastError;
    while (Date.now() < deadline) {
        if (spawnError)
            throw spawnError;
        try {
            return await attach();
        }
        catch (error) {
            lastError = error;
        }
        if (spawnError)
            throw spawnError;
        if (exitedAt !== undefined && Date.now() - exitedAt >= 500)
            throw new Error('activity_owner_exited');
        await new Promise(resolve => setTimeout(resolve, 50));
    }
    throw lastError instanceof Error ? lastError : new Error('activity_owner_start_timeout');
}
