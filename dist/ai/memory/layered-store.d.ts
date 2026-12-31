import type { MemoryStore, MemoryRecord, MemoryType, MemoryCompactionRequest, MemoryCompactionResult } from './store.js';
import type { ModelAdapter } from '../../types.js';
import { type EmbeddingConfig } from './embedding.js';
export interface LayeredMemoryConfig {
    dbPath: string;
    embedding?: Partial<EmbeddingConfig>;
    compaction?: {
        l0MinMessages?: number;
        autoCompact?: boolean;
        compactIntervalMs?: number;
        maxPromptTokens?: number;
    };
}
export declare function resolveLayeredConfig(config?: Record<string, unknown>): LayeredMemoryConfig;
/**
 * Create an LLM function from a ModelAdapter, following the CompactRunner pattern.
 */
export declare function createLLMFromAdapter(adapter: ModelAdapter): (prompt: string, signal?: AbortSignal) => Promise<string>;
/**
 * Upper bound for close() waiting on pending writes (#150, CTO ruling: exit waits are bounded).
 * Above the segmentation worker's ready deadline (10s) plus a normal synchronous fallback load,
 * so a write accepted just before close still lands in a normal environment; past it the
 * database closes anyway and the remaining writes fail with a logged warning.
 */
export declare const MEMORY_CLOSE_PENDING_WRITES_DEADLINE_MS = 15000;
export declare class LayeredMemoryStore implements MemoryStore {
    private db;
    private dbPath;
    private embeddingClient;
    private llmFn?;
    private compactionConfig;
    private compactTimer?;
    private compacting;
    private compactionController?;
    private closed;
    /** Set when close() had to wait for pending writes; repeated close() calls return the same wait. */
    private closing;
    private readonly pendingWrites;
    constructor(config: LayeredMemoryConfig);
    setLLMFn(fn: (prompt: string, signal?: AbortSignal) => Promise<string>): void;
    cancelCompaction(request: {
        requestSource: 'user' | 'agent' | 'scheduler';
    }): boolean;
    configureEmbedding(config: EmbeddingConfig, request: {
        requestSource: 'user' | 'agent' | 'scheduler';
    }): Promise<void>;
    getEmbeddingModelId(): string;
    private trackWrite;
    save(record: MemoryRecord): Promise<void>;
    /**
     * Synchronous save (master semantics: the rows exist when this returns). For callers
     * that must read the record back in the same tick, such as the desktop legacy JSON
     * migration (第 2 轮 DS B1). Segments on the main thread; only used off the first screen.
     */
    saveSync(record: MemoryRecord): void;
    private saveSegmented;
    private insertRecord;
    listRelevant(input: {
        cwd: string;
        query: string;
        typeFilter?: MemoryType;
    }): Promise<MemoryRecord[]>;
    search(query: string, limit?: number): Promise<MemoryRecord[]>;
    getById(id: string): MemoryRecord | undefined;
    writeRawMessage(sessionId: string, role: string, content: string): Promise<void>;
    private writeRawMessageSegmented;
    compact(request: MemoryCompactionRequest): Promise<MemoryCompactionResult>;
    delete(id: string, layer?: number): Promise<boolean>;
    getPersonaTraits(): {
        trait: string;
        confidence: number;
    }[];
    getStats(): {
        l0: number;
        l1: number;
        l2: number;
        l3: number;
        dbSizeBytes: number;
    };
    getLayerCount(layer: number): number;
    listLayer(layer: number, limit?: number, offset?: number): Array<{
        id: string;
        content: string;
        createdAt?: string;
        tags?: string[];
        meta?: Record<string, unknown>;
    }>;
    clearAll(): void;
    listUserMemories(limit?: number): Array<{
        id: string;
        content: string;
        tags: string[];
        createdAt: number;
        source?: string;
    }>;
    createUserMemory(input: {
        content: string;
        tags: string[];
        source?: string;
    }): {
        id: string;
        content: string;
        tags: string[];
        createdAt: number;
        source?: string;
    };
    updateUserMemory(id: string, input: {
        content?: string;
        tags?: string[];
    }): {
        id: string;
        content: string;
        tags: string[];
    } | null;
    deleteUserMemory(id: string): boolean;
    /**
     * Close the store. Returns a promise only when writes accepted before close are
     * still waiting for off-thread segmentation; callers on an exit path must await
     * it (chat finalization does) so those writes land before the process exits.
     */
    close(): void | Promise<void>;
    /** Wait until no write is pending (writes may add their vector write while landing), up to the close deadline. */
    private waitForPendingWrites;
    private searchResultToRecord;
    private startAutoCompact;
}
