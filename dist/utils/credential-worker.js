import { sessionCredentials } from './system-credentials.js';
import { parentPort, workerData } from 'node:worker_threads';
import { ProtectedJsonFile, protectedJsonDigest } from './protected-json.js';
const allowed = new Set(['credential_migration_required', 'credential_invalid_input', 'credential_store_unavailable', 'credential_missing', 'credential_binding_invalid', 'credential_path_unsafe', 'credential_config_busy', 'credential_config_corrupt', 'credential_reserved_input', 'credential_config_changed', 'credential_cancelled', 'credential_store_full', 'credential_worker_required']);
let allowedLegacy = false;
const backend = sessionCredentials(() => allowedLegacy);
function handle(data) {
    const state = new Int32Array(data.state);
    allowedLegacy = data.allowLegacy === true;
    try {
        if (Atomics.load(state, 0) === 1)
            throw Error('credential_cancelled');
        const store = new ProtectedJsonFile(data.file, backend);
        const commit = () => { if (Atomics.compareExchange(state, 0, 0, 2) !== 0)
            throw Error('credential_cancelled'); };
        let result;
        if (data.operation === 'save') {
            const receipt = store.save(data.value, data.expectedHash, commit);
            result = { value: data.value, ...receipt };
        }
        else {
            let stable = false;
            let value, digest = '', backupDigest = '';
            for (let i = 0; i < 3; i++) {
                const before = protectedJsonDigest(data.file), beforeBackup = protectedJsonDigest(data.file + '.bak');
                value = store.read();
                digest = protectedJsonDigest(data.file);
                backupDigest = protectedJsonDigest(data.file + '.bak');
                if (before === digest && beforeBackup === backupDigest) {
                    stable = true;
                    break;
                }
            }
            if (!stable)
                throw Error('credential_config_changed');
            result = { value, digest, backupDigest };
        }
        parentPort.postMessage({ ok: true, result });
    }
    catch (error) {
        const code = error instanceof Error ? error.message : '';
        parentPort.postMessage({ ok: false, error: allowed.has(code) ? code : 'credential_store_unavailable' });
    }
    finally {
        allowedLegacy = false;
    }
}
if (workerData?.session === true)
    parentPort.on('message', handle);
else
    handle(workerData);
