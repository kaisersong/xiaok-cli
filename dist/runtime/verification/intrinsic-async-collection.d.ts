export declare function createIntrinsicSet<T>(): Readonly<{
    readonly size: number;
    add(value: T): void;
    delete(value: T): void;
    has(value: T): boolean;
    snapshot(): T[];
}>;
/** Invoke every admitted local operation and join its actual standard Promise;
 * no mutable Set/Array iterator, map or Promise constructor is consulted. */
export declare function settleIntrinsicOperations<T, R = void>(items: readonly T[], work: (item: T) => Promise<R>): Promise<PromiseSettledResult<R>[]>;
export declare function appendIntrinsic<T>(items: T[], value: T): void;
/** Error aggregation must preserve every original reason even if a callback
 * changed Array.push, flatMap or the ambient iterator. */
export declare function aggregateIntrinsicErrors(errors: readonly unknown[], message: string): AggregateError;
