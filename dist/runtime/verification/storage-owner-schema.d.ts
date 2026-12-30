import type { Database } from '../../utils/builtin-sqlite.js';
import type { InstalledDeploymentManifest } from './deployment-manifest.js';
export declare function assertStorageOwnerSchema(database: Database, manifest: Readonly<InstalledDeploymentManifest>): void;
export declare function prepareStorageOwnerSchema(database: Database): void;
export declare function recordKSwarmStorageFeature(database: Database): void;
