import type { Message, ToolDefinition } from '../../types.js';
import { buildToolSearchEntry, getCanonicalToolId, selectToolSearchCandidates } from './tool-identity.js';

export const TOOL_DISCLOSURE_BYTES = 64 * 1024;
export const TOOL_SEARCH_RESULT_BYTES = 16 * 1024;
export const TOOL_SEARCH_SELECTION_LIMIT = 5;

const bytes = (definition: ToolDefinition): number => Buffer.byteLength(JSON.stringify(definition));
const isMcp = (tool: ToolDefinition): boolean => tool.name.startsWith('mcp__');

export function projectToolDisclosure(messages: Message[], tools: ToolDefinition[]): ToolDefinition[] {
  if (!tools.some(isMcp) || !tools.some(tool => tool.name === 'tool_search')
    || tools.reduce((size, tool) => size + bytes(tool), 0) <= TOOL_DISCLOSURE_BYTES) return tools;

  const entries = tools.map(buildToolSearchEntry);
  const searches = new Map<string, string[]>();
  let selected: string[] = [];
  for (const message of messages) {
    if (message.role === 'user' && message.content.some(block => block.type === 'text' || block.type === 'image')
      && !message.content.some(block => block.type === 'tool_result')) {
      searches.clear();
      selected = [];
    }
    for (const block of message.content) {
      if (block.type === 'tool_use' && getCanonicalToolId(block.name) === 'tool_search') {
        const query = block.input.query;
        if (typeof query === 'string' && query.startsWith('select:')) {
          const names = query.slice(7).split(',').slice(0, TOOL_SEARCH_SELECTION_LIMIT);
          searches.set(block.id, selectToolSearchCandidates(entries, names).map(entry => entry.canonicalId));
        }
      }
      if (block.type === 'tool_result' && !block.is_error) {
        const selection = searches.get(block.tool_use_id);
        if (selection && Buffer.byteLength(block.content) <= TOOL_SEARCH_RESULT_BYTES) {
          try {
            const found: unknown = JSON.parse(block.content);
            if (!Array.isArray(found)) continue;
            const confirmed = new Set(found.flatMap(item =>
              typeof item?.name === 'string' ? [getCanonicalToolId(item.name)] : []));
            selected = selection.filter(name => confirmed.has(name));
          } catch {
            // Non-JSON tool results carry no exact discovery.
          }
        }
      }
    }
  }

  const local = tools.filter(tool => !isMcp(tool));
  const available = new Map(tools.filter(isMcp).map(tool => [getCanonicalToolId(tool.name), tool]));
  let budget = TOOL_DISCLOSURE_BYTES - local.reduce((size, tool) => size + bytes(tool), 0);
  for (const name of new Set(selected)) {
    const tool = available.get(name);
    if (!tool) continue;
    const size = bytes(tool);
    if (size > budget) continue;
    local.push(tool);
    budget -= size;
  }
  return local;
}
