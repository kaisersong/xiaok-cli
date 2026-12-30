import { createRoomTurnCustody } from '../verification/original-sdk-custody.js';
type Metadata = {
    box: object;
    stock: ReturnType<typeof createRoomTurnCustody>;
    entered: boolean;
    raw: unknown[];
};
/** Visible callback metadata only. Its fixed consumer releases no process,
 * stream, database or business resource and confers no execution authority. */
export declare function createContinuityCallbackCustody(): Readonly<{
    capture: (fn: Function) => Metadata;
    invoke: (fn: Function, receiver: unknown, args: unknown[]) => unknown;
    waitPhysicalKnown: () => Promise<void>;
    assertPhysicalKnown: () => void;
}>;
export {};
