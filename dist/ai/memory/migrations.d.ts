import Database from '../../utils/builtin-sqlite.js';
export declare function getSchemaVersion(db: Database.Database): number;
export declare function runMigrations(db: Database.Database): void;
