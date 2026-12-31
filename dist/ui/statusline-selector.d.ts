import type { ReplRenderer } from './repl-renderer.js';
import { type StatusBarField } from './statusline-preferences.js';
interface SelectorOptions {
    renderer: ReplRenderer;
    preview: (fields: StatusBarField[]) => string;
}
export declare function selectStatuslineFields(current: StatusBarField[], { renderer, preview }: SelectorOptions): Promise<StatusBarField[] | null>;
export {};
