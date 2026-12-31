import { type DshARecord } from './dsh-admission-data.js';
export declare function parseDshSourceConfiguration(raw: unknown): DshARecord;
export declare function dshSourceScopeIdentity(raw: unknown): DshARecord;
export declare function dshSourceScopeKey(scope: unknown, identity: unknown): string;
export declare function dshSourceModeId(scopeKey: string): string;
export declare function dshSourceReadScopes(scope: unknown, configuration: DshARecord): readonly DshARecord[];
