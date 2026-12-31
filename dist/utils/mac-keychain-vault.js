import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from 'node:crypto';
const unavailable = () => Error('credential_store_unavailable');
const corrupt = () => Error('credential_config_corrupt');
// One instance per credential worker / CLI session. Never send the key over IPC.
export class MacKeychainVault {
    keys;
    allowLegacy;
    #denied = false;
    #session;
    constructor(keys, allowLegacy) {
        this.keys = keys;
        this.allowLegacy = allowLegacy;
    }
    unlock(id, create = false) {
        if (this.#denied)
            throw unavailable();
        if (this.#session?.id === id)
            return this.#session.key;
        try {
            const generated = create ? randomBytes(32).toString('base64') : undefined;
            if (generated)
                this.keys.put(id, generated);
            const encoded = this.keys.get(id);
            if (!encoded || (generated && generated !== encoded))
                throw unavailable();
            const key = Buffer.from(encoded, 'base64');
            if (key.length !== 32 || key.toString('base64') !== encoded)
                throw unavailable();
            this.#session?.key.fill(0);
            this.#session = { id, key };
            return key;
        }
        catch {
            // OS cancellation must not open another prompt for each queued config file.
            this.#denied = true;
            this.#session?.key.fill(0);
            this.#session = undefined;
            throw unavailable();
        }
    }
    seal(entries, root, keyId) {
        const id = keyId ?? randomUUID(), nonce = randomBytes(12);
        const cipher = createCipheriv('aes-256-gcm', this.unlock(id, !keyId), nonce);
        cipher.setAAD(Buffer.from(JSON.stringify(['xiaok-v2', root, id])));
        const body = Buffer.concat([cipher.update(JSON.stringify(entries), 'utf8'), cipher.final()]);
        return { version: 2, backend: 'keychain', keyId: id, sealed: Buffer.concat([nonce, cipher.getAuthTag(), body]).toString('base64') };
    }
    open(state, root) {
        const bytes = Buffer.from(state.sealed, 'base64');
        if (bytes.length < 30 || bytes.toString('base64') !== state.sealed)
            throw corrupt();
        const key = this.unlock(state.keyId);
        try {
            const decipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12));
            decipher.setAAD(Buffer.from(JSON.stringify(['xiaok-v2', root, state.keyId])));
            decipher.setAuthTag(bytes.subarray(12, 28));
            return JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString('utf8'));
        }
        catch {
            throw corrupt();
        }
    }
}
