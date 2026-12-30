interface ResourceContract {
    accept(value: unknown): boolean;
    consumer: Function;
    strictProxyGraph?: boolean;
    /** Fixed original producer resource classification, not an effect grant. */
    failureResource?: ResourceContract;
}
export interface RoomTurnCustody {
    current(): void;
    local(): void;
    accepted(): void;
    seal(): void;
    drain(): Promise<void>;
    waitKnown(): Promise<void>;
    waitPhysicalKnown(): Promise<void>;
    assertPhysicalKnown(): void;
    root<T>(work: () => Promise<T>): Promise<T>;
    sdk<T>(fn: Function, receiver: unknown, args: unknown[], resource?: ResourceContract): Promise<T>;
    consumeResource<T>(fn: Function, resource: object, args: unknown[]): Promise<T>;
    inventory(value: unknown): void;
    syncVoid(fn: Function, receiver: unknown, args: unknown[]): void;
}
export declare function assertRoomTurnCustody(value: unknown): asserts value is RoomTurnCustody;
/** Original composition bookkeeping only. Resource scanning inventories visible
 * slots; fixed body settlement does not certify hidden Native algorithms. */
export declare function createRoomTurnCustody(): RoomTurnCustody;
export {};
