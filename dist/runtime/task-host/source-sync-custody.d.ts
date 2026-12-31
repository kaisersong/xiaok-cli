export type SourceSyncSdkKind = 'current' | 'lock-enter' | 'mkdir' | 'stat' | 'string' | 'void' | 'boolean' | 'clock' | 'random' | 'uuid' | 'fd-open' | 'fd-open-read' | 'fd-read' | 'fd-stat' | 'fd-close' | 'rename-temp' | 'link' | 'lock-release' | 'db-open' | 'db-exec' | 'db-close' | 'db-method' | 'db-open-state' | 'db-transaction' | 'pid-live' | 'callable' | 'unlink-temp' | 'stale-unlink';
type Consumer = (key: object, kind: SourceSyncSdkKind, method: Function, args: unknown[], receiver: unknown) => unknown;
export declare function registerSourceSyncCustodyOwner(owner: object, consumer: Consumer): void;
export declare function createSourceSyncCustodyContext(owner: object, key: object): object;
export declare function assertSourceSyncCustodyContext(context: unknown): void;
export declare function assertSourceSyncCustodyCurrent(context: unknown): void;
export declare function invokeSourceSyncSdk(context: unknown, kind: SourceSyncSdkKind, method: Function, args: unknown[], receiver?: unknown): unknown;
export {};
