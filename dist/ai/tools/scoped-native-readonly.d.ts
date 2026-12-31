import type { Tool } from '../../types.js';
import type { ToolDescriptionMetadata } from '../../shared/tool-description-metadata.js';
/** Shared production factory for readonly model roles. An empty reference set
 * grants no tools; it must never become an unrestricted empty allowlist. This
 * scope is not an immutable snapshot, egress permit or DSH qualification. */
export declare function buildScopedNativeReadonlyTools(workspace: {
    cwd: string;
    readOnlyPaths: readonly string[];
}, metadata?: Map<Tool, ToolDescriptionMetadata>): Tool[];
