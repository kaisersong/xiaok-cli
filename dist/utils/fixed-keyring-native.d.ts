type EntryConstructor = typeof import('@napi-rs/keyring').Entry;
/** Fixed locked Native packages only. No generated JS loader or env-selected path. */
export declare function loadFixedKeyringEntry(): EntryConstructor;
export {};
