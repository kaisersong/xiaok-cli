import { type StatusBarField } from './statusline-preferences.js';
export type { StatusBarField } from './statusline-preferences.js';
export interface UsageStats {
    inputTokens: number;
    outputTokens: number;
    cacheCreationInputTokens?: number;
    cacheReadInputTokens?: number;
}
export interface StatusBarOptions {
    contextLimit?: number;
}
export interface ActivitySnapshot {
    label: string;
    startedAt: number;
}
/**
 * Inline status bar — prints a status line after input prompt.
 * No ANSI scroll regions, no absolute cursor positioning.
 */
export declare class StatusBar {
    private model;
    private sessionId;
    private mode;
    private usage;
    private contextLimit;
    private fields;
    private legacyFields;
    private enabled;
    private cwd;
    private branch;
    private activity;
    constructor();
    init(model: string, sessionId: string, cwd: string, mode?: string, options?: StatusBarOptions): void;
    update(usage: UsageStats): void;
    updateModel(model: string, resolvedContextLimit?: number): void;
    updateMode(mode: string): void;
    updateBranch(branch: string): void;
    setFields(fields: StatusBarField[]): void;
    getFields(): StatusBarField[];
    getEditableFields(): StatusBarField[];
    getStatusLineForFields(fields: StatusBarField[]): string;
    beginActivity(label: string, startedAt?: number): void;
    updateActivity(label: string): void;
    endActivity(): void;
    getActivityLabel(): string;
    getActivitySnapshot(): ActivitySnapshot | null;
    /** Build the status string (no newline). */
    getStatusLine(): string;
    getLiveStatusLine(now?: number, frameIndex?: number): string;
    getActivityLine(now?: number, frameIndex?: number): string;
    renderLive(now?: number, frameIndex?: number): void;
    clearLive(): void;
    private getStatusText;
    /** Print the status bar as simple text (no ANSI positioning). */
    render(): void;
    /** No-op — no terminal state to restore in inline mode. */
    destroy(): void;
}
