import { type BigIntStats } from 'node:fs';
export declare function assertProfileDirectory(dataRoot: string): BigIntStats;
/** Bounded identity JSON, not a Native/source authority or Windows SID proof. */
export declare function readCapturedProfileJson(dataRoot: string, name: 'continuity-profile.json' | 'continuity-profile-migration.json'): unknown;
