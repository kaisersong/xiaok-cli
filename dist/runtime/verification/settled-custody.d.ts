import { type RoomTurnCustody } from './original-sdk-custody.js';
/** Drop bookkeeping only after the original custody reports no active root,
 * tail, held resource or unknown. This conveys no execution/Native authority. */
export declare function releasePhysicallyKnownCustody(owned: RoomTurnCustody[], stock: RoomTurnCustody): void;
