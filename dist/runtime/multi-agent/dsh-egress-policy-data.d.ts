import { type DshARecord } from './dsh-admission-data.js';
/** A published user policy is configuration, never a body-dispatch permit. */
export declare function parseDshEgressPolicy(raw: unknown): DshARecord;
