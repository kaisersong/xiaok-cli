export type MemoryType = 'user' | 'feedback' | 'project' | 'reference';
export interface MemoryProvenance extends Record<string, unknown> {
    kind: 'assistant_candidate';
    candidateId: string;
    loopRunId: string;
    backend: 'layered' | 'fallback';
    evidenceRefs: Array<{
        kind: string;
        id: string;
    }>;
}
export interface MemoryRecord {
    id: string;
    scope: 'global' | 'project';
    cwd?: string;
    title: string;
    summary: string;
    tags: string[];
    updatedAt: number;
    type?: MemoryType;
    provenance?: MemoryProvenance;
}
export interface LayerEntry {
    id: string;
    content: string;
    tags?: string[];
    createdAt?: string;
    meta?: Record<string, unknown>;
}
import type { MemoryCompactionRequest, MemoryCompactionResult } from '../../types.js';
export type { MemoryCompactionRequest, MemoryCompactionResult } from '../../types.js';
export interface MemoryStore {
    save(record: MemoryRecord): Promise<void>;
    getById?(id: string): MemoryRecord | undefined;
    listRelevant(input: {
        cwd: string;
        query: string;
        typeFilter?: MemoryType;
    }): Promise<MemoryRecord[]>;
    search?(query: string, limit?: number): Promise<MemoryRecord[]>;
    writeRawMessage?(sessionId: string, role: string, content: string): Promise<void>;
    /** May return a promise when pending writes must land first; exit paths should await it. */
    close?(): void | Promise<void>;
    compact?(request: MemoryCompactionRequest): Promise<MemoryCompactionResult>;
    getStats?(): {
        l0: number;
        l1: number;
        l2: number;
        l3: number;
        dbSizeBytes: number;
    };
    getPersonaTraits?(): {
        trait: string;
        confidence: number;
    }[];
    clearAll?(): void;
    setLLMFn?(fn: (prompt: string, signal?: AbortSignal) => Promise<string>): void;
    cancelCompaction?(request: {
        requestSource: 'user' | 'agent' | 'scheduler';
    }): boolean;
    configureEmbedding?(config: import('./embedding.js').EmbeddingConfig, request: {
        requestSource: 'user' | 'agent' | 'scheduler';
    }): Promise<void>;
    getEmbeddingModelId?(): string;
    delete?(id: string, layer?: number): Promise<boolean>;
    listLayer?(layer: number, limit?: number, offset?: number): LayerEntry[];
}
export declare class FileMemoryStore implements MemoryStore {
    private readonly rootDir;
    constructor(rootDir?: string);
    save(record: MemoryRecord): Promise<void>;
    listRelevant(input: {
        cwd: string;
        query: string;
        typeFilter?: MemoryType;
    }): Promise<MemoryRecord[]>;
}
export declare function createMemoryStoreAsync(config?: Record<string, unknown>): Promise<MemoryStore>;
