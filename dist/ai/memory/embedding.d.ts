import Database from '../../utils/builtin-sqlite.js';
export interface EmbeddingConfig {
    provider: 'local' | 'api';
    apiUrl: string;
    model: string;
    dimensions: number;
}
/** Includes retiring and failed-close clients; only a settled physical close retires a local model. */
export declare function getLiveEmbeddingModelIds(): readonly string[];
export declare class EmbeddingClient {
    private readonly operations;
    private state;
    private closing?;
    private readonly heldModels;
    getModelId(): string;
    private admit;
    private drain;
    configure(config: EmbeddingConfig): Promise<void>;
    private db;
    private config;
    private cache;
    private onnxEngine;
    private onnxStatus;
    private onnxUnavailableWarned;
    constructor(db: Database.Database, config: EmbeddingConfig);
    private cacheKey;
    embed(text: string): Promise<Float32Array>;
    private embedRaw;
    private persistEmbedding;
    embedBatch(texts: string[]): Promise<Float32Array[]>;
    private embedBatchRaw;
    embedAndStore(memoryId: string, layer: number, text: string): Promise<Float32Array>;
    private embedAndStoreRaw;
    getStoredEmbedding(memoryId: string, layer: number): Float32Array | null;
    private callEmbedApi;
    close(): Promise<void>;
}
