/** One fixed artifact and one birth slot. Failure/fence never reopens a realm. */
export declare function openOriginalLocalProcessDomain(): Promise<object>;
/** Historic metadata only. It does not assert current PID or domain completion. */
export declare function readOriginalLocalProcessDomain(domain: unknown): Readonly<Record<string, unknown>>;
/** The only public observation input is an original private SDK attempt. */
export declare function observeOriginalLocalProcessAttempt(domain: unknown, attempt: unknown): Promise<object>;
export declare function readOriginalLocalProcessObservation(domain: unknown, token: unknown): Readonly<{
    os: Readonly<Record<string, unknown>>;
    associationKind: 'original_sdk_pid_lookup_v1';
    invocationId: string;
    specHash: string;
}>;
export declare function assertOriginalLocalProcessObservationCurrent(domain: unknown, token: unknown): void;
export declare function fenceOriginalLocalProcessDomain(domain: unknown): void;
/** Stops observations and joins already-known SDK tails; never settles a P. */
export declare function closeOriginalLocalProcessDomain(domain: unknown): Promise<void>;
