import type { DatabaseSync } from 'node:sqlite';
import type { WorkWatch, WorkProjection } from './types.js';
import type { NativeTerminalAttentionInventory } from './native-attention-inventory-data.js';
/** Only the original verified event and this watch's own receipt can close a
 * terminal Native presentation. Idle/disconnection/snapshot is not this proof. */
export declare function nativeTerminalInventoryLocked(db: DatabaseSync, watch: WorkWatch, projection: WorkProjection): NativeTerminalAttentionInventory | null;
