interface DownloadableFile {
    filename: string;
    url: string;
    mirror?: string;
}
export interface ModelEntry {
    id: string;
    name: string;
    dims: number;
    size: string;
    languages: string;
    downloadFiles: DownloadableFile[];
    requiredFiles: string[];
}
export declare const MODEL_REGISTRY: ModelEntry[];
export declare function getModelDir(modelId?: string): string;
export declare function isModelDownloaded(modelId?: string): boolean;
/** Directory presence only, not file integrity, model quality or Native qualification. */
export declare function modelFilesPresent(id: string): boolean;
export declare function findModel(modelId: string): ModelEntry | undefined;
export declare function getManualDownloadHint(modelId: string): {
    urls: {
        file: string;
        url: string;
    }[];
    targetDir: string;
};
export declare function deleteEmbeddingModelFiles(id: string, source: {
    requestSource: 'user' | 'agent' | 'scheduler';
}): Promise<void>;
export declare function downloadModel(id: string): Promise<void>;
export {};
