export { SEGMENTATION_WORKER_READY_DEADLINE_MS, SEGMENTATION_WORKER_CUT_DEADLINE_MS, SEGMENTATION_SYNC_FALLBACK_BUDGET_MS, } from './segment-worker-source.js';
/**
 * Point a path at app.asar.unpacked instead of app.asar.
 *
 * Electron patches `fs` so JS reads inside app.asar work, but cppjieba opens
 * its dictionaries with C++ ifstream, which bypasses that patch. electron-builder
 * unpacks native modules to app.asar.unpacked while `__dirname` still reports the
 * app.asar path, so the path has to be rewritten explicitly.
 */
export declare function rewriteAsarPath(filePath: string): string;
/**
 * Resolve every dictionary to a native-compatible path, or null when
 * nodejieba is not installed or cannot safely open that Windows path.
 */
export declare function resolveJiebaDictPaths(): Record<string, string> | null;
/**
 * Whether Chinese segmentation can actually run.
 *
 * Requiring nodejieba is not enough: dictionary loading is lazy, so a require
 * succeeds even when the dictionaries are unreachable, and the first cut() would
 * then abort the process from C++. This probes readability from JS first.
 */
export declare function segmentationAvailable(): boolean;
declare function nativeLoadOptions(paths: Record<string, string>): {
    dict: string;
    hmmDict: string;
    userDict: string;
    idfDict: string;
    stopWordDict: string;
};
/**
 * Segment Chinese text for FTS indexing and querying.
 * Splits into Chinese / non-Chinese segments. Only Chinese segments go
 * through jieba; English words are preserved intact so FTS can match them.
 *
 * Synchronous: when the dictionary is not loaded yet and the text contains
 * Chinese, this loads it on the calling thread (~1s, once per process). Async
 * callers should use segmentChineseAsync, which never blocks the event loop.
 */
export declare function segmentChinese(text: string): string;
/**
 * Segment a query string using the same tokenizer used for indexing.
 * MUST match the segmentation applied during INSERT for BM25 recall.
 */
export declare function segmentQuery(query: string): string;
/** Why the async path fell back to the synchronous one; logged with the time spent waiting. */
type FallbackReason = 'worker could not start' | 'ready deadline exceeded' | 'cut deadline exceeded' | 'load failed' | 'worker exited' | 'worker error';
/**
 * Start loading the dictionary off the main thread. Call once the first screen
 * is up; it returns immediately and never blocks the event loop.
 */
export declare function prewarmSegmentation(): void;
/**
 * Async form of segmentChinese with identical output. Waits for the off-thread
 * dictionary load when it is still in progress; never loads on the main thread
 * unless the worker is unavailable.
 */
export declare function segmentChineseAsync(text: string): Promise<string>;
/** Where segmentation was loaded from in this process; see segmentationRuntimeInfo. */
export interface SegmentationRuntimeInfo {
    /** nodejieba entry the worker required (asar-rewritten), null when no worker started. */
    workerEntry: string | null;
    /** Dictionary paths the worker handed to the native load, null when no worker started. */
    dictionaryPaths: ReturnType<typeof nativeLoadOptions> | null;
    /** The worker loaded the dictionary and is still usable. */
    workerReady: boolean;
    /** Why the worker became unusable, null while it is usable or not started. */
    failureReason: FallbackReason | null;
    /** The dictionary was loaded on the calling thread (the synchronous path ran). */
    synchronousLoad: boolean;
}
/**
 * Read-only view of the segmentation runtime, for the packaged desktop smoke
 * (#150 M6): it proves the async path loaded nodejieba through the worker from
 * the packaged app, not from a development node_modules, and did not fall back.
 */
export declare function segmentationRuntimeInfo(): SegmentationRuntimeInfo;
/** Async form of segmentQuery; see segmentChineseAsync. */
export declare function segmentQueryAsync(query: string): Promise<string>;
/**
 * Test-only hook (not used by product code): stop the per-process worker so the
 * next async call starts a new one. Terminates before clearing the slot so a
 * concurrent caller cannot start a second worker while the old one still holds
 * its dictionary.
 */
export declare function resetSegmentationWorkerForTests(): Promise<void>;
