/** Carrier only, never an authority/role/classifier. Every effect consumer must
 * recognize the object in the original Main owner's private membership map.
 * A caller may carry a forged object; it must be rejected, not downgraded. */
export declare function runWithOriginalRootExecutionContext<T>(context: object, work: () => T): T;
export declare function readCurrentOriginalRootExecutionContext(): object | null;
