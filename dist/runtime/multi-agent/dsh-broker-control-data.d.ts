export declare function readBrokerControlRejection(raw: unknown): string | undefined;
export declare function brokerAdmissionDigest(raw: unknown): string;
/** Protocol authentication checks the exact original request, not a caller
 * claimed receipt hash. It grants no Main/Broker/DSH authority on its own. */
export declare function readBrokerAdmissionReply(token: string, challenge: string, input: unknown, raw: unknown): Readonly<Record<string, unknown>>;
export declare function readBrokerBaselineReceipt(raw: unknown): Readonly<Record<string, unknown>>;
export declare function readBrokerFenceReceipt(raw: unknown): Readonly<Record<string, unknown>>;
/** One projection shared by the original producer, A transaction and cold
 * relation validator. Full original command hash remains separate. */
export declare function projectDshBrokerControlTarget(raw: unknown, scope: unknown, authority: unknown, realmId: unknown): Readonly<Record<string, unknown>>;
