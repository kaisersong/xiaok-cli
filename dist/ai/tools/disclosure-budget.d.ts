import type { Message, ToolDefinition } from '../../types.js';
export declare const TOOL_DISCLOSURE_BYTES: number;
export declare const TOOL_SEARCH_RESULT_BYTES: number;
export declare const TOOL_SEARCH_SELECTION_LIMIT = 5;
export declare function projectToolDisclosure(messages: Message[], tools: ToolDefinition[]): ToolDefinition[];
