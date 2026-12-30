import { type SourceSyncSdkKind } from '../../../runtime/task-host/source-sync-custody.js';
/** A context is custody of the original Task Store's SDK results, never a
 * filesystem grant. Invalid supplied contexts cannot fall back to legacy IO. */
export declare function sessionReadSdk(context: object | undefined, kind: SourceSyncSdkKind, method: Function, args: unknown[], receiver?: unknown): any;
export declare function sessionReadStatKind(stat: any, kind: 'file' | 'directory' | 'symlink'): boolean;
export declare function sessionReadMissing(error: unknown): boolean;
