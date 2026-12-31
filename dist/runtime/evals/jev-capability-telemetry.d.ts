import type { ModelAdapter, UsageStats } from '../../types.js';
/** Record before yielding done: the production recovery owner does not await iterator.return. */
export declare function instrumentCapabilityAdapter(inner: ModelAdapter, signal: AbortSignal): {
    adapter: ModelAdapter;
    calls: {
        wallMs: number;
        status: "pending" | "completed" | "failed";
        usage: UsageStats | null;
    }[];
};
