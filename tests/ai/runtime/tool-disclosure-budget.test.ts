import { describe, expect, it } from 'vitest';
import { createAdapterFromBinding } from '../../../src/ai/models.js';
import { OpenAIAdapter } from '../../../src/ai/adapters/openai.js';
import { createModelProviderError } from '../../../src/ai/runtime/model-failure.js';
import { normalizeRuntimeError } from '../../../src/ai/runtime/runtime-errors.js';
import type { Message } from '../../../src/types.js';

const adapter = createAdapterFromBinding({
  providerId: 'local-test', providerType: 'custom', modelId: 'test', wireModel: 'test',
  protocol: 'openai_legacy', apiKey: 'test', baseUrl: 'http://localhost:8888/v1',
  headers: {}, capabilities: ['tools'],
}) as OpenAIAdapter;
const tools = ['read', 'tool_search', ...Array.from({ length: 100 }, (_, i) => `mcp__test__item${i}`)]
  .map(name => ({ name, description: 'x'.repeat(1000), inputSchema: { type: 'object' } }));
const user: Message = { role: 'user', content: [{ type: 'text', text: 'OK' }] };
const names = (messages: Message[], available = tools) => JSON.parse(adapter.getObservationRequestPreview(messages, available, '')!.serializedBody)
  .tools.map((tool: { function: { name: string } }) => tool.function.name);

describe('custom OpenAI tool disclosure', () => {
  it('retains local tools and gives small catalogs their original behavior', () => {
    expect(names([user])).toEqual(['read', 'tool_search']);
    expect(names([user], tools.slice(0, 3))).toEqual(['read', 'tool_search', 'mcp__test__item0']);
  });

  it('exposes exact successful selections for the current turn and honors current availability', () => {
    const call: Message = { role: 'assistant', content: [{ type: 'tool_use', id: 'search', name: 'tool_search', input: { query: 'select:mcp__test__item1,mcp__test__item2' } }] };
    const result: Message = { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'search', content: '[{"name":"mcp__test__item1"},{"name":"mcp__test__item2"}]' }] };
    expect(names([user, call, { ...result, content: [{ type: 'tool_result', tool_use_id: 'search', content: '{"matches":[]}' }] }])).toEqual(['read', 'tool_search']);
    expect(names([user, call])).toEqual(['read', 'tool_search']);
    expect(names([user, call, result])).toEqual(['read', 'tool_search', 'mcp__test__item1', 'mcp__test__item2']);
    expect(names([user, call, result], tools.filter(tool => tool.name !== 'mcp__test__item1'))).toEqual(['read', 'tool_search', 'mcp__test__item2']);
    expect(names([user, call, result, user])).toEqual(['read', 'tool_search']);
  });

  it('describes context overflow with safe counts and keeps unrelated 400 generic', () => {
    const classify = (message: string) => normalizeRuntimeError(createModelProviderError({
      status: 400, error: { type: 'invalid_request_error', message },
    }, 'other'));
    expect(classify('request exceeds the context window: prompt (70364 tokens) leaves no room to answer in the context (65536); requests are never truncated'))
      .toMatchObject({ retryable: false, message: expect.stringMatching(/70364.*65536.*工具/) });
    expect(classify('invalid field PRIVATE_KEY_CANARY').message).toMatch(/请求被供应商拒绝/);
    expect(classify('invalid field PRIVATE_KEY_CANARY').message).not.toContain('CANARY');
  });
});
