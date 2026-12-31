import { type ParsedProjectActivityPage } from './project-delivery-data.js';
import { type ScopedProjectActivityAudience, type ParsedScopedProjectActivityPage } from './project-scoped-activity-data.js';
export interface ActivityProjectHttpSubject {
    readonly projectId: string;
    readonly sourceDataEpoch: string;
    readonly after: number;
}
export interface ActivityProjectHttpRead {
    readonly subject: ActivityProjectHttpSubject;
    readonly page: ParsedProjectActivityPage;
}
type ScopedBinding = Readonly<Pick<ParsedScopedProjectActivityPage, 'protocol' | 'projectId' | 'scope' | 'bindingDigest'>>;
export type ActivityScopedProjectHttpRead = ActivityProjectHttpRead & ScopedBinding & {
    readonly kind: 'activity_scoped_project_http_read_v1';
};
export type ActivityProjectSourceHttpRead = ActivityProjectHttpRead & {
    readonly kind: 'activity_project_source_http_read_v1';
    readonly scoped?: ActivityScopedProjectHttpRead;
};
/** The original daemon metadata HTTP owner. Frames identify a completed read,
 * not project permission or a Core delivery witness. No new polling owner. */
export declare class ActivityProjectHttpTransport {
    private readonly realm;
    private readonly ownerEpoch;
    private readonly fetchOverride?;
    private readonly assertOwner?;
    private readonly onInvalidated?;
    private invalidationFailed;
    private invalidationFailure?;
    private generation;
    private readonly lifetime;
    private readonly controlErrors;
    private readonly frames;
    private readonly sourceFrames;
    private readonly raw;
    private readonly cleanupUnknown;
    private readonly lateFailures;
    private closing?;
    constructor(options: {
        ownerEpoch: string;
        kswarm: {
            url: string;
            mutationToken: string;
            brokerUrl: string;
            roomToken: string;
        };
        fetch?: typeof fetch;
        assertCurrent?: () => void;
        onInvalidated?: () => void;
    });
    private control;
    private current;
    private guard;
    invalidate(): void;
    private notifyInvalidated;
    private capture;
    private own;
    private request;
    private pin;
    readProject(raw: ActivityProjectHttpSubject, signal?: AbortSignal, beforeEffects?: () => void): Promise<ActivityProjectHttpRead>;
    /** Original event-feed compatibility. Missing issuer support can never
     * qualify a delivery head or produce the new private read receipt. */
    readCompatibleProject(raw: ActivityProjectHttpSubject, signal?: AbortSignal): Promise<ParsedProjectActivityPage>;
    readScopedProject(raw: ScopedProjectActivityAudience, signal?: AbortSignal, beforeEffects?: () => void): Promise<ActivityScopedProjectHttpRead>;
    /** One actual GET: ordinary provenance is independent of optional strong
     * metadata qualification. An ordinary frame never grants a delivery head. */
    readProjectSource(raw: ScopedProjectActivityAudience, signal?: AbortSignal, beforeEffects?: () => void): Promise<ActivityProjectSourceHttpRead>;
    assertProjectSourceRead(raw: ScopedProjectActivityAudience, frame: ActivityProjectHttpRead): void;
    private sourceRead;
    private readRound;
    assertProjectRead(raw: ActivityProjectHttpSubject, frame: ActivityProjectHttpRead): void;
    assertScopedProjectRead(raw: ScopedProjectActivityAudience, frame: ActivityProjectHttpRead): void;
    readJson(source: 'kswarm' | 'broker', path: string, signal?: AbortSignal): Promise<Record<string, unknown>>;
    canObserveProject(projectId: string, sourceDataEpoch: string, signal?: AbortSignal): Promise<boolean>;
    close(): Promise<void>;
}
export {};
