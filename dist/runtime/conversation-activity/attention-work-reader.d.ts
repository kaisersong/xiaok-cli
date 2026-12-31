import type { ActivityActor } from './service.js';
import type { ConversationWorkView, WorkWatch } from './types.js';
import type { AttentionReaderSlot } from './attention-reader-owner.js';
import type { AttentionInventory } from './attention-canonical-state.js';
export interface AttentionInventoryReader {
    hasBinding(watchId: string): boolean;
    collect(slot: AttentionReaderSlot, actor: ActivityActor): Promise<AttentionInventory>;
    assertCurrent(slot: AttentionReaderSlot, actor: ActivityActor): unknown;
    /** Retains the actual collected owner frame separately from its live lease. */
    assertCollectedCurrent?(inventory: AttentionInventory, actor: ActivityActor): void;
}
export interface AttentionReadResult {
    view: ConversationWorkView;
    presentationIncarnation: string;
    dismissed: boolean;
    dismissConflict: boolean;
}
export interface AttentionDismiss {
    expectedProjectionVersion: number;
    expectedPresentationIncarnation: string;
}
/** One-shot coordination of original owners. No database, poller, background
 * command, source authority or version counter lives here. */
export declare class AttentionWorkReader {
    private readonly options;
    private readonly projectOutputs;
    private readonly deliveryGuards;
    private readonly lanes;
    private readonly reads;
    private readonly callerReads;
    constructor(options: {
        reader: AttentionInventoryReader;
        base(watchId: string, actor: ActivityActor): Promise<ConversationWorkView>;
        assertNative(watch: WorkWatch, actor: ActivityActor): void;
        begin(watchId: string, actor: ActivityActor): Promise<{
            roundId: string;
            readerSlots: AttentionReaderSlot[];
            memberSlots?: AttentionReaderSlot[];
        }>;
        finalize(input: Record<string, unknown>, actor: ActivityActor): Promise<AttentionReadResult>;
        abort(roundId: string, actor: ActivityActor): Promise<unknown> | unknown;
        /** Fixed local finalizer over the original Sources/Store facts. No HTTP or
         * caller-supplied inventory is collected by this coordinator. */
        project?(watchId: string, actor: ActivityActor, dismiss?: AttentionDismiss): Promise<{
            view: ConversationWorkView;
            assertCurrent(actor: ActivityActor): void;
        }>;
        onError?(error: unknown): void;
    });
    private anchor;
    private read;
    private readRound;
    private deliver;
    /** Original object only; this does not read HTTP or mint a source grant. */
    assertProjectReadCurrent(raw: unknown, actor: ActivityActor): void;
    private getFrom;
    private dismissFrom;
    private readsFor;
    getWork(watchId: string, actor: ActivityActor): Promise<ConversationWorkView>;
    dismiss(watchId: string, input: AttentionDismiss, actor: ActivityActor): Promise<ConversationWorkView>;
    /** Presentation authority stays with the actual caller. Physical source IO
     * is shared separately by Sources; all callers retain the same anchor lane. */
    getWorkForCaller(watchId: string, actor: ActivityActor): Promise<ConversationWorkView>;
    dismissForCaller(watchId: string, input: AttentionDismiss, actor: ActivityActor): Promise<ConversationWorkView>;
}
