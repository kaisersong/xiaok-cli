import { describe, it, expect } from 'vitest';
import { PermissionManager } from '../../../src/ai/permissions/manager.js';
import { ToolRegistry } from '../../../src/ai/tools/index.js';
import { createToolSearchTool } from '../../../src/ai/tools/search.js';

describe('tool_search', () => {
  it('bounds broad searches without returning complete schemas', async () => {
    const tools = Array.from({ length: 50 }, (_, index) => ({
      name: `fixture_${index}`, description: 'x'.repeat(1000), inputSchema: { type: 'object' },
    }));
    const search = createToolSearchTool({ searchTools: () => tools, searchDeferredTools: () => [] });
    const result = JSON.parse(await search.execute({ query: 'fixture' }) as string);
    expect(result.total).toBe(50);
    expect(result.matches).toHaveLength(20);
    expect(result.matches[0]).not.toHaveProperty('inputSchema');
    expect(result.hint).toContain('select:');
  });

  it('returns active tool schemas by name', async () => {
    const registry = new ToolRegistry({
      permissionManager: new PermissionManager({ mode: 'default' }),
      dryRun: false,
      onPrompt: async () => true,
    });

    const toolSearchTool = createToolSearchTool(registry);
    const result = await toolSearchTool.execute({ query: 'select:uninstall_skill' });

    expect(result).toContain('uninstall_skill');
  });

  it('normalizes legacy aliases in select queries to the canonical built-in tool identity', async () => {
    const registry = new ToolRegistry({
      permissionManager: new PermissionManager({ mode: 'default' }),
      dryRun: false,
      onPrompt: async () => true,
    });

    const toolSearchTool = createToolSearchTool(registry);
    const result = await toolSearchTool.execute({ query: 'select:Read' });

    expect(result).toContain('"name": "read"');
  });

  it('returns deferred tool schemas by name', async () => {
    const registry = new ToolRegistry({
      permissionManager: new PermissionManager({ mode: 'default' }),
      dryRun: false,
      onPrompt: async () => true,
    }, []);

    registry.registerDeferredTool({
      name: 'mcp_add',
      description: 'add an mcp server',
      inputSchema: { type: 'object', properties: {}, required: [] },
    });

    const toolSearchTool = createToolSearchTool(registry);
    const result = await toolSearchTool.execute({ query: 'select:mcp_add' });

    expect(result).toContain('mcp_add');
  });
});
