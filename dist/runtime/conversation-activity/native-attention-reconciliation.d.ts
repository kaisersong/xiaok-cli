import type { DatabaseSync } from 'node:sqlite';
import type { WorkWatch, WorkProjection } from './types.js';
import { type NativeAttentionInventory } from './native-attention-inventory-data.js';
/** Original store transaction only. Input admission/current VM or authenticated
 * source lease is owned above this fixed SQL operation, never by these hashes. */
export declare function reconcileNativeInventoryLocked(db: DatabaseSync, watch: WorkWatch, projection: WorkProjection, inventory: NativeAttentionInventory): void;
