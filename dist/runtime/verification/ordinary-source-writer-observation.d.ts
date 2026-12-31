import { type OrdinaryProfileSourceInput } from './ordinary-profile-source-registry.js';
import { type WindowsAbsenceJobScope } from './windows-installation-absence.js';
export type OrdinarySourceRouteScope = WindowsAbsenceJobScope;
/** Opens one write job's route scope; the job must close it when it ends. */
export declare function openOrdinarySourceRouteScope(): OrdinarySourceRouteScope;
/** Routing check only: no source completeness, ownership or custody grant. */
export declare function assertOrdinarySourceWriterRoute(jobScope?: OrdinarySourceRouteScope): void;
/** Original directory writer discovery only; this grants no protected writer
 * or source custody. The caller must retain its own original mutation lock. */
export declare function observeOrdinaryDirectoryWriter(path: string, kind: Exclude<OrdinaryProfileSourceInput['kind'], 'sqlite-db'>, jobScope?: OrdinarySourceRouteScope): void;
/** Called after the original SQLite open and before its first schema/data write.
 * Windows ordinary absence is verified first; its POSIX inventory stays unknown. */
export declare function observeOrdinarySQLiteWriter(path: string, snapshotFormat: Extract<OrdinaryProfileSourceInput, {
    kind: 'sqlite-db';
}>['snapshotFormat']): void;
