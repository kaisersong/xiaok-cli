import type Database from '../../../utils/builtin-sqlite.js';
export declare const SESSION_STORE_SCHEMA_VERSION = 3;
export declare function applySessionStoreSchema(db: Database.Database): void;
