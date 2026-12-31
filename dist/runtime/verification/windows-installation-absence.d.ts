type WindowsInstallationObservation = 'ordinary' | 'installed' | 'unavailable';
/** One write job's absence observation, opened and closed by that job. The
 * object is opaque: only this module fills or reads its answer. */
export type WindowsAbsenceJobScope = Readonly<{
    close(): void;
}>;
export declare function openWindowsAbsenceJobScope(): WindowsAbsenceJobScope;
export declare function setOrdinaryRouteJobScopeReuse(enabled: boolean): void;
export declare function isOrdinaryRouteJobScopeReuseEnabled(): boolean;
/** True only while this still-open job already stored its own ordinary-route answer. */
export declare function ordinaryRouteCachedInJob(scope: WindowsAbsenceJobScope): boolean;
/** Remember an ordinary-route answer only if this scope is still open and known. */
export declare function rememberOrdinaryRouteInJob(scope: WindowsAbsenceJobScope): void;
/** Reuses only an 'ordinary' answer spawned inside the same still-open job
 * scope. A closed, foreign or missing scope, and every non-ordinary answer,
 * spawn the helper again; nothing crosses jobs. */
export declare function readWindowsInstallationAbsenceInJob(scope: WindowsAbsenceJobScope): WindowsInstallationObservation;
/** Fixed client-bundled read-only helper. This is not a protected Windows
 * controller or a qualification receipt. Missing build artifacts deny fallback. */
export declare function readWindowsInstallationAbsence(): WindowsInstallationObservation;
export {};
