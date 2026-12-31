import { describe, expect, it } from 'vitest';
import { ToolRegistry } from '../../../src/ai/tools/index.js';
import { createToolSearchTool } from '../../../src/ai/tools/search.js';
import { projectToolDisclosure } from '../../../src/ai/tools/disclosure-budget.js';
import { PermissionManager } from '../../../src/ai/permissions/manager.js';
import type { Message, ToolDefinition } from '../../../src/types.js';

const schema = (name: string, description = 'test fixture'): ToolDefinition =>
  ({ name, description, inputSchema: { type: 'object', properties: {} } });
const tools = ['aimp_status', 'aimp_list_contacts', 'aimp_send', 'aimp_inbox'];
const full = tools.map(name => schema('mcp__aimp__' + name));
const registrations = () => {
  const registry = new ToolRegistry({ permissionManager: new PermissionManager({ mode: 'default' }),
    dryRun: false, onPrompt: async () => false }, []);
  for (const def of full) registry.registerDeferredTool(def);
  return registry;
};
const trace = (query: string, results: ToolDefinition[]): Message[] => [
  {role:'assistant',content:[{type:'tool_use',name:'tool_search',id:'t',input:{query}}]},
  {role:'user',content:[{type:'tool_result',tool_use_id:'t',content:JSON.stringify(results)}]},
];

describe('MCP schema selection', () => {
  it('finds explicit tool names in multi-term discovery, preserves exact selections and ignores unknown words', async () => {
    const r = registrations();
    const tool = createToolSearchTool(r);
    const cases: [string,ToolDefinition[]][] = [
      ['AIMP 联合任务 原生 joint task aimp_status aimp_list_contacts aimp_send aimp_inbox aimp_propose 提案 回件 权限预检 preflight', full],
      ...tools.map((s,i):[string,ToolDefinition[]] => [s, [full[i]!]]),
      ['AIMP message proposal send inbox status', []],
      [tools.join(' ')+' joint task native permission preflight', full],
      ['select:'+tools.join(','),full],
      ['native joint task preview confirm sharing two linked accounts mutual L3 automation enabled UI host coordination',[]],
    ];
    for (const [query,expected] of cases) {
      expect(JSON.parse(await tool.execute({query}) as string),query).toEqual(expected);
    }
    r.dispose();
  });

  it('refuses ambiguous short names and never treats an ordinary local tool as a remote alias', () => {
    const r = registrations();
    r.registerDeferredTool(schema('mcp__second__aimp_send'));
    expect(r.searchTools('select:aimp_send')).toEqual([]);
    expect(r.searchTools('select:mcp__aimp__aimp_send')).toEqual([full[2]]);
    r.registerDeferredTool(schema('aimp_send'));
    expect(r.searchTools('select:aimp_send')).toEqual([schema('aimp_send')]);
    expect(r.searchTools('select:send')).toEqual([]);
    r.dispose();
  });

  it('discloses only current, uniquely resolved, registered schemas in the turn that selected them', () => {
    const local = [schema('tool_search')];
    const hidden = schema('mcp__large__other','z'.repeat(66000));
    const active = [...local, hidden, ...full];
    const messages = trace('select:aimp_status, aimp_send',[full[0]!,full[2]!]);
    expect(projectToolDisclosure(messages,active)).toEqual([...local,full[0],full[2]]);
    expect(projectToolDisclosure(trace('select:aimp_send',[full[1]!]),active)).toEqual(local);
    expect(projectToolDisclosure(trace('select:aimp_send',[full[2]!]),[...active,schema('mcp__b__aimp_send')])).toEqual(local);
    expect(projectToolDisclosure([...messages,{role:'user',content:[{type:'text',text:'new goal'}]}],active)).toEqual(local);
    expect(projectToolDisclosure(trace('select:aimp_status',[schema('mcp__fake__aimp_status')]),active)).toEqual(local);
  });
});
