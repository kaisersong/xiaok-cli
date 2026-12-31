import type { DatabaseSync } from 'node:sqlite';
import type { WorkProjection, WorkWatch } from './types.js';
import { type OrdinaryStateWitness } from './ordinary-attention-facts.js';
/** Fixed SQL primitives on the original store handle, inside its transaction. */
export declare function saveActivityProjectionLocked(db: DatabaseSync, watch: WorkWatch, next: WorkProjection, witness?: OrdinaryStateWitness | false): void;
export declare function refreshActivityCardLocked(db: DatabaseSync, watch: WorkWatch, projection: WorkProjection): void;
