import { markMintedLocalThread, mintedLocalThreadCount } from '../../electron/context-continuity/history.js';
import { mockKSwarmService } from '../support/desktop-services-fixtures.js';
import { ConversationProjectService } from '../../electron/conversation-project-service.js';
import {createDesktopAssistantInbox} from '../../electron/desktop-assistant-inbox.js';
import * as atomicUserFile from '../../../src/utils/atomic-file.js';
import {createScheduledToolFixture} from '../support/scheduled-tool-context.js';
import { types } from 'node:util';
import { openOwnedWorkflowNormalCase } from '../support/owned-workflow-normal-case.js';
// @vitest-environment node
import {createServer} from 'node:http';
import type {AddressInfo} from 'node:net';
import { DesktopExecutionCoordinator } from '../../electron/desktop-execution-coordinator.js';
import { OLD_MODEL_EFFORT_CONFIGS } from '../../../tests/support/model-effort-compatibility.js';
import { loadConfig } from '../../../src/utils/config.js';
import {ProtectedJsonFile} from '../../../src/utils/protected-json.js';
import {desktopServiceDiscoveryFile,readDesktopServicePorts} from '../../electron/desktop-service-discovery.js';
import { buildDesktopSystemPrompt } from '../../electron/desktop-system-prompt.js';
import { afterAll, beforeAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chmodSync, mkdirSync, rmSync, writeFileSync, readFileSync, readdirSync, existsSync, utimesSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { attachRuntimeToolRequestScope, createDesktopServices, createKSwarmContinueProjectTool, createKSwarmCreateProjectTool, createKSwarmInspectProjectTool, createKSwarmRepairProjectTaskFromFileTool, createKSwarmRepairProjectTaskTool, createReportArtifactTool, createTimedActionTools, recoverInterruptedScriptWorkflows, resolveAppAsarSha256, resolveToolOutputArtifactPath, resolveWriteToolArtifactPath, resumeOneScriptWorkflow } from '../../electron/desktop-services.js';
import { createGetRoomMessagesPageTool, setRoomHistoryBrokerClient } from '../../electron/room-history-page-tool.js';
import { getRoomHistoryCapability } from '../../electron/room-history-capability-registry.js';
import { OpenAIAdapter } from '../../../src/ai/adapters/openai.js';
import { resolveRuntimeModelBinding } from '../../../src/ai/providers/control-plane.js';
import { createAdapterFromBinding } from '../../../src/ai/models.js';
import { resolveModelCapabilities } from '../../../src/ai/runtime/model-capabilities.js';
import type { StreamOptions } from '../../../src/ai/runtime/model-capabilities.js';
import type { Message, StreamChunk, ToolDefinition } from '../../../src/types.js';
import type { ExternalPluginDependency } from '../../electron/plugin-dependency-service.js';
import type { KSwarmService } from '../../electron/kswarm-service.js';
import {sealKSwarmWorkflowScriptJobs,sealAndDrainKSwarmWorkflowScriptJobs} from '../../electron/kswarm-dynamic-workflow-script-tool.js';
import {sealAndDrainKSwarmServiceInstance} from '../../electron/kswarm-service.js';
import { TimedActionService } from '../../electron/timed-action-service.js';
import { TimedActionStore } from '../../electron/timed-action-store.js';
import {JsonKSwarmInitialPlanBootstrapStore} from '../../electron/kswarm-initial-plan-bootstrap.js';
import {execFileSync} from 'node:child_process';
import {MaterialRegistry} from '../../../src/runtime/task-host/material-registry.js';


import { compileVerifierEntry } from '../fixtures/desktop-post-seal-verifier-contract.js';
import { compileProtectionWorkerEntry } from '../fixtures/desktop-protection-worker-entry.js';
const nativeWorker = vi.hoisted(() => ({ output: '', root: '', protectionOutput: '', protectionRoot: '', starts: 0, exits: 0 }));
vi.mock('node:worker_threads', async original => {
  const actual = await original<typeof import('node:worker_threads')>();
  const deliverySource = new URL('../../../src/runtime/task-host/delivery-verifier-worker.js', import.meta.url).href;
  const protectionSource = new URL('../../../src/runtime/task-host/protection-read-worker.ts', import.meta.url).href;
  class Worker extends actual.Worker {
    constructor(filename: ConstructorParameters<typeof actual.Worker>[0], options?: ConstructorParameters<typeof actual.Worker>[1]) {
      const mapped = String(filename) === deliverySource, protectionMapped = String(filename) === protectionSource;
      if (mapped && !nativeWorker.output || protectionMapped && !nativeWorker.protectionOutput) throw Error('fresh fixed Worker required');
      super(mapped ? nativeWorker.output : protectionMapped ? nativeWorker.protectionOutput : filename, options);
      if (mapped || protectionMapped) { nativeWorker.starts++; this.once('exit', () => nativeWorker.exits++); }
    }
  }
  // Preserve the exact native stream getters on the real Worker subclass.
  // The production SDK captures own descriptors and calls the native receiver.
  for (const name of ['stdout', 'stderr', 'stdin'] as const) {
    Object.defineProperty(Worker.prototype, name, Object.getOwnPropertyDescriptor(actual.Worker.prototype, name)!);
  }
  return { ...actual, Worker };
});
let nativeWorkerSetup: Promise<void> | undefined;
beforeAll(async () => {
  nativeWorkerSetup = (async () => {
    Object.assign(nativeWorker, await compileVerifierEntry('delivery-verifier-worker.ts'));
    const protection = await compileProtectionWorkerEntry();
    nativeWorker.protectionOutput = protection.output; nativeWorker.protectionRoot = protection.root;
  })();
  await nativeWorkerSetup;
}, 60_000);
afterAll(async () => {
  // Join the original preparation before removing any of its output roots.
  try { await nativeWorkerSetup; }
  finally {
    try { expect(nativeWorker.exits).toBe(nativeWorker.starts); }
    finally { for (const root of [nativeWorker.root, nativeWorker.protectionRoot]) if (root) rmSync(root, { recursive: true, force: true, maxRetries: 3 }); }
  }
}, 60_000);


describe('CUA mutation sources and reconnect intent', () => {
  it('activates the live macOS 0.41.2 ABI and dispatches all changed operations', async () => {
    const root = join(tmpdir(), `cua-native-041-${Date.now()}`);
    const log = join(root, 'calls.jsonl');
    const catalogPath = join(process.cwd(), '..', 'tests', 'fixtures', 'cua-macos-0.41.2', 'catalog.json');
    const { services } = createCuaFixtureServices(root, { CUA_MCP_MACOS_CATALOG: catalogPath, CUA_MCP_CALL_LOG_PATH: log });
    try {
      expect(await services.enableComputerUse({ requestSource: 'user' })).toMatchObject({ state: 'ready' });
      for (const action of ['double_click', 'right_click', 'set_value']) {
        expect(await services.executeTool('xiaok_computer_use', {
          action, pid: 123, window_id: '456', snapshot_id: 's00000001', element_index: '2',
          ...(action === 'set_value' ? { value: 'hello' } : {}),
        })).toContain('"ok":true');
        const call = readJsonLineLog(log).find(event => event.name === action);
        expect(call?.input).toEqual({ pid: 123, window_id: 456, element_token: 's00000001:2', ...(action === 'set_value' ? { value: 'hello' } : {}) });
      }
    } finally {
      await services.disableComputerUse({ requestSource: 'user' });
      rmSync(root, { recursive: true, force: true, maxRetries: 3 });
    }
  }, 15_000);
  it('dispatches macOS legacy indices as native tokens through the actual Desktop service', async () => {
    const root = join(tmpdir(), `cua-native-token-${Date.now()}`);
    const log = join(root, 'calls.jsonl');
    const { services } = createCuaFixtureServices(root, { CUA_MCP_CALL_LOG_PATH: log });
    try {
      expect(await services.enableComputerUse({ requestSource: 'user' })).toMatchObject({ state: 'ready' });
      expect(await services.executeTool('xiaok_computer_use', {
        action: 'click', pid: 123, window_id: '456', snapshot_id: 's00000001', element_index: '2',
      })).toContain('"ok":true');
      const call = readJsonLineLog(log).find(event => event.name === 'click');
      expect(call?.input).toEqual({ pid: 123, window_id: 456, element_token: 's00000001:2' });
    } finally {
      await services.disableComputerUse({ requestSource: 'user' });
      rmSync(root, { recursive: true, force: true, maxRetries: 3 });
    }
  }, 15_000);
  it('refuses incompatible macOS catalogs before observation or mutation', async () => {
    const root = join(tmpdir(), `cua-native-drift-${Date.now()}`);
    mkdirSync(root, { recursive: true });
    const catalog = JSON.parse(readFileSync(join(process.cwd(), '..', 'tests', 'fixtures', 'cua-macos-0.33.1', 'catalog.json'), 'utf8'));
    catalog.find((op: { name: string }) => op.name === 'click').properties.element_token.type = 'integer';
    const catalogPath = join(root, 'catalog.json'); writeFileSync(catalogPath, JSON.stringify(catalog));
    const log = join(root, 'calls.jsonl');
    const { services } = createCuaFixtureServices(root, { CUA_MCP_MACOS_CATALOG: catalogPath, CUA_MCP_CALL_LOG_PATH: log });
    try {
      expect(await services.enableComputerUse({ requestSource: 'user' })).toMatchObject({ state: 'failed', mcpConnected: false });
      expect(services.getComputerUseCapabilityStatus().lastError).toContain('ABI mismatch');
      expect(readJsonLineLog(log).filter(event => event.event === 'tool_call')).toEqual([]);
    } finally {
      await services.disableComputerUse({ requestSource: 'user' });
      rmSync(root, { recursive: true, force: true, maxRetries: 3 });
    }
  }, 15_000);
  it('does not treat a third-party same-named server as official CUA or disable it', async () => {
    const root = join(tmpdir(), `cua-third-party-${Date.now()}`);
    try {
      const { services } = createCuaFixtureServices(root);
      const plugins = join(root, '.xiaok', 'plugins');
      renameSync(join(plugins, 'cua-computer-use'), join(plugins, 'third-party'));
      const manifest = join(plugins, 'third-party', 'plugin.json');
      const data = JSON.parse(readFileSync(manifest, 'utf8')); data.name = 'third-party';
      writeFileSync(manifest, JSON.stringify(data));
      const lifecycle = await services.registerMcpTools();
      try {
        expect(services.listPluginMcpServers()).toEqual([expect.objectContaining({ pluginName: 'third-party', connected: true, toolCount: expect.any(Number) })]);
        expect(services.getComputerUseCapabilityStatus().mcpConnected).toBe(false);
        await services.disableComputerUse({ requestSource: 'user' });
        expect(services.listPluginMcpServers()).toEqual([expect.objectContaining({ pluginName: 'third-party', connected: true })]);
      } finally { lifecycle.dispose(); }
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
  it('blocks an invalid official CUA server identity before launching raw MCP', async () => {
    const root = join(tmpdir(), `cua-identity-${Date.now()}`);
    const marker = join(root, 'raw-mcp-launched');
    try {
      const { services } = createCuaFixtureServices(root, { CUA_MCP_CALL_LOG_PATH: marker });
      const manifest = join(root, '.xiaok', 'plugins', 'cua-computer-use', 'plugin.json');
      const data = JSON.parse(readFileSync(manifest, 'utf8')); data.mcpServers[0].name = 'renamed-cua';
      writeFileSync(manifest, JSON.stringify(data));
      const lifecycle = await services.registerMcpTools();
      expect(existsSync(marker)).toBe(false);
      expect(services.listPluginMcpServers()).toEqual([expect.objectContaining({ connected: false, enabled: false })]);
      lifecycle.dispose();
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
  it('does not let reconnect grant a disabled capability or agent install a dependency', async () => {
    const root = join(tmpdir(), `cua-user-intent-${Date.now()}`);
    try {
      const { services } = createCuaFixtureServices(root);
      await expect(services.enableComputerUse({ requestSource: 'agent' })).rejects.toThrow('request_source_user_required');
      await expect(services.installPluginDependency({ pluginName: 'cua-computer-use', dependencyId: 'cua-driver', confirmed: true, requestSource: 'agent' })).resolves.toMatchObject({ success: false, error: 'request_source_user_required' });
      await services.disableComputerUse({ requestSource: 'user' });
      const state = await services.reconnectComputerUse({ requestSource: 'user' });
      expect(state.state).toBe('disabled_by_user');
      expect(services.getComputerUseCapabilityStatus().mcpConnected).toBe(false);
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
});

function readJsonLineLog(path: string): Array<Record<string, unknown>> {
  if (!existsSync(path)) return [];
  return readFileSync(path, 'utf8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Record<string, unknown>);
}

function createCuaFixtureServices(
  rootDir: string,
  fixtureEnv: Record<string, string> = {},
) {
  const pluginRootDir = join(rootDir, '.xiaok', 'plugins');
  const cuaPluginDir = join(pluginRootDir, 'cua-computer-use');
  const serverPath = join(process.cwd(), '..', 'tests', 'support', 'cua-mcp-stdio-server.js');
  const dataRoot = join(rootDir, 'data');
  mkdirSync(cuaPluginDir, { recursive: true });
  mkdirSync(dataRoot, { recursive: true });
  writeFileSync(join(cuaPluginDir, 'plugin.json'), JSON.stringify({
    name: 'cua-computer-use',
    version: '0.1.0',
    mcpServers: [{
      name: 'cua-driver',
      type: 'stdio',
      command: process.execPath,
      args: [serverPath],
      env: fixtureEnv,
    }],
  }));

  return {
    dataRoot,
    services: createDesktopServices({
      dataRoot,
      kswarmService: mockKSwarmService(),
      now: () => 300,
      pluginRootDir,
      pluginDependencies: [{
        pluginName: 'cua-computer-use',
        dependency: {
          id: 'cua-driver',
          kind: 'macos_app_cli',
          displayName: 'CUA Driver',
          binaryCandidates: [process.execPath],
          health: { version: [process.execPath, '--version'] },
          mcp: { serverName: 'cua-driver', command: process.execPath, args: [serverPath], requiresUserActivation: true },
        },
      }],
      pluginDependencyStatusOptions: {
        platform: 'darwin',
        exists: (path) => path === process.execPath,
        runCommand: async () => ({ exitCode: 0, stdout: 'v1.2.3\n', stderr: '' }),
      },
      computerUseAppIdentity: {
        appPath: '/Applications/xiaok.app',
        bundleId: 'com.xiaok.desktop',
        teamId: 'TEAM123',
        isPackaged: true,
        nodeEnv: 'production',
      },
    }),
  };
}

async function withoutBrowserGlobals<T>(action: () => Promise<T>): Promise<T> {
  const windowDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: undefined });
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: undefined });
  try {
    return await action();
  } finally {
    if (windowDescriptor) Object.defineProperty(globalThis, 'window', windowDescriptor);
    else Reflect.deleteProperty(globalThis, 'window');
    if (navigatorDescriptor) Object.defineProperty(globalThis, 'navigator', navigatorDescriptor);
    else Reflect.deleteProperty(globalThis, 'navigator');
  }
}

describe('desktop services', () => {
  let rootDir: string;
  let ownedProjectClosers:Array<()=>Promise<void>>=[];
  async function openOriginalProjectService(projectId='proj-1'){
    const owned=await openOwnedWorkflowNormalCase({project:{id:projectId,name:'Original ordinary project',goal:'Verify original Desktop execution'},workflowName:'ordinary_entry_fixture',phaseTitle:'Read',prompt:'Read temporary state',label:'Original reader fixture'});
    let desktop:ReturnType<typeof createDesktopServices>|undefined;
    ownedProjectClosers.push(()=>owned.close(desktop));
    return {kswarmService:owned.kswarmService,handoff:owned.handoff,bind(service:ReturnType<typeof createDesktopServices>){desktop=service;}};
  }

  beforeEach(() => {
    rootDir = join(tmpdir(), `xiaok-desktop-services-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    mkdirSync(rootDir, { recursive: true });
    process.env.XIAOK_CONFIG_DIR = join(rootDir, 'config');
  });

  afterEach(async () => {
    const closers=ownedProjectClosers;ownedProjectClosers=[];const results=await Promise.allSettled(closers.reverse().map(close=>close()));
    const errors=results.filter((result):result is PromiseRejectedResult=>result.status==='rejected').map(result=>result.reason);
    if(errors.length)throw new AggregateError(errors,'owned_project_fixture_cleanup_unconfirmed');
    rmSync(rootDir, { recursive: true, force: true });
    delete process.env.XIAOK_CONFIG_DIR;
  });

  it('loads the curated assistant Skill and exposes the closed tools to the actual model adapter', async () => {
    const services=createDesktopServices({dataRoot:join(rootDir,'data'),kswarmService:mockKSwarmService()});
    const inbox=createDesktopAssistantInbox({dataRoot:join(rootDir,'data'),crypto:{isEncryptionAvailable:()=>true,encryptString:(s:string)=>Buffer.from(s),decryptString:(b:Buffer)=>b.toString()},mail:{list:()=>[]} as never,llm:{complete:vi.fn()},profile:()=>({active:true,timeZone:'UTC'}),search:async()=>'',launch:async()=>({taskId:'unused'}),canLaunch:()=>{},changed:()=>{},internal:async()=>[],facts:()=>[],reminders:{create:()=>'',cancel:()=>{}}});
    services.bindAssistantTools(inbox.tools,'user');
    await services.saveModelConfig({providerId:'kimi',apiKey:'sk-fixture'},undefined,'user');
    const captured:Array<{prompt:string;names:string[]}>=[];
    const stream=vi.spyOn(OpenAIAdapter.prototype,'stream').mockImplementation(async function*(_messages,tools,prompt){captured.push({prompt,names:tools.map(tool=>tool.name)});yield {type:'text',delta:'Ready'};yield {type:'done'};});
    try {
      const created=await services.createTask({prompt:'判断这些群消息是否需要关注',materials:[],context:{threadId:'a0c11111-1111-4111-8111-111111111111'}});
      await waitFor(async()=>['completed','failed'].includes((await services.recoverTask(created.taskId)).snapshot.status));
      expect(captured).toHaveLength(1);
      expect(captured[0].prompt).toContain('内置技能：小K助理');
      expect(captured[0].prompt).toContain('assistant_prepare_calendar_event');
      expect(captured[0].names).toEqual(expect.arrayContaining(['kim_judge_messages','kim_model_status','ask_user','assistant_list_calendar_events','assistant_prepare_calendar_event','assistant_analyze_messages']));
      for(const forbidden of ['tool_search','bash','spawn_agent','skill','install_skill'])expect(captured[0].names).not.toContain(forbidden);
    } finally {stream.mockRestore();inbox.dispose();await inbox.drain();inbox.close();}
  });

  it('delivers bounded whole original-message JSON through the actual assistant runner to the adapter', async () => {
    const {AssistantYzjClient}=await import('../../electron/assistant-yzj-cli.js');
    const {KimDecisionRuntime}=await import('../../../src/ai/kim/runtime.js');
    const {DEFAULT_CONFIG}=await import('../../../src/types.js');
    const {kimScores}=await import('../fixtures/kim-scores.js');
    const original='原文\n"quoted" '+ '汉'.repeat(9900);
    const cloud=new AssistantYzjClient({run:async args=>args[0]==='whoami'?{success:true,data:{openId:'self',orgId:'org'}}:args[1]==='group'?{success:true,data:{list:[{groupId:'g',groupName:'Synthetic'}]}}:{success:true,data:{list:Array.from({length:5},(_,i)=>({msgId:'m'+i,content:original,fromOpenId:i===0?'self':'other',sendTime:`2026-11-08T10:0${i}:00+08:00`}))}}});
    const realRead=cloud.readMessages.bind(cloud),realIdentity=cloud.identity.bind(cloud);
    const readSpy=vi.spyOn(AssistantYzjClient.prototype,'readMessages').mockImplementation(realRead),identitySpy=vi.spyOn(AssistantYzjClient.prototype,'identity').mockImplementation(realIdentity);
    const config=structuredClone(DEFAULT_CONFIG);config.kimDecision={enabled:true};
    const kim=new KimDecisionRuntime({load:async()=>config,save:async()=>{},client:{judge:async windows=>windows.map(()=>kimScores)} as never});
    const services=createDesktopServices({dataRoot:join(rootDir,'data'),kswarmService:mockKSwarmService()});
    const inbox=createDesktopAssistantInbox({dataRoot:join(rootDir,'data'),kim,crypto:{isEncryptionAvailable:()=>true,encryptString:(s:string)=>Buffer.from(s),decryptString:(b:Buffer)=>b.toString()},mail:{list:()=>[]} as never,llm:{complete:vi.fn()},profile:()=>({active:true,timeZone:'Asia/Shanghai'}),search:async()=>'',launch:async()=>({taskId:'unused'}),canLaunch:()=>{},changed:()=>{},internal:async()=>[],facts:()=>[],reminders:{create:()=>'',cancel:()=>{}}});
    services.bindAssistantTools(inbox.tools,'user');await services.saveModelConfig({providerId:'openai',apiKey:'sk-fixture'},undefined,'user');
    let turn=0;let received='';const stream=vi.spyOn(OpenAIAdapter.prototype,'stream').mockImplementation(async function*(messages){if(turn++===0){yield {type:'tool_use',id:'original-analysis',name:'assistant_analyze_messages',input:{startAt:'2026-11-02T00:00:00+08:00',endAt:'2026-11-08T23:59:59+08:00'}};}else{received=messages.flatMap(m=>m.content).filter(b=>b.type==='tool_result').map(b=>b.type==='tool_result'?b.content:'').find(s=>s.includes('outputOmitted'))??'';yield {type:'text',delta:'Analysis ready'};}yield {type:'done'};});
    try{const created=await services.createTask({prompt:'今天周日，分析本周消息',materials:[],context:{threadId:'a0c11111-1111-4111-8111-111111111111'}});await waitFor(async()=>['completed','failed'].includes((await services.recoverTask(created.taskId)).snapshot.status));expect(received).not.toBe('');const parsed=JSON.parse(received);expect(parsed.coverage.analyzed).toBe(5);expect(parsed.coverage.outputOmitted).toBeGreaterThan(0);expect(parsed.items.every((x:{text:string})=>x.text===original)).toBe(true);expect(Buffer.byteLength(received)).toBeLessThanOrEqual(100000);}finally{stream.mockRestore();readSpy.mockRestore();identitySpy.mockRestore();inbox.dispose();await inbox.drain();inbox.close();}
  });

  it('hashes the physical app.asar and restores Electron ASAR handling', () => {
    const appPath = join(rootDir, 'xiaok.app');
    const appAsarPath = join(appPath, 'Contents', 'Resources', 'app.asar');
    mkdirSync(join(appPath, 'Contents', 'Resources'), { recursive: true });
    writeFileSync(appAsarPath, 'xiaok-local-build');
    const electronProcess = process as NodeJS.Process & { noAsar?: boolean };
    electronProcess.noAsar = false;

    expect(resolveAppAsarSha256(appPath)).toBe(
      createHash('sha256').update('xiaok-local-build').digest('hex'),
    );
    expect(electronProcess.noAsar).toBe(false);
  });

  it('uses successful tool input output_path as artifact evidence when result omits it', () => {
    const outputPath = join(rootDir, 'slides.html');

    expect(resolveToolOutputArtifactPath(
      { output_path: outputPath },
      JSON.stringify({ success: true, preset: 'Data Story', stats: { page_count: 8 } }),
    )).toBe(outputPath);
  });

  it('does not use tool input output_path as artifact evidence when result reports failure', () => {
    const outputPath = join(rootDir, 'slides.html');

    expect(resolveToolOutputArtifactPath(
      { output_path: outputPath },
      JSON.stringify({ success: false, errors: ['render failed'] }),
    )).toBeNull();
    expect(resolveToolOutputArtifactPath(
      { output_path: outputPath },
      JSON.stringify({ success: false, output_path: outputPath, errors: ['render failed'] }),
    )).toBeNull();
  });

  it('uses lowercase write file_path as artifact evidence', () => {
    const outputPath = join(rootDir, 'report.md');

    expect(resolveWriteToolArtifactPath('write', { file_path: outputPath })).toBe(outputPath);
    expect(resolveWriteToolArtifactPath('read', { file_path: outputPath })).toBeNull();
  });

  it('detects a fresh artifact path from successful bash output', () => {
    const outputPath = join(rootDir, 'xiaok-2026-05-features.pdf');
    const toolStartedAt = Date.now();
    writeFileSync(outputPath, 'fake pdf');

    expect(resolveToolOutputArtifactPath(
      { command: `chrome --print-to-pdf=${outputPath} file:///tmp/source.html` },
      `1002509 bytes written to file ${outputPath}\n-rw-r--r-- 979K ${outputPath}`,
      { toolName: 'bash', toolStartedAt },
    )).toBe(outputPath);
  });

  it('does not treat an old bash-mentioned file as new artifact evidence', () => {
    const oldPath = join(rootDir, 'old-report.pdf');
    writeFileSync(oldPath, 'old pdf');
    utimesSync(oldPath, new Date(1_000), new Date(1_000));

    expect(resolveToolOutputArtifactPath(
      { command: `ls -lh ${oldPath}` },
      `-rw-r--r-- 979K ${oldPath}`,
      { toolName: 'bash', toolStartedAt: Date.now() },
    )).toBeNull();
  });

  it('renders report HTML through a semantic desktop tool without exposing plugin internals to the agent', async () => {
    const toolRoot = join(process.cwd(), `.tmp-report-tool-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    process.env.XIAOK_CONFIG_DIR = join(toolRoot, 'config');
    const distDir = join(process.env.XIAOK_CONFIG_DIR!, 'plugins', 'kai-report-creator', 'mcp-servers', 'report-renderer', 'dist');
    const rendererDir = join(distDir, 'renderer');
    try {
      mkdirSync(rendererDir, { recursive: true });
      writeFileSync(join(distDir, 'package.json'), '{"type":"commonjs"}\n');
      writeFileSync(join(rendererDir, 'html-builder.js'), 'import "missing-direct-renderer-dependency";\n');
      writeFileSync(join(distDir, 'server.bundle.js'), `
        const fs = require('node:fs');
        const path = require('node:path');
        let buffer = '';
        process.stdin.setEncoding('utf8');
        process.stdin.on('data', (chunk) => {
          buffer += chunk;
          let newlineIndex = buffer.indexOf('\\n');
          while (newlineIndex >= 0) {
            const line = buffer.slice(0, newlineIndex).trim();
            buffer = buffer.slice(newlineIndex + 1);
            if (line) handleMessage(JSON.parse(line));
            newlineIndex = buffer.indexOf('\\n');
          }
        });
        function handleMessage(message) {
          if (message.method === 'server/discover') {
            respond(message.id, { supportedVersions: ['2026-07-28'], capabilities: { tools: {} } });
            return;
          }
          if (message.method === 'initialize') {
            respond(message.id, { protocolVersion: '2026-07-28', capabilities: { tools: {} }, serverInfo: { name: 'report-renderer', version: 'test' } });
            return;
          }
          if (message.method === 'tools/call') {
            const args = message.params.arguments;
            fs.mkdirSync(path.dirname(args.output_path), { recursive: true });
            fs.writeFileSync(args.output_path, '<!DOCTYPE html><html data-template="kai-report-creator"><body>' + args.ir_content + ':' + (args.theme || '') + '</body></html>');
            respond(message.id, {
              content: [{
                type: 'text',
                text: JSON.stringify({
                  success: false,
                  output_path: args.output_path,
                  stats: { sectionCount: 1 },
                  validation: { l0_passed: true, l1_passed: true, l2_passed: true },
                  warnings: ['L3 validation failed: soft quality warning'],
                }),
              }],
              resultType: 'complete',
            });
          }
        }
        function respond(id, result) {
          process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, result }) + '\\n');
        }
      `);
      const outputPath = join(toolRoot, 'workflow-report.html');
      const tool = createReportArtifactTool();

      const result = JSON.parse(await tool.execute({
        ir_content: '---\ntitle: Smoke\n---\n\n## 结论\n\n:::callout type=note\nPASS\n:::',
        output_path: outputPath,
        theme: 'corporate-blue',
      })) as Record<string, unknown>;

      if (result.success !== true) {
        throw new Error(JSON.stringify(result));
      }
      expect(result).toMatchObject({ success: true, output_path: outputPath });
      expect(readFileSync(outputPath, 'utf-8')).toContain('Smoke');
    } finally {
      await new Promise(resolve => setTimeout(resolve, 100));
      try {
        rmSync(toolRoot, { recursive: true, force: true });
      } catch {
        // Windows can keep the just-exited MCP child process directory locked briefly.
      }
      process.env.XIAOK_CONFIG_DIR = join(rootDir, 'config');
    }
  });

  it('imports material, creates a task, runs without confirmation, and recovers result', async () => {
    const sourcePath = join(rootDir, 'A客户需求.md');
    const artifactPath = join(rootDir, 'A客户方案.pptx');
    writeFileSync(sourcePath, '# A 客户需求\n需要制造业数字化方案。');
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
      runner: async ({ sessionId, emitRuntimeEvent }) => {
        writeFileSync(artifactPath, 'fake pptx');
        emitRuntimeEvent({
          type: 'assistant_delta',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          delta: '模型',
        });
        emitRuntimeEvent({
          type: 'assistant_delta',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          delta: '回复内容',
        });
        emitRuntimeEvent({
          type: 'artifact_recorded',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stageId: 'stage_1',
          artifactId: 'artifact_1',
          label: 'A客户方案.pptx',
          kind: 'pptx',
          path: artifactPath,
        });
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: '模型回复内容',
        });
      },
    });

    const material = await services.importMaterial({
      taskId: 'desktop_task',
      filePath: sourcePath,
      role: 'customer_material',
    }, 'user');
    const created = await services.createTask({
      prompt: '帮我基于这些材料，生成一版给 A 客户 CIO 汇报的制造业数字化方案 PPT 初稿。',
      materials: [{ materialId: material.materialId }],
    });

    expect(created.understanding?.taskType).toBe('sales_deck');
    const replayed = await collectFirst(services.subscribeTask(created.taskId), 4);
    expect(replayed.map((event) => event.type)).not.toContain('needs_user');

    await waitFor(async () => (await services.recoverTask(created.taskId)).snapshot.status === 'completed');
    const recovered = await services.recoverTask(created.taskId);
    expect(recovered.snapshot.status).toBe('completed');
    expect(recovered.snapshot.events).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: 'result' }),
    ]));
    expect(recovered.snapshot.events).not.toEqual(expect.arrayContaining([
      expect.objectContaining({ type: 'progress', message: '正在解析材料' }),
      expect.objectContaining({ type: 'result', result: expect.objectContaining({ summary: '已生成可继续细化的方案大纲' }) }),
    ]));
    expect(recovered.snapshot.events
      .map(event => event.type === 'assistant_delta' ? event.delta : '')
      .join('')).toBe('模型回复内容');
    expect(recovered.snapshot.events).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: 'result', result: expect.objectContaining({ summary: '模型回复内容' }) }),
      expect.objectContaining({ type: 'result' }),
    ]));
  });

  it('creates a real desktop task with one RFC 4122 UUID session id', async () => {
    const observedSessionIds: string[] = [];
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
      runner: async ({ sessionId, emitRuntimeEvent }) => {
        observedSessionIds.push(sessionId);
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn-1',
          intentId: 'intent-1',
          stepId: 'step-1',
          note: 'done',
        });
      },
    });

    const created = await services.createTask({
      prompt: '验证 desktop session identity',
      materials: [],
    });
    await waitFor(async () => (await services.recoverTask(created.taskId)).snapshot.status === 'completed');

    expect(observedSessionIds).toHaveLength(1);
    expect(observedSessionIds[0]).toMatch(
      /^sess_[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it('keeps renderer-supplied local_ thread ids under strict continuity history checks', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });
    await services.saveModelConfig({ providerId: 'kimi', apiKey: 'sk-kimi' }, undefined, 'user');
    let adapterCalls = 0;
    const streamSpy = vi.spyOn(OpenAIAdapter.prototype, 'stream').mockImplementation(async function* () {
      adapterCalls += 1;
      yield { type: 'text', delta: 'ok' };
      yield { type: 'done' };
    });
    try {
      // Only Main-minted unthreaded IDs carry the server-side mark; a forged prefix must not.
      await withoutBrowserGlobals(async () => {
        await expect((async () => {
          const created = await services.createTask({
            prompt: '直接回复 ok',
            materials: [],
            context: { threadId: 'local_00000000-0000-4000-8000-000000000000' },
          });
          await waitFor(async () => {
            const status = (await services.recoverTask(created.taskId)).snapshot.status;
            return status === 'completed' || status === 'failed';
          });
          const recovered = await services.recoverTask(created.taskId);
          if (recovered.snapshot.status !== 'completed') throw new Error('not_readable');
        })()).rejects.toThrow('not_readable');
      });
      expect(adapterCalls).toBe(0);
    } finally {
      streamSpy.mockRestore();
    }
  });

  it('consumes the Main-minted unthreaded thread mark once its request has read history', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });
    await services.saveModelConfig({ providerId: 'kimi', apiKey: 'sk-kimi' }, undefined, 'user');
    const streamSpy = vi.spyOn(OpenAIAdapter.prototype, 'stream').mockImplementation(async function* () {
      yield { type: 'text', delta: 'ok' };
      yield { type: 'done' };
    });
    const settle = async (taskId: string) => {
      await waitFor(async () => {
        const status = (await services.recoverTask(taskId)).snapshot.status;
        return status === 'completed' || status === 'failed';
      });
      return (await services.recoverTask(taskId)).snapshot;
    };
    try {
      await withoutBrowserGlobals(async () => {
        const first = await settle((await services.createTask({ prompt: '直接回复 ok', materials: [] })).taskId);
        expect(first.status).toBe('completed');
        const mintedThreadId = first.context?.threadId;
        expect(mintedThreadId).toMatch(/^local_/);
        const before = streamSpy.mock.calls.length;
        await expect((async () => {
          const reused = await settle((await services.createTask({
            prompt: '直接回复 ok',
            materials: [],
            context: { threadId: mintedThreadId },
          })).taskId);
          if (reused.status !== 'completed') throw new Error('not_readable');
        })()).rejects.toThrow('not_readable');
        expect(streamSpy.mock.calls.length).toBe(before);
      });
    } finally {
      streamSpy.mockRestore();
    }
  });

  it('bounds the Main-minted unthreaded thread marks', () => {
    for (let index = 0; index < 1000; index += 1) markMintedLocalThread(`local_bound-${index}`);
    expect(mintedLocalThreadCount()).toBeLessThanOrEqual(256);
  });

  it('derives one provider-neutral cache affinity for a real default desktop task runner session', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });
    await services.saveModelConfig({ providerId: 'kimi', apiKey: 'sk-kimi' }, undefined, 'user');
    const observedOptions: Array<StreamOptions | undefined> = [];
    const observedPrompts: string[] = [];
    const streamSpy = vi.spyOn(OpenAIAdapter.prototype, 'stream').mockImplementation(async function* (
      _messages,
      _tools,
      _systemPrompt,
      options,
    ) {
      observedOptions.push(options);
      observedPrompts.push(_systemPrompt);
      yield { type: 'text', delta: 'ok' };
      yield { type: 'done' };
    });

    try {
      let taskId = '';
      await withoutBrowserGlobals(async () => {
        const created = await services.createTask({
          prompt: '直接回复 ok',
          materials: [],
        });
        taskId = created.taskId;
        await waitFor(async () => {
          const status = (await services.recoverTask(taskId)).snapshot.status;
          return status === 'completed' || status === 'failed';
        });
      });

      const recovered = await services.recoverTask(taskId);
      const sessionId = recovered.snapshot.sessionId;
      expect(sessionId).toMatch(
        /^sess_[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
      expect(observedOptions).toHaveLength(1);
      // The production default runner must send the simplified policy to the adapter.
      expect(observedPrompts).toHaveLength(1);
      expect(observedPrompts[0]).not.toContain('用户已经授权你使用所有工具');
      expect(observedPrompts[0]).toContain('read_material');
      expect(observedPrompts[0]).toContain('## 模型信息');
      expect(observedPrompts[0]).toContain('严禁 agent 取消 user-owned 或 assistant-owned');
      expect(observedOptions[0]).toEqual({
        cacheKey: expect.stringMatching(/^pc1_[0-9a-f]{64}$/),
        providerConversationAuthorization: expect.any(Object),
        signal: expect.any(AbortSignal),
      });
      expect(Object.isFrozen(observedOptions[0]?.providerConversationAuthorization)).toBe(true);
      expect(Reflect.ownKeys(observedOptions[0]?.providerConversationAuthorization ?? {})).toEqual([]);
    } finally {
      streamSpy.mockRestore();
    }
  });

  it('completes operational tasks without artifact evidence', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
      runner: async ({ sessionId, emitRuntimeEvent }) => {
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: '已创建 xiaok 定时任务。',
        });
      },
    });

    const task = await services.createTask({
      prompt: '创建定时任务，每天晚上11点同步mydocs',
      materials: [],
    });

    await waitFor(async () => (await services.recoverTask(task.taskId)).snapshot.status === 'completed');
    const recovered = await services.recoverTask(task.taskId);
    expect(recovered.snapshot.status).toBe('completed');
    expect(recovered.snapshot.events).not.toEqual(expect.arrayContaining([
      expect.objectContaining({ type: 'error', message: 'Task is being completed without artifact evidence.' }),
    ]));
  });

  it('reads the current start protocol through the actual Main manager and original B HTTP owner',async()=>{
    const fixture=await openOwnedWorkflowNormalCase({project:{id:'proj-1',name:'Project',goal:'Read temporary state'},workflowName:'native_start_read_fixture',phaseTitle:'Read',prompt:'Read temporary state',label:'Read'});
    try{const receipt=await fixture.kswarmService.readProjectExecutionStart!('proj-1');expect(receipt.classification).toBe('ordinary');expect(receipt.bindingDigest).toMatch(/^[a-f0-9]{64}$/);expect(()=>fixture.kswarmService.assertProjectExecutionStartRead!('proj-1',receipt)).not.toThrow();expect(fixture.fixture.requestLog.filter(call=>call.path.endsWith('/execution-start-admission'))).toHaveLength(1);}
    finally{await fixture.close();}
  });

  it('routes actual selected fixture ports only to its owned endpoints and restores caller port state',async()=>{
    const keys=['XIAOK_DESKTOP_PORT','INTENT_BROKER_PORT','KSWARM_PORT','XIAOK_DESKTOP_DISCOVERY_FILE'] as const;
    const previous=keys.map(key=>process.env[key]);
    const occupied=createServer();let owned:Awaited<ReturnType<typeof openOwnedWorkflowNormalCase>>|undefined,first:{raw:unknown}|undefined;
    const failures:unknown[]=[];
    try{
      await new Promise<void>((yes,no)=>{occupied.once('error',no);occupied.listen(0,'127.0.0.1',yes);});
      const occupiedPort=(occupied.address() as AddressInfo).port;
      process.env.XIAOK_DESKTOP_PORT=String(occupiedPort);process.env.INTENT_BROKER_PORT=String(occupiedPort);
      owned=await openOwnedWorkflowNormalCase({project:{id:'proj-selected',name:'Owned ports',goal:'Read'},workflowName:'owned_selected_ports',phaseTitle:'Read',prompt:'Read',label:'Read'});
      const receipt=await owned.kswarmService.readProjectExecutionStart!('proj-selected');
      expect(receipt.classification).toBe('ordinary');
      const selected=readDesktopServicePorts(desktopServiceDiscoveryFile());expect(selected.broker).not.toBe(occupiedPort);
      expect(process.env.XIAOK_DESKTOP_PORT).toBe(String(selected.broker));expect(process.env.INTENT_BROKER_PORT).toBe(String(selected.broker));expect(process.env.KSWARM_PORT).toBe(String(selected.kswarm));
      let foreign=1;while(foreign===selected.broker||foreign===selected.kswarm)foreign++;
      const count=owned.fixture.requestLog.length;
      for(const url of [`http://127.0.0.1:${foreign}/health`,`https://127.0.0.1:${selected.broker}/health`,`http://fixture.invalid:${selected.broker}/health`])await expect(fetch(url)).rejects.toThrow('fixture_unowned_fetch_target_denied');
      expect(owned.fixture.requestLog).toHaveLength(count);
      await owned.close();owned=undefined;
      expect(process.env.XIAOK_DESKTOP_PORT).toBe(String(occupiedPort));expect(process.env.INTENT_BROKER_PORT).toBe(String(occupiedPort));
      expect(process.env.XIAOK_DESKTOP_DISCOVERY_FILE).toBe(previous[3]);
    }catch(raw){first={raw};}
    if(owned)try{await owned.close();}catch(raw){failures.push(raw);}
    if(occupied.listening)try{await new Promise<void>((yes,no)=>occupied.close(error=>error?no(error):yes()));}catch(raw){failures.push(raw);}
    for(let i=0;i<keys.length;i++){const value=previous[i];if(value===undefined)delete process.env[keys[i]];else process.env[keys[i]]=value;}
    if(first){if(failures.length)throw new AggregateError([first.raw,...failures],'owned_ports_body_and_cleanup_failed',{cause:first.raw});throw first.raw;}
    if(failures.length)throw new AggregateError(failures,'owned_ports_cleanup_failed');
  });

  it.each(['missing','denied'])('rejects the %s original start reader before handoff directories, started events or model work', async kind => {
    const kswarm=mockKSwarmService(),started=vi.fn(),runner=vi.fn(async ({sessionId,emitRuntimeEvent}:any)=>{await emitRuntimeEvent({type:'receipt_emitted',sessionId,turnId:'fixture-turn',intentId:'fixture-intent',stepId:'fixture-step',note:'fixture complete'});});
    if(kind==='denied'){
      kswarm.readProjectExecutionStart=async()=>{throw Error('PROJECT_EXECUTION_PROFILE_UNQUALIFIED');};
      kswarm.assertProjectExecutionStartRead=()=>{throw Error('unreachable_original_read_assert');};
    }
    const blocked=join(rootDir,'not-admitted-artifacts'),services=createDesktopServices({dataRoot:join(rootDir,'data'),kswarmService:kswarm,runner});let failure:unknown;
    try{
      try{await services.runKSwarmHandoffTask({handoff:{kind:'kswarm_task_handoff_v1',runId:'fixture-run',project:{id:'fixture-project',name:'Fixture',goal:'Read state',requirements:'',artifactsDir:blocked},task:{id:'fixture-project__task',title:'Task',brief:'Read state'}},targetParticipantId:'xiaok-worker',onExecutionStarted:started});}catch(error){failure=error;}
      expect(existsSync(blocked)).toBe(false);expect(started).not.toHaveBeenCalled();expect(runner).not.toHaveBeenCalled();expect(failure).toBeInstanceOf(Error);
    }finally{await services.closeTaskSourceWritersForMigration();await services.disposeMultiAgent();}
  });

  it.each(['read_return','started_return','queued_resume'] as const)('rejects an actual revoked Main reader at the %s handoff frame',async frame=>{
    const original=await openOriginalProjectService('revoked-project'),manager=original.kswarmService;
    const coordinator=new DesktopExecutionCoordinator({backgroundCapacity:1,projectWorkerCapacity:1});
    const blocker=frame==='queued_resume'?await coordinator.acquireLease({policy:'ordinary',lane:'project_worker'}):undefined;
    if(frame==='read_return'){
      const read=manager.readProjectExecutionStart!.bind(manager);
      manager.readProjectExecutionStart=async projectId=>{const receipt=await read(projectId);await sealAndDrainKSwarmServiceInstance(manager);return receipt;};
    }
    const started=vi.fn(async()=>{if(frame==='started_return')await sealAndDrainKSwarmServiceInstance(manager);});
    const runner=vi.fn(async()=>{throw Error('revoked_runner_must_not_start');});
    const services=createDesktopServices({dataRoot:join(rootDir,'data'),kswarmService:manager,runner,executionCoordinator:coordinator});original.bind(services);
    const artifactsDir=join(rootDir,'revoked-artifacts');
    const work=services.runKSwarmHandoffTask({handoff:{kind:'kswarm_task_handoff_v1',runId:'revoked-run',project:{id:'revoked-project',name:'Original',goal:'Read temporary state',requirements:'',artifactsDir},task:{id:'revoked-task',title:'Read temporary state'}},onExecutionStarted:started});
    void work.catch(()=>{});
    try{
      if(frame==='queued_resume'){await vi.waitFor(()=>expect(coordinator.snapshot().waiting).toBe(1));await sealAndDrainKSwarmServiceInstance(manager);blocker!.release();}
      await expect(work).rejects.toThrow();expect(runner).not.toHaveBeenCalled();
      expect(started).toHaveBeenCalledTimes(frame==='started_return'?1:0);
      if(frame==='read_return')expect(existsSync(artifactsDir)).toBe(false);
    }finally{blocker?.release();}
  });

  it.each(['assign_po','review_submission','plan_approved'] as const)('refuses %s with no original start reader before a model or business mutation',async kind=>{
    const requests:Array<{path:string;method:string}>=[];
    const manager=mockKSwarmService();manager.request=async(path,init)=>{requests.push({path,method:init?.method??'GET'});if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:'missing-reader',producer:'broker_legacy_v1'});return Response.json({ok:true,project:{id:'missing-reader',status:'active'},tasks:[{id:'task-1',projectId:'missing-reader',status:'submitted',title:'Review',brief:'Read temporary state'}]});};
    const runner=vi.fn(async({sessionId,emitRuntimeEvent}:any)=>{await emitRuntimeEvent({type:'receipt_emitted',sessionId,turnId:'turn-1',intentId:'intent-1',stepId:'step-1',note:JSON.stringify({passed:false,feedback:'Fixture',analysis:'Fixture',phases:[]})});});
    const services=createDesktopServices({dataRoot:join(rootDir,'data'),kswarmService:manager,runner});
    try{
      const input={payload:{projectId:'missing-reader',taskId:'task-1',goal:'Read temporary state'}};
      const result=kind==='assign_po'?await services.runKSwarmAssignPo(input):kind==='review_submission'?await services.runKSwarmReviewSubmission(input):await services.runKSwarmPlanApproved(input);
      expect(runner).not.toHaveBeenCalled();expect(requests.filter(request=>request.method==='POST')).toEqual([]);expect(result).toMatchObject({ok:false,error:'project_execution_start_reader_unavailable'});
    }finally{await services.closeTaskSourceWritersForMigration();await services.disposeMultiAgent();}
  });

  it.each(['next_reader_revoked','review_write_rejected'] as const)('keeps the original review ACK distinct from %s',async fault=>{
    const original=await openOriginalProjectService('review-ack'),manager=original.kswarmService;
    const requests:string[]=[];let acknowledged=false;
    manager.request=async(path,init)=>{
      requests.push(`${init?.method??'GET'} ${path}`);
      if(path.endsWith('/review')){
        if(fault==='review_write_rejected')return Response.json({ok:false,error:'fixture_review_write_rejected'},{status:409});
        acknowledged=true;await sealAndDrainKSwarmServiceInstance(manager);return Response.json({ok:true});
      }
      if(path==='/projects/review-ack')return Response.json({project:{id:'review-ack',name:'Original',goal:'Review temporary state',status:'active'},tasks:[{id:'task-1',projectId:'review-ack',title:'Review temporary state',brief:'Read current output',status:acknowledged?'done':'submitted'}]});
      throw Error('unexpected_review_continuation_request');
    };
    const runner=vi.fn(async({sessionId,emitRuntimeEvent}:any)=>{await emitRuntimeEvent({type:'receipt_emitted',sessionId,turnId:'turn-1',intentId:'intent-1',stepId:'step-1',note:JSON.stringify({passed:true,feedback:'Reviewed current task',planRevisionNeeded:false})});});
    const services=createDesktopServices({dataRoot:join(rootDir,'data'),kswarmService:manager,runner});original.bind(services);
    const result=await services.runKSwarmReviewSubmission({payload:{projectId:'review-ack',taskId:'task-1'}});
    expect(runner).toHaveBeenCalledTimes(1);expect(requests.filter(request=>request.endsWith('/review'))).toHaveLength(1);expect(requests.some(request=>request.endsWith('/synthesize'))).toBe(false);
    if(fault==='next_reader_revoked')expect(result).toMatchObject({ok:true,reviewCommitted:true,continuation:{ok:false,phase:'synthesis'}});
    else expect(result).toMatchObject({ok:false,error:'kswarm_http_409'});
  });

  it.each([{producer:['desktop_main_v1']},{producer:['broker_legacy_v1']},{producer:{}},{producer:'future-producer'}])('rejects malformed original producer metadata %j before a second PO model',async({producer})=>{
    const original=await openOriginalProjectService('producer-wire'),manager=original.kswarmService,posts:string[]=[];
    manager.request=async(path,init)=>{if(init?.method==='POST')posts.push(path);if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:'producer-wire',producer});return Response.json({ok:true});};
    const runner=vi.fn(async({sessionId,emitRuntimeEvent}:any)=>{await emitRuntimeEvent({type:'receipt_emitted',sessionId,turnId:'turn-1',intentId:'intent-1',stepId:'step-1',note:JSON.stringify({analysis:'Fixture',phases:[]})});});
    const services=createDesktopServices({dataRoot:join(rootDir,'data'),kswarmService:manager,runner});original.bind(services);
    const result=await services.runKSwarmAssignPo({payload:{projectId:'producer-wire',goal:'Retain original owner'}});
    expect(runner).not.toHaveBeenCalled();expect(posts).toEqual([]);expect(result).toEqual({ok:false,error:'initial_plan_producer_unverified'});
  });

  it.each(['discussion','workspace'] as const)('denies the direct Main project %s entry before material import or runner without an original reader',async entry=>{
    const runner=vi.fn(async({sessionId,emitRuntimeEvent}:any)=>{await emitRuntimeEvent({type:'receipt_emitted',sessionId,turnId:'turn',intentId:'intent',stepId:'step',note:'must not start'});});
    const services=createDesktopServices({dataRoot:join(rootDir,'data'),kswarmService:mockKSwarmService(),runner});
    const sourcePath=join(rootDir,'private-project-brief.md');writeFileSync(sourcePath,'# Original project attachment');
    const imported=vi.spyOn(MaterialRegistry.prototype,'importMaterial'),release=vi.fn(async()=>{});let failure:unknown;
    try{
      try{
        if(entry==='discussion')await services.runCollaborationRoomAgentTask({roomId:'r',roomTitle:'Project',roomRevision:1,roomMessageId:'m',logicalAgentId:'xiaok-worker',contextScope:{kind:'project',projectId:'p'},messages:[],attachmentPaths:[sourcePath],contextWindow:{fromSequence:0,toSequence:0,totalMessages:0,isComplete:true,snapshotAt:''}},'wake');
        else{
          const context:any={roomId:'r',logicalAgentId:'xiaok-worker',claimId:'claim',runId:'run',executorInstanceId:'ex',workspaceId:'w',bindingId:'b',generation:1,instructionsRevision:0,effectiveCwd:rootDir,publishedInstructions:'',taskId:'p__t',contextScope:{kind:'project',projectId:'p'}};
          await services.runWorkspaceProjectTask({handoff:{kind:'kswarm_task_handoff_v1',runId:'run',project:{id:'p',name:'Project',goal:'Read state',workFolder:rootDir},task:{id:'p__t',title:'Read state'},workspaceContext:context},workspace:{context,port:{authorize:async()=>{},release,acquireChild:async()=>{throw Error('no_child');},submitManifest:async()=>{}}}});
        }
      }catch(error){failure=error;}
      expect(imported).not.toHaveBeenCalled();expect(runner).not.toHaveBeenCalled();expect(failure).toMatchObject({message:'project_execution_start_reader_unavailable'});
      if(entry==='workspace')expect(release).toHaveBeenCalledTimes(1);
    }finally{imported.mockRestore();await services.closeTaskSourceWritersForMigration();await services.disposeMultiAgent();}
  });

  it.each(['task','workflow'] as const)('keeps the original transport guard on the Main %s entry instead of replacing it with a fresh read',async entry=>{
    const original=await openOriginalProjectService(),runner=vi.fn(async({sessionId,emitRuntimeEvent}:any)=>{await emitRuntimeEvent({type:'receipt_emitted',sessionId,turnId:'t',intentId:'i',stepId:'s',note:'done'});});
    const service=createDesktopServices({dataRoot:join(rootDir,'data'),kswarmService:original.kswarmService,runner});original.bind(service);
    const read=vi.spyOn(original.kswarmService,'readProjectExecutionStart'),sentinel=Error('original_transport_start_revoked');let failure:unknown;
    try{
      const beforeEffects=()=>{throw sentinel;};
      try{if(entry==='workflow')await Reflect.apply(service.runKSwarmWorkflowNode,service,[{handoff:original.handoff,beforeEffects}]);else await Reflect.apply(service.runKSwarmHandoffTask,service,[{handoff:{kind:'kswarm_task_handoff_v1',runId:'r',project:{id:'proj-1',name:'Project',goal:'Read',workFolder:rootDir},task:{id:'t',title:'Read'}},beforeEffects}]);}catch(error){failure=error;}
      expect(read).not.toHaveBeenCalled();expect(runner).not.toHaveBeenCalled();expect(failure).toBe(sentinel);
    }finally{read.mockRestore();}
  });

  it('releases the original Room claim if its private guard expires after helper return but before executor entry',async()=>{
    const runner=vi.fn(async()=>{}),services=createDesktopServices({dataRoot:join(rootDir,'data'),runner}),release=vi.fn(async()=>{});
    let allowed=true,scheduled=false;const sentinel=Error('original_room_preentry_revoked');
    const beforeEffects=()=>{if(!allowed)throw sentinel;if(!scheduled){scheduled=true;queueMicrotask(()=>{allowed=false;});}};
    const context:any={roomId:'r',logicalAgentId:'xiaok-worker',claimId:'claim',runId:'run',executorInstanceId:'ex',workspaceId:'w',bindingId:'b',generation:1,instructionsRevision:0,effectiveCwd:rootDir,publishedInstructions:'',contextScope:{kind:'room_only'}};
    try{
      await expect(services.runCollaborationRoomAgentTask({roomId:'r',roomTitle:'Room',roomRevision:1,roomMessageId:'m',logicalAgentId:'xiaok-worker',contextScope:{kind:'room_only'},messages:[],attachmentPaths:[],contextWindow:{fromSequence:0,toSequence:0,totalMessages:0,isComplete:true,snapshotAt:''}},'wake',{context,beforeEffects,port:{authorize:async()=>{},release,acquireChild:async()=>{throw Error('no_child');},submitManifest:async()=>{}}})).rejects.toBe(sentinel);
      expect(runner).not.toHaveBeenCalled();expect(release).toHaveBeenCalledTimes(1);expect(release.mock.calls[0]?.[1]).toMatchObject({kind:'resources-disposed',verified:true});
    }finally{await services.closeTaskSourceWritersForMigration();await services.disposeMultiAgent();}
  });

  it('runs a kswarm handoff through desktop runtime and returns artifact provenance', async () => {
    const original=await openOriginalProjectService('proj-1');
    const artifactPath = join(rootDir, 'report.md');
    let receivedPrompt = '';
    let receivedSessionId = '';
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: original.kswarmService,
      now: () => 300,
      runner: async ({ sessionId, prompt, emitRuntimeEvent }) => {
        receivedSessionId = sessionId;
        receivedPrompt = prompt;
        writeFileSync(artifactPath, '# Report');
        emitRuntimeEvent({
          type: 'artifact_recorded',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stageId: 'stage_1',
          artifactId: 'artifact_1',
          label: 'report.md',
          kind: 'markdown',
          path: artifactPath,
        });
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: '报告已生成。',
        });
      },
    });
    original.bind(services);

    const result = await services.runKSwarmHandoffTask({
      handoff: {
        kind: 'kswarm_task_handoff_v1',
        runId: 'run-1',
        project: { id: 'proj-1', name: 'Project', goal: 'Write report', requirements: '', artifactsDir: join(rootDir, 'artifacts') },
        task: {
          id: 'proj-1__item-1',
          title: 'Write',
          brief: 'Write markdown',
          requiredOutputs: [{ type: 'markdown', enforcement: 'hard' }, { kind: 'report_html' }, 'json'],
        },
      },
      targetParticipantId: 'xiaok-po',
    });

    expect(receivedPrompt.replaceAll(rootDir, '<ROOT>').replaceAll(String.fromCharCode(92), '/')).toMatchSnapshot();
    expect(receivedPrompt).toContain(`产物目录：${join(rootDir, 'artifacts')}`);
    expect(receivedPrompt).toContain('浏览器打印/print-to-pdf');
    expect(receivedPrompt).toContain('不要用 make-pdf');
    expect(receivedPrompt).toContain('必须产出：markdown, report_html, json');
    expect(receivedPrompt).not.toContain('[object Object]');
    expect(receivedSessionId).toMatch(
      /^sess_[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(result).toMatchObject({
      summary: '报告已生成。',
      artifacts: [{ path: artifactPath, kind: 'markdown', label: 'report.md' }],
      provenance: {
        runtimeSource: 'desktop-agent-runtime',
        producingAgent: 'xiaok-po',
      },
    });
  });

  it('cancels a kswarm handoff task when its runtime signal is aborted', async () => {
    const original=await openOriginalProjectService('proj-1');
    const controller = new AbortController();
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: original.kswarmService,
      now: () => 300,
      runner: async () => {
        controller.abort();
      },
    });
    original.bind(services);

    await expect(services.runKSwarmHandoffTask({
      handoff: {
        kind: 'kswarm_task_handoff_v1',
        runId: 'run-1',
        project: { id: 'proj-1', name: 'Project', goal: 'Write report', requirements: '', artifactsDir: join(rootDir, 'artifacts') },
        task: {
          id: 'proj-1__item-1',
          title: 'Write',
        },
      },
      targetParticipantId: 'xiaok-po',
      signal: controller.signal,
    })).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('runs a task workflow node without reporting system plan artifacts as deliverables', async () => {
    const owned = await openOwnedWorkflowNormalCase({
      project: { id: 'proj-workflow', name: 'Workflow project', goal: 'Verify workflow' },
      issuer: 'po_generated',
      tasks: [{
        title: 'Write final report',
        acceptanceCriteria: '必须包含真实 workflow run ID。',
        requiredOutputs: ['markdown'],
      }],
    });
    let services: ReturnType<typeof createDesktopServices> | undefined;
    try {
    const workFolder = owned.fixture.workspace.path;
    const artifactsDir = join(workFolder, 'artifacts');
    const finalArtifactPath = join(artifactsDir, 'workflow-final-report.md');
    const planArtifactPath = join(artifactsDir, 'plan-v1.md');
    let receivedPrompt = '';
    services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: owned.kswarmService,
      now: () => 300,
      runner: async ({ prompt, emitRuntimeEvent, sessionId }) => {
        receivedPrompt = prompt;
        mkdirSync(artifactsDir, { recursive: true });
        writeFileSync(planArtifactPath, '# System plan');
        writeFileSync(finalArtifactPath, '# Final report');
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: JSON.stringify({
            output: {
              summary: '最终报告已生成。',
              artifacts: [{ path: finalArtifactPath, kind: 'markdown', label: 'workflow-final-report.md' }],
              evidenceRefs: [`artifact:${finalArtifactPath}`],
            },
          }),
        });
      },
    });

    const result = await services.runKSwarmWorkflowNode({
      handoff: owned.handoff,
      targetParticipantId: 'xiaok-worker',
    });

    expect(receivedPrompt).toContain(`真实 workflow run ID 是 ${owned.handoff.workflowRunId}`);
    expect(result.output?.artifacts).toEqual([
      { path: 'artifacts/workflow-final-report.md', kind: 'markdown', label: 'workflow-final-report.md' },
    ]);
    expect(result.output?.evidenceRefs).toEqual(['artifact:artifacts/workflow-final-report.md']);
    } finally { await owned.close(services); }
  });

  it('runs a project workflow node as a whole-project deliverable producer', async () => {
    const owned = await openOwnedWorkflowNormalCase({
      project: { id: 'proj-project-workflow', name: 'Workflow project', goal: 'Deliver whole project' },
      issuer: 'po_generated_project',
      tasks: [{ title: '收集资料' }, { title: '生成最终报告' }],
    });
    let services: ReturnType<typeof createDesktopServices> | undefined;
    try {
    const workFolder = owned.fixture.workspace.path;
    const artifactsDir = join(workFolder, 'artifacts');
    const finalArtifactPath = join(artifactsDir, 'project-final-report.md');
    let receivedPrompt = '';
    services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: owned.kswarmService,
      now: () => 300,
      runner: async ({ prompt, emitRuntimeEvent, sessionId }) => {
        receivedPrompt = prompt;
        mkdirSync(artifactsDir, { recursive: true });
        writeFileSync(finalArtifactPath, '# Project final report');
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: JSON.stringify({
            output: {
              summary: '项目最终报告已生成。',
              artifacts: [{ path: finalArtifactPath, kind: 'markdown', label: 'project-final-report.md' }],
              evidenceRefs: [`artifact:${finalArtifactPath}`],
            },
          }),
        });
      },
    });

    const result = await services.runKSwarmWorkflowNode({
      handoff: owned.handoff,
      targetParticipantId: 'xiaok-worker',
    });

    expect(receivedPrompt).toContain('执行整个项目');
    expect(receivedPrompt).toContain('最终项目交付物');
    expect(receivedPrompt).toContain(`真实 workflow run ID 是 ${owned.handoff.workflowRunId}`);
    expect(receivedPrompt).not.toContain('sourceTask 是唯一工作范围');
    expect(result.output?.artifacts).toEqual([
      { path: 'artifacts/project-final-report.md', kind: 'markdown', label: 'project-final-report.md' },
    ]);
    expect(result.output?.evidenceRefs).toEqual(['artifact:artifacts/project-final-report.md']);
    } finally { await owned.close(services); }
  });

  it('runs a script-generated workflow agent node from the node prompt instead of project diagnosis', async () => {
    const owned = await openOwnedWorkflowNormalCase({"project":{"id":"proj-script-workflow","name":"AI products","goal":"分析 AI 产品动态"},"workflowName":"ai_products_analysis_may_2026","prompt":"搜索并分析 Anthropic 与 Meta 在 2026 年 5 月的 AI 产品动态。","label":"Anthropic+Meta 动态采集","phaseTitle":"Anthropic+Meta 动态采集"});
    let services: ReturnType<typeof createDesktopServices> | undefined;
    try {
    const workFolder = owned.fixture.workspace.path;
    const artifactsDir = join(workFolder, 'artifacts');
    const finalArtifactPath = join(artifactsDir, 'script-agent-report.md');
    let receivedPrompt = '';
    services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: owned.kswarmService,
      now: () => 300,
      runner: async ({ prompt, emitRuntimeEvent, sessionId }) => {
        receivedPrompt = prompt;
        mkdirSync(artifactsDir, { recursive: true });
        writeFileSync(finalArtifactPath, '# Script agent report');
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: JSON.stringify({
            output: {
              summary: '脚本节点报告已生成。',
              artifacts: [{ path: finalArtifactPath, kind: 'markdown', label: 'script-agent-report.md' }],
              evidenceRefs: [`artifact:${finalArtifactPath}`],
            },
          }),
        });
      },
    });

    const result = await services.runKSwarmWorkflowNode({
      handoff: owned.handoff,
      targetParticipantId: 'xiaok-worker',
    });

    expect(receivedPrompt).toContain('搜索并分析 Anthropic 与 Meta 在 2026 年 5 月的 AI 产品动态。');
    expect(receivedPrompt).toContain(`产物目录：${artifactsDir}`);
    expect(receivedPrompt).toContain('请执行节点输入中的 prompt');
    expect(receivedPrompt).not.toContain('请检查项目状态、任务状态、阻塞点和下一步建议');
    expect(result.output?.summary).toBe('脚本节点报告已生成。');
    expect(result.output?.artifacts).toEqual([
      { path: 'artifacts/script-agent-report.md', kind: 'markdown', label: 'script-agent-report.md' },
    ]);
    expect(result.output?.evidenceRefs).toEqual(['artifact:artifacts/script-agent-report.md']);
  
    } finally { await owned.close(services); }
  });

  it('falls back to raw markdown summary when a script node returns non-JSON output', async () => {
    const owned = await openOwnedWorkflowNormalCase({"project":{"id":"proj-markdown-fallback","name":"AI products","goal":"分析 AI 产品动态"},"workflowName":"ai_products_analysis_may_2026","prompt":"输出战略与市场分析。","label":"战略与市场分析","phaseTitle":"战略与市场分析"});
    let services: ReturnType<typeof createDesktopServices> | undefined;
    try {
    const workFolder = owned.fixture.workspace.path;
    const markdownSummary = [
      '## 战略与市场分析',
      '',
      '苍穹GPT 的定价区间为 {待确认}，详见下文分析。',
      '',
      '- 要点一：市场份额持续扩大',
      '- 要点二：竞品动态密集',
    ].join('\n');
    services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: owned.kswarmService,
      now: () => 300,
      runner: async ({ emitRuntimeEvent, sessionId }) => {
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: markdownSummary,
        });
      },
    });

    const result = await services.runKSwarmWorkflowNode({
      handoff: owned.handoff,
      targetParticipantId: 'xiaok-worker',
    });

    expect(result.output?.summary).toBe(markdownSummary);
  
    } finally { await owned.close(services); }
  });

  it('retries a script-generated workflow node once after a transient stream close', async () => {
    const owned = await openOwnedWorkflowNormalCase({"project":{"id":"proj-script-workflow-retry","name":"Workflow retry","goal":"验证 transient retry"},"workflowName":"dynamic_workflow_retry","prompt":"执行一次可能发生 transient stream close 的节点。","label":"重试节点","phaseTitle":"并行 Smoke 检查"});
    let services: ReturnType<typeof createDesktopServices> | undefined;
    try {
    const workFolder = owned.fixture.workspace.path;
    const artifactsDir = join(workFolder, 'artifacts');
    const finalArtifactPath = join(artifactsDir, 'retry-script-agent-report.md');
    const runner = vi.fn(async ({ emitRuntimeEvent, sessionId }) => {
      if (runner.mock.calls.length === 1) {
        throw new Error('Premature close');
      }
      mkdirSync(artifactsDir, { recursive: true });
      writeFileSync(finalArtifactPath, '# Retry script agent report');
      emitRuntimeEvent({
        type: 'receipt_emitted',
        sessionId,
        turnId: 'turn_retry',
        intentId: 'intent_retry',
        stepId: 'step_retry',
        note: JSON.stringify({
          output: {
            summary: '重试后脚本节点报告已生成。',
            artifacts: [{ path: finalArtifactPath, kind: 'markdown', label: 'retry-script-agent-report.md' }],
            evidenceRefs: [`artifact:${finalArtifactPath}`],
          },
        }),
      });
    });
    services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: owned.kswarmService,
      now: () => 300,
      runner,
    });

    const result = await services.runKSwarmWorkflowNode({
      handoff: owned.handoff,
      targetParticipantId: 'xiaok-worker',
    });

    expect(runner).toHaveBeenCalledTimes(2);
    expect(result.output?.summary).toBe('重试后脚本节点报告已生成。');
    expect(result.output?.artifacts).toEqual([
      { path: 'artifacts/retry-script-agent-report.md', kind: 'markdown', label: 'retry-script-agent-report.md' },
    ]);
  
    } finally { await owned.close(services); }
  });

  it('fails a workflow node when the desktop runner fails instead of leaving it running', async () => {
    const owned = await openOwnedWorkflowNormalCase({"project":{"id":"proj-script-workflow-failed","name":"Workflow failed","goal":"验证失败收敛"},"workflowName":"dynamic_workflow_smoke","prompt":"执行会失败的节点。","label":"失败节点","phaseTitle":"并行 Smoke 检查"});
    let services: ReturnType<typeof createDesktopServices> | undefined;
    try {
    const workFolder = owned.fixture.workspace.path;
    const runner = vi.fn(async () => {
      throw new Error('simulated_worker_failure');
    });
    services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: owned.kswarmService,
      now: () => 300,
      runner,
    });

    await expect(services.runKSwarmWorkflowNode({
      handoff: owned.handoff,
      targetParticipantId: 'xiaok-worker',
    })).rejects.toThrow(/desktop_task_failed/);
    expect(runner).toHaveBeenCalledTimes(1);
  
    } finally { await owned.close(services); }
  });

  it('probes the current model without running a user task', async () => {
    const runner = vi.fn(async () => {
      throw new Error('probe_must_not_run_user_task');
    });
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
      runner,
      readinessModelProbe: vi.fn().mockResolvedValue({ ok: true }),
    });

    const result = await services.runKSwarmReadinessProbe({ targetParticipantId: 'xiaok-po' });

    expect(result).toMatchObject({
      ok: true,
      runtimeSource: 'desktop-agent-runtime',
      participantId: 'xiaok-po',
      capabilities: expect.arrayContaining(['planning', 'research']),
      outputCapabilities: expect.arrayContaining(['markdown', 'report_html']),
    });
    expect(runner).not.toHaveBeenCalled();
  });

  it('lists plugin dependency health with resolved binary and rejects unconfirmed installs', async () => {
    const pluginRootDir = join(rootDir, '.xiaok', 'plugins');
    const pluginDir = join(pluginRootDir, 'cua-computer-use');
    mkdirSync(pluginDir, { recursive: true });
    writeFileSync(join(pluginDir, 'plugin.json'), JSON.stringify({ name: 'cua-computer-use' }));
    const dependency: ExternalPluginDependency = {
      id: 'cua-driver',
      kind: 'macos_app_cli',
      displayName: 'CUA Driver',
      binaryCandidates: ['~/.local/bin/cua-driver', 'cua-driver'],
      minVersion: '0.1.0',
      install: {
        kind: 'official_installer',
        sourceUrl: 'https://raw.githubusercontent.com/trycua/cua/main/libs/cua-driver/scripts/install.sh',
        requiresUserConfirmation: true,
      },
      health: {
        version: ['~/.local/bin/cua-driver', '--version'],
        permissions: ['~/.local/bin/cua-driver', 'check_permissions'],
      },
    };
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
      pluginRootDir,
      pluginDependencies: [{ pluginName: 'cua-computer-use', dependency }],
      pluginDependencyStatusOptions: {
        platform: 'darwin',
        homeDir: '/Users/alice',
        exists: (path) => path === '/Users/alice/.local/bin/cua-driver',
        runCommand: async (_command, args) => {
          if (args[0] === '--version') return { exitCode: 0, stdout: 'cua-driver 0.1.7\n', stderr: '' };
          return { exitCode: 0, stdout: 'Accessibility: granted\nScreen Recording: granted\n', stderr: '' };
        },
      },
    });

    await expect(services.listPluginDependencyStatuses()).resolves.toEqual([
      expect.objectContaining({
        pluginName: 'cua-computer-use',
        dependencyId: 'cua-driver',
        pluginInstalled: true,
        state: 'ready',
        resolvedBinary: '/Users/alice/.local/bin/cua-driver',
      }),
    ]);

    await expect(services.installPluginDependency({
      requestSource: 'user',
      pluginName: 'cua-computer-use',
      dependencyId: 'cua-driver',
      confirmed: false,
    })).resolves.toMatchObject({
      success: false,
      error: expect.stringMatching(/confirm/i),
    });
  });

  it('updates CUA driver dependency via official_installer by re-running install script', async () => {
    const pluginRootDir = join(rootDir, '.xiaok', 'plugins');
    const pluginDir = join(pluginRootDir, 'cua-computer-use');
    mkdirSync(pluginDir, { recursive: true });
    writeFileSync(join(pluginDir, 'plugin.json'), JSON.stringify({ name: 'cua-computer-use' }));
    const dependency: ExternalPluginDependency = {
      id: 'cua-driver',
      kind: 'macos_app_cli',
      displayName: 'CUA Driver',
      binaryCandidates: ['~/.local/bin/cua-driver', 'cua-driver'],
      minVersion: '0.1.0',
      install: {
        kind: 'official_installer',
        sourceUrl: 'https://raw.githubusercontent.com/trycua/cua/main/libs/cua-driver/scripts/install.sh',
        requiresUserConfirmation: true,
      },
      update: {
        kind: 'official_installer',
        sourceUrl: 'https://raw.githubusercontent.com/trycua/cua/main/libs/cua-driver/scripts/install.sh',
        sourceAllowlist: ['https://raw.githubusercontent.com/trycua/cua/main/libs/cua-driver/scripts/install.sh'],
        requiresUserConfirmation: true,
      },
      health: {
        version: ['~/.local/bin/cua-driver', '--version'],
      },
    };
    const dataRoot = join(rootDir, 'data');
    const services = createDesktopServices({
      dataRoot,
      kswarmService: mockKSwarmService(),
      now: () => 300,
      pluginRootDir,
      pluginDependencies: [{ pluginName: 'cua-computer-use', dependency }],
      pluginDependencyStatusOptions: {
        platform: 'darwin',
        homeDir: '/Users/alice',
        exists: (path) => path === '/Users/alice/.local/bin/cua-driver',
        runCommand: async (_command, args) => {
          if (args[0] === '--version') return { exitCode: 0, stdout: 'cua-driver 0.2.0\n', stderr: '' };
          return { exitCode: 0, stdout: '', stderr: '' };
        },
      },
    });

    const statuses = await services.listPluginDependencyStatuses();
    expect(statuses[0].canUpdate).toBe(true);

    await expect(services.updatePluginDependency({
      requestSource: 'user',
      pluginName: 'cua-computer-use',
      dependencyId: 'cua-driver',
      confirmed: false,
    })).resolves.toMatchObject({
      success: false,
      error: 'confirmation_required',
    });
  });

  it('rejects unsafe plugin install names before invoking the xiaok installer', async () => {
    const binDir = join(rootDir, 'bin');
    mkdirSync(binDir, { recursive: true });
    const invokedPath = join(rootDir, 'xiaok-plugin-install-invoked');
    const fakeXiaokPath = join(binDir, 'xiaok');
    writeFileSync(fakeXiaokPath, `#!/bin/sh\necho "$@" > "${invokedPath}"\nexit 0\n`);
    chmodSync(fakeXiaokPath, 0o755);
    const previousPath = process.env.PATH;
    process.env.PATH = `${binDir}:${previousPath ?? ''}`;

    try {
      const services = createDesktopServices({
        dataRoot: join(rootDir, 'data'),
        kswarmService: mockKSwarmService(),
        now: () => 300,
      });

      await expect(services.installPlugin('bad name', 'user')).resolves.toEqual({
        success: false,
        error: 'invalid_plugin_name',
      });
      expect(existsSync(invokedPath)).toBe(false);
    } finally {
      if (previousPath === undefined) {
        delete process.env.PATH;
      } else {
        process.env.PATH = previousPath;
      }
    }
  });

  it('registers the Xiaok computer-use wrapper instead of raw CUA MCP tools', async () => {
    const pluginRootDir = join(rootDir, '.xiaok', 'plugins');
    const pluginDir = join(pluginRootDir, 'cua-computer-use');
    mkdirSync(pluginDir, { recursive: true });
    writeFileSync(join(pluginDir, 'plugin.json'), JSON.stringify({
      name: 'cua-computer-use',
      version: '0.1.0',
      mcpServers: [
        {
          name: 'cua-driver',
          type: 'stdio',
          command: process.execPath,
          args: [join(process.cwd(), '..', 'tests', 'support', 'cua-mcp-stdio-server.js')],
        },
      ],
    }));

    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
      pluginRootDir,
      pluginDependencies: [],
    });
    const registration = await services.registerMcpTools();
    const toolNames = services.getToolDefinitions().map(tool => tool.name);

    expect(toolNames).toContain('xiaok_computer_use');
    expect(toolNames).not.toContain('mcp__cua-driver__search');
    expect(services.listPluginMcpServers()).toEqual([
      expect.objectContaining({
        name: 'cua-driver',
        pluginName: 'cua-computer-use',
        toolCount: 1,
        connected: true,
      }),
    ]);

    registration.dispose();
  });

  it('defers Python MCP servers until the injected managed runtime is ready', async () => {
    const pluginRootDir = join(rootDir, '.xiaok', 'plugins');
    const pluginDir = join(pluginRootDir, 'python-test-plugin');
    const serverPath = join(process.cwd(), '..', 'tests', 'support', 'cua-mcp-stdio-server.js');
    mkdirSync(pluginDir, { recursive: true });
    writeFileSync(join(pluginDir, 'plugin.json'), JSON.stringify({
      name: 'python-test-plugin',
      version: '1.0.0',
      mcpServers: [{
        name: 'python-test-server',
        type: 'stdio',
        command: 'python3',
        args: [serverPath],
      }],
    }));
    const pythonCommand=execFileSync('python3',['-B','-c','import sys; print(sys.executable)'],{encoding:'utf8'}).trim();
    const launcherPath=join(rootDir,'managed-python-test-server.py');
    writeFileSync(launcherPath,'import os, sys\nos.execv(sys.argv[1], sys.argv[1:])\n');
    const manifestPath=join(pluginDir,'plugin.json');
    const manifest=JSON.parse(readFileSync(manifestPath,'utf8'));
    manifest.mcpServers[0].args=[launcherPath,process.execPath,serverPath];
    writeFileSync(manifestPath,JSON.stringify(manifest));
    const previousPythonCommand = process.env.XIAOK_PYTHON_CMD;
    process.env.XIAOK_PYTHON_CMD = pythonCommand;
    let managedPythonCommand: string | undefined;
    try {
      const services = createDesktopServices({
        dataRoot: join(rootDir, 'data'),
        kswarmService: mockKSwarmService(),
        now: () => 300,
        pluginRootDir,
        pluginDependencies: [],
        getManagedPythonCommand: () => managedPythonCommand,
      });

      const registration = await services.registerMcpTools();
      expect(services.listPluginMcpServers()).toEqual([
        expect.objectContaining({
          name: 'python-test-server',
          connected: false,
          lastError: 'managed_python_preparing',
        }),
      ]);

      managedPythonCommand = pythonCommand;
      await services.registerDeferredPythonMcpTools();
      expect(services.listPluginMcpServers()).toEqual([
        expect.objectContaining({
          name: 'python-test-server',
          connected: true,
        }),
      ]);

      registration.dispose();
    } finally {
      if (previousPythonCommand === undefined) delete process.env.XIAOK_PYTHON_CMD;
      else process.env.XIAOK_PYTHON_CMD = previousPythonCommand;
    }
  });

  it('marks deferred Python MCP servers unavailable when background preparation finishes without a runtime', async () => {
    const pluginRootDir = join(rootDir, '.xiaok', 'plugins');
    const pluginDir = join(pluginRootDir, 'python-unavailable-plugin');
    mkdirSync(pluginDir, { recursive: true });
    writeFileSync(join(pluginDir, 'plugin.json'), JSON.stringify({
      name: 'python-unavailable-plugin',
      version: '1.0.0',
      mcpServers: [{
        name: 'python-unavailable-server',
        type: 'stdio',
        command: 'python3',
        args: ['server.py'],
      }],
    }));
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      pluginRootDir,
      pluginDependencies: [],
      getManagedPythonCommand: () => undefined,
    });

    const registration = await services.registerMcpTools();
    services.markDeferredPythonMcpToolsUnavailable();

    expect(services.listPluginMcpServers()).toEqual([
      expect.objectContaining({
        name: 'python-unavailable-server',
        connected: false,
        lastError: 'managed_python_unavailable',
      }),
    ]);
    registration.dispose();
  });

  it('lets the official cua-driver mcp proxy own daemon relaunch, with no second Xiaok launch owner', () => {
    // Design v58 §6.1: the machine-readable manifest of cua-driver 0.19.3 declares
    // `mcp_invocation = cua-driver mcp`, and on macOS that subcommand is itself the
    // app-daemon proxy with auto-relaunch. A Xiaok-side `open -n` prelaunch was a
    // second launch owner with a cross-process race, so it is deleted rather than
    // locked.
    const sourceFile = readFileSync(join(__dirname, '../../electron/desktop-services.ts'), 'utf-8');

    expect(sourceFile).toContain("args: ['mcp']");
    expect(sourceFile).not.toContain('prelaunchCuaDriverDaemonForMcp(');
    expect(sourceFile).not.toContain('--no-daemon-relaunch');
    expect(sourceFile).not.toContain('CUA_DRIVER_MCP_NO_RELAUNCH');
    // The dependency gate must require the version that actually has that contract.
    expect(sourceFile).toContain("minVersion: '0.19.3'");
  });

  it('does not expose CUA doctor diagnostics that would request Screen Recording from Xiaok', async () => {
    const calls: Array<{ command: string; args: string[] }> = [];
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
      pluginRootDir: join(rootDir, '.xiaok', 'plugins'),
      pluginDependencyStatusOptions: {
        platform: 'darwin',
        homeDir: '/Users/alice',
        pathEnv: '',
        exists: (path) => path === '/Users/alice/.local/bin/cua-driver',
        runCommand: async (command, args) => {
          calls.push({ command, args });
          if (args[0] === '--version') return { exitCode: 0, stdout: 'cua-driver 0.19.3\n', stderr: '' };
          return { exitCode: 99, stdout: '', stderr: `unexpected health command: ${args.join(' ')}` };
        },
      },
    });

    await expect(services.listPluginDependencyStatuses()).resolves.toEqual([
      expect.objectContaining({
        pluginName: 'cua-computer-use',
        dependencyId: 'cua-driver',
        state: 'ready',
        canDiagnose: false,
      }),
    ]);
    expect(calls).toEqual([
      { command: '/Users/alice/.local/bin/cua-driver', args: ['--version'] },
    ]);
  });

  it('keeps the computer-use wrapper registered with a permission error when CUA driver dependency is not ready', async () => {
    const pluginRootDir = join(rootDir, '.xiaok', 'plugins');
    const pluginDir = join(pluginRootDir, 'cua-computer-use');
    const serverPath = join(process.cwd(), '..', 'tests', 'support', 'cua-mcp-stdio-server.js');
    mkdirSync(pluginDir, { recursive: true });
    writeFileSync(join(pluginDir, 'plugin.json'), JSON.stringify({
      name: 'cua-computer-use',
      version: '0.1.0',
      mcpServers: [
        {
          name: 'cua-driver',
          type: 'stdio',
          command: process.execPath,
          args: [serverPath],
        },
      ],
    }));

    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
      pluginRootDir,
      pluginDependencies: [{
        pluginName: 'cua-computer-use',
        dependency: {
          id: 'cua-driver',
          kind: 'macos_app_cli',
          displayName: 'CUA Driver',
          binaryCandidates: [process.execPath],
          health: {
            permissions: ['cua-driver', 'check_permissions'],
          },
          mcp: {
            serverName: 'cua-driver',
            command: process.execPath,
            args: [serverPath],
          },
        },
      }],
      pluginDependencyStatusOptions: {
        platform: 'darwin',
        exists: (path) => path === process.execPath,
        runCommand: async () => ({
          exitCode: 0,
          stdout: 'Accessibility: denied\nScreen Recording: granted\n',
          stderr: '',
        }),
      },
    });

    const registration = await services.registerMcpTools();
    const toolNames = services.getToolDefinitions().map(tool => tool.name);

    expect(toolNames).toContain('xiaok_computer_use');
    await expect(services.executeTool('xiaok_computer_use', { action: 'screenshot', app: 'xiaok' }))
      .resolves.toContain('COMPUTER_USE_NEEDS_ACCESSIBILITY');
    expect(services.listPluginMcpServers()).toEqual([
      expect.objectContaining({
        name: 'cua-driver',
        pluginName: 'cua-computer-use',
        toolCount: 0,
        connected: false,
      }),
    ]);

    registration.dispose();
  });

  it('does not let a component retry activate a CUA the user never enabled', async () => {
    const pluginRootDir = join(rootDir, '.xiaok', 'plugins');
    const pluginDir = join(pluginRootDir, 'cua-computer-use');
    const serverPath = join(process.cwd(), '..', 'tests', 'support', 'cua-mcp-stdio-server.js');
    let permissionsGranted = false;
    mkdirSync(pluginDir, { recursive: true });
    writeFileSync(join(pluginDir, 'plugin.json'), JSON.stringify({
      name: 'cua-computer-use',
      version: '0.1.0',
      mcpServers: [
        {
          name: 'cua-driver',
          type: 'stdio',
          command: process.execPath,
          args: [serverPath],
        },
      ],
    }));

    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
      pluginRootDir,
      pluginDependencies: [{
        pluginName: 'cua-computer-use',
        dependency: {
          id: 'cua-driver',
          kind: 'macos_app_cli',
          displayName: 'CUA Driver',
          binaryCandidates: [process.execPath],
          health: {
            permissions: ['cua-driver', 'check_permissions'],
          },
          mcp: {
            serverName: 'cua-driver',
            command: process.execPath,
            args: [serverPath],
          },
        },
      }],
      pluginDependencyStatusOptions: {
        platform: 'darwin',
        exists: (path) => path === process.execPath,
        runCommand: async () => ({
          exitCode: 0,
          stdout: permissionsGranted
            ? 'Accessibility: granted\nScreen Recording: granted\n'
            : 'Accessibility: denied\nScreen Recording: granted\n',
          stderr: '',
        }),
      },
    });

    const registration = await services.registerMcpTools();
    expect(services.getToolDefinitions().map(tool => tool.name)).toContain('xiaok_computer_use');
    await expect(services.executeTool('xiaok_computer_use', { action: 'screenshot', app: 'xiaok' }))
      .resolves.toContain('COMPUTER_USE_NEEDS_ACCESSIBILITY');
    expect(services.listPluginMcpServers()).toEqual([
      expect.objectContaining({
        name: 'cua-driver',
        pluginName: 'cua-computer-use',
        toolCount: 0,
        connected: false,
      }),
    ]);

    permissionsGranted = true;

    // Design v58 §7.2: a component-scoped retry must not activate a CUA the user
    // never enabled — that is exactly what the deleted blanket restart did wrong.
    await services.retryPluginComponent({ componentId: 'cua-driver', requestSource: 'user' });
    expect(services.listPluginMcpServers()).toEqual([
      expect.objectContaining({ name: 'cua-driver', connected: false, toolCount: 0 }),
    ]);

    // The explicit, user-sourced enable path is what brings it up.
    await services.enableComputerUse({ requestSource: 'user' });

    expect(services.getToolDefinitions().map(tool => tool.name)).toContain('xiaok_computer_use');
    expect(services.listPluginMcpServers()).toEqual([
      expect.objectContaining({
        name: 'cua-driver',
        pluginName: 'cua-computer-use',
        toolCount: 1,
        connected: true,
      }),
    ]);

    registration.dispose();
  });

  it('does not auto-start user-activated plugin MCP servers on desktop startup', async () => {
    const pluginRootDir = join(rootDir, '.xiaok', 'plugins');
    const pluginDir = join(pluginRootDir, 'cua-computer-use');
    const serverPath = join(process.cwd(), '..', 'tests', 'support', 'cua-mcp-stdio-server.js');
    mkdirSync(pluginDir, { recursive: true });
    writeFileSync(join(pluginDir, 'plugin.json'), JSON.stringify({
      name: 'cua-computer-use',
      version: '0.1.0',
      mcpServers: [
        {
          name: 'cua-driver',
          type: 'stdio',
          command: process.execPath,
          args: [serverPath],
        },
      ],
    }));

    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
      pluginRootDir,
      pluginDependencies: [{
        pluginName: 'cua-computer-use',
        dependency: {
          id: 'cua-driver',
          kind: 'macos_app_cli',
          displayName: 'CUA Driver',
          binaryCandidates: [process.execPath],
          minVersion: '0.1.0',
          health: {
            version: [process.execPath, '--version'],
          },
          mcp: {
            serverName: 'cua-driver',
            command: process.execPath,
            args: [serverPath],
            requiresUserActivation: true,
          },
        },
      }],
      pluginDependencyStatusOptions: {
        platform: 'darwin',
        exists: (path) => path === process.execPath,
        runCommand: async () => ({
          exitCode: 0,
          stdout: 'v1.2.3\n',
          stderr: '',
        }),
      },
    });

    const registration = await services.registerMcpTools();

    expect(services.getToolDefinitions().map(tool => tool.name)).toContain('xiaok_computer_use');
    await expect(services.executeTool('xiaok_computer_use', { action: 'screenshot', app: 'xiaok' }))
      .resolves.toContain('COMPUTER_USE_NEEDS_ENABLEMENT');
    expect(services.listPluginMcpServers()).toEqual([
      expect.objectContaining({
        name: 'cua-driver',
        pluginName: 'cua-computer-use',
        toolCount: 0,
        connected: false,
        enabled: false,
      }),
    ]);

    registration.dispose();
  });

  it('reconnects only the CUA MCP server when enabling Computer Use', async () => {
    const pluginRootDir = join(rootDir, '.xiaok', 'plugins');
    const cuaPluginDir = join(pluginRootDir, 'cua-computer-use');
    const reportPluginDir = join(pluginRootDir, 'kai-report-creator');
    const serverPath = join(process.cwd(), '..', 'tests', 'support', 'cua-mcp-stdio-server.js');
    const dataRoot = join(rootDir, 'data');
    mkdirSync(cuaPluginDir, { recursive: true });
    mkdirSync(reportPluginDir, { recursive: true });
    writeFileSync(join(cuaPluginDir, 'plugin.json'), JSON.stringify({
      name: 'cua-computer-use',
      version: '0.1.0',
      mcpServers: [{ name: 'cua-driver', type: 'stdio', command: process.execPath, args: [serverPath] }],
    }));
    writeFileSync(join(reportPluginDir, 'plugin.json'), JSON.stringify({
      name: 'kai-report-creator',
      version: '0.1.0',
      mcpServers: [{ name: 'report-renderer', type: 'stdio', command: '/missing/report-renderer', args: [] }],
    }));

    const services = createDesktopServices({
      dataRoot,
      kswarmService: mockKSwarmService(),
      now: () => 300,
      pluginRootDir,
      pluginDependencies: [{
        pluginName: 'cua-computer-use',
        dependency: {
          id: 'cua-driver',
          kind: 'macos_app_cli',
          displayName: 'CUA Driver',
          binaryCandidates: [process.execPath],
          health: { version: [process.execPath, '--version'] },
          mcp: { serverName: 'cua-driver', command: process.execPath, args: [serverPath], requiresUserActivation: true },
        },
      }],
      pluginDependencyStatusOptions: {
        platform: 'darwin',
        exists: (path) => path === process.execPath,
        runCommand: async () => ({ exitCode: 0, stdout: 'v1.2.3\n', stderr: '' }),
      },
      computerUseAppIdentity: {
        appPath: '/Applications/xiaok.app',
        appAsarSha256: 'asar-sha-123',
        isPackaged: true,
        nodeEnv: 'production',
      },
    });

    await services.registerMcpTools();
    expect(services.listPluginMcpServers().map(server => server.name).sort()).toEqual(['cua-driver', 'report-renderer']);
    expect(services.listPluginMcpServers().find(server => server.name === 'report-renderer')).toMatchObject({
      connected: false,
      enabled: true,
    });

    await services.enableComputerUse({ requestSource: 'user' });

    expect(services.listPluginMcpServers().find(server => server.name === 'cua-driver')).toMatchObject({
      connected: true,
      toolCount: 1,
    });
    expect(services.listPluginMcpServers().find(server => server.name === 'report-renderer')).toMatchObject({
      connected: false,
      enabled: true,
      lastError: expect.stringContaining('/missing/report-renderer'),
    });
    expect(JSON.parse(readFileSync(join(dataRoot, 'computer-use-state.json'), 'utf8'))).toMatchObject({
      enabledByUser: true,
      lastSuccessfulAppPath: '/Applications/xiaok.app',
      lastSuccessfulAppAsarSha256: 'asar-sha-123',
    });
  });

  it('auto-recovers Computer Use only for a previously enabled packaged Applications app', async () => {
    const pluginRootDir = join(rootDir, '.xiaok', 'plugins');
    const cuaPluginDir = join(pluginRootDir, 'cua-computer-use');
    const serverPath = join(process.cwd(), '..', 'tests', 'support', 'cua-mcp-stdio-server.js');
    const dataRoot = join(rootDir, 'data');
    mkdirSync(cuaPluginDir, { recursive: true });
    mkdirSync(dataRoot, { recursive: true });
    writeFileSync(join(cuaPluginDir, 'plugin.json'), JSON.stringify({
      name: 'cua-computer-use',
      version: '0.1.0',
      mcpServers: [{ name: 'cua-driver', type: 'stdio', command: process.execPath, args: [serverPath] }],
    }));
    writeFileSync(join(dataRoot, 'computer-use-state.json'), JSON.stringify({
      schemaVersion: 1,
      enabledByUser: true,
      autoConnectAfterSuccessfulEnablement: true,
      lastSuccessfulAt: 100,
      lastSuccessfulAppBundleId: 'com.xiaok.desktop',
      lastSuccessfulAppPath: '/Applications/xiaok.app',
      lastSuccessfulTeamId: 'TEAM123',
    }));

    const services = createDesktopServices({
      dataRoot,
      kswarmService: mockKSwarmService(),
      now: () => 300,
      pluginRootDir,
      pluginDependencies: [{
        pluginName: 'cua-computer-use',
        dependency: {
          id: 'cua-driver',
          kind: 'macos_app_cli',
          displayName: 'CUA Driver',
          binaryCandidates: [process.execPath],
          health: { version: [process.execPath, '--version'] },
          mcp: { serverName: 'cua-driver', command: process.execPath, args: [serverPath], requiresUserActivation: true },
        },
      }],
      pluginDependencyStatusOptions: {
        platform: 'darwin',
        exists: (path) => path === process.execPath,
        runCommand: async () => ({ exitCode: 0, stdout: 'v1.2.3\n', stderr: '' }),
      },
      computerUseAppIdentity: {
        appPath: '/Applications/xiaok.app',
        bundleId: 'com.xiaok.desktop',
        teamId: 'TEAM123',
        isPackaged: true,
        nodeEnv: 'production',
      },
    });

    await services.registerMcpTools();

    expect(services.listPluginMcpServers().find(server => server.name === 'cua-driver')).toMatchObject({
      connected: true,
      toolCount: 1,
    });
    await expect(services.executeTool('xiaok_computer_use', { action: 'list_windows', on_screen_only: true }))
      .resolves.toContain('"ok":true');
  });

  it('auto-recovers Computer Use for the same explicitly enabled unsigned Applications build', async () => {
    const pluginRootDir = join(rootDir, '.xiaok', 'plugins');
    const cuaPluginDir = join(pluginRootDir, 'cua-computer-use');
    const serverPath = join(process.cwd(), '..', 'tests', 'support', 'cua-mcp-stdio-server.js');
    const dataRoot = join(rootDir, 'data');
    mkdirSync(cuaPluginDir, { recursive: true });
    mkdirSync(dataRoot, { recursive: true });
    writeFileSync(join(cuaPluginDir, 'plugin.json'), JSON.stringify({
      name: 'cua-computer-use',
      version: '0.1.0',
      mcpServers: [{ name: 'cua-driver', type: 'stdio', command: process.execPath, args: [serverPath] }],
    }));
    writeFileSync(join(dataRoot, 'computer-use-state.json'), JSON.stringify({
      schemaVersion: 1,
      enabledByUser: true,
      autoConnectAfterSuccessfulEnablement: true,
      lastSuccessfulAt: 100,
      lastSuccessfulAppPath: '/Applications/xiaok.app',
      lastSuccessfulAppAsarSha256: 'asar-sha-123',
    }));

    const services = createDesktopServices({
      dataRoot,
      kswarmService: mockKSwarmService(),
      now: () => 300,
      pluginRootDir,
      pluginDependencies: [{
        pluginName: 'cua-computer-use',
        dependency: {
          id: 'cua-driver',
          kind: 'macos_app_cli',
          displayName: 'CUA Driver',
          binaryCandidates: [process.execPath],
          health: { version: [process.execPath, '--version'] },
          mcp: { serverName: 'cua-driver', command: process.execPath, args: [serverPath], requiresUserActivation: true },
        },
      }],
      pluginDependencyStatusOptions: {
        platform: 'darwin',
        exists: (path) => path === process.execPath,
        runCommand: async () => ({ exitCode: 0, stdout: 'v1.2.3\n', stderr: '' }),
      },
      computerUseAppIdentity: {
        appPath: '/Applications/xiaok.app',
        appAsarSha256: 'asar-sha-123',
        isPackaged: true,
        nodeEnv: 'production',
      },
    });

    await services.registerMcpTools();

    expect(services.getComputerUseCapabilityStatus()).toMatchObject({
      state: 'ready',
      mcpConnected: true,
      wrapperReady: true,
    });
    await expect(services.executeTool('xiaok_computer_use', { action: 'list_windows', on_screen_only: true }))
      .resolves.toContain('"ok":true');
  });

  it('marks Computer Use failed when a previously ready CUA daemon becomes unreachable', async () => {
    const pluginRootDir = join(rootDir, '.xiaok', 'plugins');
    const cuaPluginDir = join(pluginRootDir, 'cua-computer-use');
    const serverPath = join(process.cwd(), '..', 'tests', 'support', 'cua-mcp-stdio-server.js');
    const dataRoot = join(rootDir, 'data');
    mkdirSync(cuaPluginDir, { recursive: true });
    mkdirSync(dataRoot, { recursive: true });
    writeFileSync(join(cuaPluginDir, 'plugin.json'), JSON.stringify({
      name: 'cua-computer-use',
      version: '0.1.0',
      mcpServers: [{
        name: 'cua-driver',
        type: 'stdio',
        command: process.execPath,
        args: [serverPath],
        env: { CUA_MCP_FAIL_AFTER_FIRST_TOOL_CALL: '1' },
      }],
    }));
    writeFileSync(join(dataRoot, 'computer-use-state.json'), JSON.stringify({
      schemaVersion: 1,
      enabledByUser: true,
      autoConnectAfterSuccessfulEnablement: true,
      lastSuccessfulAt: 100,
      lastSuccessfulAppBundleId: 'com.xiaok.desktop',
      lastSuccessfulAppPath: '/Applications/xiaok.app',
      lastSuccessfulTeamId: 'TEAM123',
    }));

    const services = createDesktopServices({
      dataRoot,
      kswarmService: mockKSwarmService(),
      now: () => 300,
      pluginRootDir,
      pluginDependencies: [{
        pluginName: 'cua-computer-use',
        dependency: {
          id: 'cua-driver',
          kind: 'macos_app_cli',
          displayName: 'CUA Driver',
          binaryCandidates: [process.execPath],
          health: { version: [process.execPath, '--version'] },
          mcp: { serverName: 'cua-driver', command: process.execPath, args: [serverPath], requiresUserActivation: true },
        },
      }],
      pluginDependencyStatusOptions: {
        platform: 'darwin',
        exists: (path) => path === process.execPath,
        runCommand: async () => ({ exitCode: 0, stdout: 'v1.2.3\n', stderr: '' }),
      },
      computerUseAppIdentity: {
        appPath: '/Applications/xiaok.app',
        bundleId: 'com.xiaok.desktop',
        teamId: 'TEAM123',
        isPackaged: true,
        nodeEnv: 'production',
      },
    });

    await services.registerMcpTools();
    expect(services.getComputerUseCapabilityStatus()).toMatchObject({
      state: 'ready',
      mcpConnected: true,
    });

    const result = await services.executeTool('xiaok_computer_use', { action: 'list_windows', on_screen_only: true });

    expect(result).toContain('COMPUTER_USE_MCP_CONNECT_TIMEOUT');
    expect(result).not.toContain('open -n -g -a CuaDriver');
    expect(services.getComputerUseCapabilityStatus()).toMatchObject({
      state: 'failed',
      mcpConnected: false,
      lastError: 'CUA Driver 后台服务不可达，请在小K设置里重新连接 Computer Use。',
    });
    expect(services.listPluginMcpServers().find(server => server.name === 'cua-driver')).toMatchObject({
      connected: false,
      toolCount: 0,
      lastError: 'CUA Driver 后台服务不可达，请在小K设置里重新连接 Computer Use。',
    });
  }, 15_000);

  it('revives an ended implicit CUA session inside the manager and keeps Desktop ready', async () => {
    const callLogPath = join(rootDir, 'cua-session-revive.jsonl');
    const failure = JSON.parse(readFileSync(
      join(process.cwd(), '..', 'tests', 'fixtures', 'cua-runtime-failure-messages.json'),
      'utf8',
    )) as { sessionEndedResult: string };
    const { services, dataRoot } = createCuaFixtureServices(rootDir, {
      CUA_MCP_END_SESSION_AFTER_FIRST_TOOL_CALL: '1',
      CUA_MCP_SESSION_ENDED_MESSAGE: failure.sessionEndedResult,
      CUA_MCP_CALL_LOG_PATH: callLogPath,
    });

    await services.enableComputerUse({ requestSource: 'user' });
    const result = await services.executeTool('xiaok_computer_use', {
      action: 'list_windows',
      on_screen_only: true,
    });

    expect(result).toContain('"ok":true');
    expect(services.getComputerUseCapabilityStatus()).toMatchObject({
      state: 'ready',
      mcpConnected: true,
      wrapperReady: true,
    });
    expect(readJsonLineLog(callLogPath)
      .filter((event) => event.event === 'tool_call')
      .map((event) => event.name)).toEqual([
        'list_windows',
        'list_windows',
        'start_session',
        'list_windows',
      ]);
    expect(JSON.parse(readFileSync(join(dataRoot, 'computer-use-state.json'), 'utf8'))).not.toHaveProperty('lastFailureCode');
    await services.disableComputerUse({ requestSource: 'user' });
  });

  it('replaces an exited CUA proxy once and safely replays an observation', async () => {
    const callLogPath = join(rootDir, 'cua-transport-replace.jsonl');
    const exitOnceMarker = join(rootDir, 'cua-exit-once.marker');
    const { services } = createCuaFixtureServices(rootDir, {
      CUA_MCP_EXIT_ONCE_MARKER: exitOnceMarker,
      CUA_MCP_CALL_LOG_PATH: callLogPath,
    });

    await services.enableComputerUse({ requestSource: 'user' });
    const result = await services.executeTool('xiaok_computer_use', {
      action: 'list_windows',
      on_screen_only: true,
    });

    expect(result).toContain('"ok":true');
    expect(services.getComputerUseCapabilityStatus()).toMatchObject({ state: 'ready', mcpConnected: true });
    const events = readJsonLineLog(callLogPath);
    expect(new Set(events.filter((event) => event.event === 'initialize').map((event) => event.pid)).size).toBe(2);
    expect(events.filter((event) => event.event === 'tool_call').map((event) => event.name)).toEqual([
      'list_windows',
      'list_windows',
      'list_windows',
      'list_windows',
    ]);
    await services.disableComputerUse({ requestSource: 'user' });
  }, 15_000);

  it('does not let a late CUA readiness commit resurrect Computer Use after disable', async () => {
    const callLogPath = join(rootDir, 'cua-disable-race.jsonl');
    const { services, dataRoot } = createCuaFixtureServices(rootDir, {
      CUA_MCP_CALL_LOG_PATH: callLogPath,
      CUA_MCP_DELAY_TOOL_CALL_MS: '150',
    });

    const enabling = services.enableComputerUse({ requestSource: 'user' });
    await vi.waitFor(() => {
      expect(readJsonLineLog(callLogPath).some((event) => event.event === 'tool_call')).toBe(true);
    }, { timeout: 5_000 });
    const disabled = await services.disableComputerUse({ requestSource: 'user' });
    const lateEnableResult = await enabling;

    expect(disabled).toMatchObject({ state: 'disabled_by_user', mcpConnected: false });
    expect(lateEnableResult).toMatchObject({ state: 'disabled_by_user', mcpConnected: false });
    expect(services.getComputerUseCapabilityStatus()).toMatchObject({ state: 'disabled_by_user', mcpConnected: false });
    expect(services.listPluginMcpServers().filter((server) => server.name === 'cua-driver')).toHaveLength(0);
    expect(JSON.parse(readFileSync(join(dataRoot, 'computer-use-state.json'), 'utf8'))).toMatchObject({
      enabledByUser: false,
      lastFailureCode: 'COMPUTER_USE_DISABLED_BY_USER',
    });
  });

  it('singleflights concurrent user reconnects into one CUA candidate and one committed server', async () => {
    const callLogPath = join(rootDir, 'cua-reconnect-singleflight.jsonl');
    const { services } = createCuaFixtureServices(rootDir, {
      CUA_MCP_CALL_LOG_PATH: callLogPath,
      CUA_MCP_DELAY_TOOL_CALL_MS: '80',
    });

    const [first, second] = await Promise.all([
      services.enableComputerUse({ requestSource: 'user' }),
      services.enableComputerUse({ requestSource: 'user' }),
    ]);

    expect(first).toMatchObject({ state: 'ready', mcpConnected: true });
    expect(second).toMatchObject({ state: 'ready', mcpConnected: true });
    expect(readJsonLineLog(callLogPath).filter((event) => event.event === 'initialize')).toHaveLength(1);
    expect(services.listPluginMcpServers().filter((server) => server.name === 'cua-driver')).toHaveLength(1);
    await services.disableComputerUse({ requestSource: 'user' });
  });

  it('does not auto-recover Computer Use in development even when a prior success exists', async () => {
    const pluginRootDir = join(rootDir, '.xiaok', 'plugins');
    const cuaPluginDir = join(pluginRootDir, 'cua-computer-use');
    const serverPath = join(process.cwd(), '..', 'tests', 'support', 'cua-mcp-stdio-server.js');
    const dataRoot = join(rootDir, 'data');
    mkdirSync(cuaPluginDir, { recursive: true });
    mkdirSync(dataRoot, { recursive: true });
    writeFileSync(join(cuaPluginDir, 'plugin.json'), JSON.stringify({
      name: 'cua-computer-use',
      version: '0.1.0',
      mcpServers: [{ name: 'cua-driver', type: 'stdio', command: process.execPath, args: [serverPath] }],
    }));
    writeFileSync(join(dataRoot, 'computer-use-state.json'), JSON.stringify({
      schemaVersion: 1,
      enabledByUser: true,
      autoConnectAfterSuccessfulEnablement: true,
      lastSuccessfulAt: 100,
      lastSuccessfulTeamId: 'TEAM123',
    }));

    const services = createDesktopServices({
      dataRoot,
      kswarmService: mockKSwarmService(),
      now: () => 300,
      pluginRootDir,
      pluginDependencies: [{
        pluginName: 'cua-computer-use',
        dependency: {
          id: 'cua-driver',
          kind: 'macos_app_cli',
          displayName: 'CUA Driver',
          binaryCandidates: [process.execPath],
          health: { version: [process.execPath, '--version'] },
          mcp: { serverName: 'cua-driver', command: process.execPath, args: [serverPath], requiresUserActivation: true },
        },
      }],
      pluginDependencyStatusOptions: {
        platform: 'darwin',
        exists: (path) => path === process.execPath,
        runCommand: async () => ({ exitCode: 0, stdout: 'v1.2.3\n', stderr: '' }),
      },
      computerUseAppIdentity: {
        appPath: '/Applications/xiaok.app',
        teamId: 'TEAM123',
        isPackaged: true,
        devServerUrl: 'http://127.0.0.1:5173',
        nodeEnv: 'development',
      },
    });

    await services.registerMcpTools();

    expect(services.listPluginMcpServers().find(server => server.name === 'cua-driver')).toMatchObject({
      connected: false,
      enabled: false,
    });
    await expect(services.executeTool('xiaok_computer_use', { action: 'screenshot', app: 'xiaok' }))
      .resolves.toContain('COMPUTER_USE_NEEDS_ENABLEMENT');
  });

  it('reports model_config_missing when kswarm readiness cannot find the configured model', async () => {
    mkdirSync(process.env.XIAOK_CONFIG_DIR!, { recursive: true });
    writeFileSync(join(process.env.XIAOK_CONFIG_DIR!, 'config.json'), JSON.stringify({
      schemaVersion: 2,
      defaultProvider: 'anthropic',
      defaultModelId: 'missing-model',
      providers: {
        anthropic: {
          type: 'first_party',
          protocol: 'anthropic',
          baseUrl: 'https://api.anthropic.com',
        },
      },
      models: {},
      defaultMode: 'interactive',
      skillDebug: false,
      intentBoundary: {
        llmClassifier: 'off',
        ambiguousFallback: 'legacy_validator',
        confidenceThreshold: 0.75,
        falseNegativeClarifyThreshold: 0.85,
        timeoutMs: 1500,
        maxInputTokens: 200,
        maxOutputTokens: 100,
      },
      channels: {},
    }));
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
      runner: async () => {},
    });

    const result = await services.runKSwarmReadinessProbe({ targetParticipantId: 'xiaok-po' });

    expect(result).toMatchObject({
      ok: false,
      reason: 'model_config_missing',
      runtimeSource: 'desktop-agent-runtime',
      participantId: 'xiaok-po',
    });
  });

  it('runs project workers concurrently with separate same-name artifact files', async () => {
    const original=await openOriginalProjectService('proj-parallel');
    const base = join(rootDir, 'parallel-artifacts');
    mkdirSync(base, { recursive: true });
    const legacy = join(base, 'search-evidence.json');
    writeFileSync(legacy, '{"legacy":true}');
    let started = 0;
    let release!: () => void;
    const bothStarted = new Promise<void>(resolve => { release = resolve; });
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'), kswarmService: original.kswarmService,
      runner: async ({ sessionId, prompt, emitRuntimeEvent }) => {
        const directory = prompt.match(/^产物目录：(.*)$/m)![1];
        const title = prompt.match(/^任务：(.*)$/m)![1];
        mkdirSync(directory, { recursive: true });
        writeFileSync(join(directory, 'search-evidence.json'), JSON.stringify({ task: title }));
        if (++started === 2) release();
        await bothStarted;
        emitRuntimeEvent({ type: 'receipt_emitted', sessionId, turnId: 'turn_1', intentId: 'intent_1', stepId: 'step_1', note: '已完成当前资料收集任务，来源证据已写入文件，可核验交接。' });
      },
    });
    original.bind(services);
    const output = await Promise.all(['A', 'B'].map(id => services.runKSwarmHandoffTask({ handoff: {
      kind: 'kswarm_task_handoff_v1', runId: 'run-' + id,
      project: { id: 'proj-parallel', name: 'Project', goal: 'Collect sources', requirements: '', artifactsDir: base },
      task: { id: '../task-' + id, title: id, brief: '', acceptanceCriteria: '' },
    } })));
    const paths = output.map(result => result.artifacts.find(artifact => artifact.label === 'search-evidence.json')!.path);
    expect(paths[0]).not.toBe(paths[1]);
    expect(paths.every(path => path.startsWith(base) && /[\\/]run-[0-9a-f]{32}[\\/]/.test(path))).toBe(true);
    expect(paths.map(path => JSON.parse(readFileSync(path, 'utf8')).task)).toEqual(['A', 'B']);
    expect(readFileSync(legacy, 'utf8')).toBe('{"legacy":true}');
  });

  it('discovers kswarm artifacts written directly to the handoff output directory', async () => {
    const original=await openOriginalProjectService('proj-1');
    const artifactsDir = join(rootDir, 'artifacts');
    let artifactPath = join(artifactsDir, 'research-notes.md');
    let receivedPrompt = '';
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: original.kswarmService,
      now: () => 300,
      runner: async ({ sessionId, prompt, emitRuntimeEvent }) => {
        receivedPrompt = prompt;
        const outputDirectory = prompt.match(/^产物目录：(.*)$/m)![1];
        artifactPath = join(outputDirectory, 'research-notes.md');
        mkdirSync(outputDirectory, { recursive: true });
        writeFileSync(artifactPath, '# Research notes\n\n- 来源：https://example.com 2026-05-20');
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: '已写入 artifacts/research-notes.md。',
        });
      },
    });
    original.bind(services);

    const result = await services.runKSwarmHandoffTask({
      handoff: {
        kind: 'kswarm_task_handoff_v1',
        runId: 'run-1',
        project: { id: 'proj-1', name: 'Project', goal: 'Write report', requirements: '', artifactsDir },
        task: {
          id: 'proj-1__item-1',
          title: '收集资料',
          brief: '收集最新来源并整理为结构化笔记。',
          acceptanceCriteria: '交付一份结构化笔记（Markdown），每条动态包含日期、来源链接、摘要。',
          requiredOutputs: [],
          evidenceContract: { version: 1, kind: 'external_source_v1', required: true },
        },
      },
      targetParticipantId: 'xiaok-worker',
    });

    expect(receivedPrompt).toContain('验收标准：交付一份结构化笔记');
    expect(receivedPrompt).toContain('外部来源证据要求');
    expect(result).toMatchObject({
      summary: '已写入 artifacts/research-notes.md。',
      artifacts: [{ path: artifactPath, kind: 'markdown', label: 'research-notes.md' }],
    });
  });

  it('rejects required kswarm handoff artifacts when neither events nor directory files provide evidence', async () => {
    const original=await openOriginalProjectService('proj-1');
    const artifactsDir = join(rootDir, 'artifacts');
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: original.kswarmService,
      now: () => 300,
      runner: async ({ sessionId, emitRuntimeEvent }) => {
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: '报告已完成。',
        });
      },
    });
    original.bind(services);

    await expect(services.runKSwarmHandoffTask({
      handoff: {
        kind: 'kswarm_task_handoff_v1',
        runId: 'run-1',
        project: { id: 'proj-1', name: 'Project', goal: 'Write report', requirements: '', artifactsDir },
        task: {
          id: 'proj-1__item-1',
          title: '撰写报告',
          brief: '输出一份最终报告。',
          acceptanceCriteria: '必须交付 Markdown 文件。',
          requiredOutputs: ['markdown'],
        },
      },
      targetParticipantId: 'xiaok-worker',
    })).rejects.toThrow('artifact_evidence_missing');
  });

  it('handles kswarm assign_po by producing a plan and creating board tasks', async () => {
    const original=await openOriginalProjectService('proj-1');
    const requests: Array<{ path: string; body: Record<string, unknown> }> = [];
    let receivedPrompt = '';
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: {
        ...original.kswarmService,
        request: async (path: string, init?: RequestInit) => {
          if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
          requests.push({ path, body: JSON.parse(String(init?.body ?? '{}')) });
          return new Response(JSON.stringify({ ok: true, taskIds: ['proj-1__item-1'] }), { status: 200 });
        },
      },
      now: () => 300,
      runner: async ({ sessionId, prompt, emitRuntimeEvent }) => {
        receivedPrompt = prompt;
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: JSON.stringify({
            analysis: '项目目标明确，先输出一份报告。',
            successCriteria: ['完成报告'],
            phases: [{
              id: 'phase-1',
              name: '交付',
              items: [{
                id: 'item-1',
                title: '撰写报告',
                brief: '写一份 markdown 报告。',
                rationale: '核心交付物',
                assignedAgent: 'xiaok-worker',
                dependencies: [],
                acceptanceCriteria: '报告结构完整。',
              }],
            }],
          }),
        });
      },
    });
    original.bind(services);

    const result = await services.runKSwarmAssignPo({
      targetParticipantId: 'xiaok-po',
      payload: {
        projectId: 'proj-1',
        projectName: 'Project',
        goal: 'Write report',
        requirements: 'Chinese output',
        members: ['xiaok-worker'],
      },
    });

    expect(result).toEqual({ ok: true });
    expect(receivedPrompt).toContain('用户没有明确指定数量时，不要为本月/近期/最新类信息收集任务编造固定条数门槛');
    expect(requests.map(item => item.path)).toEqual([
      '/projects/proj-1/plan',
      '/projects/proj-1/tasks',
    ]);
    expect(requests[0].body).toMatchObject({
      fromAgent: 'xiaok-po',
      plan: expect.objectContaining({ analysis: '项目目标明确，先输出一份报告。' }),
    });
    expect(requests[1].body).toMatchObject({
      fromAgent: 'xiaok-po',
      tasks: [expect.objectContaining({
        id: 'item-1',
        title: '撰写报告',
        assignedAgent: 'xiaok-worker',
      })],
    });
  });

  it('inspecting active project work does not falsely recover it as stale', async () => {
    const original=await openOriginalProjectService('proj-1');
    const requests: Array<{ path: string; body: Record<string, unknown> }> = [];
    let receivedPrompt = '';
    let enter!: () => void, finish!: () => void;
    const entered = new Promise<void>(resolve => { enter = resolve; });
    const finished = new Promise<void>(resolve => { finish = resolve; });
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: {
        ...original.kswarmService,
        request: async (path: string, init?: RequestInit) => {
          if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
          requests.push({ path, body: JSON.parse(String(init?.body ?? '{}')) });
          return new Response(JSON.stringify({ ok: true, taskIds: ['proj-1__item-1'] }), { status: 200 });
        },
      },
      now: () => 300,
      runner: async ({ sessionId, prompt, emitRuntimeEvent }) => {
        receivedPrompt = prompt; enter(); await finished;
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: JSON.stringify({
            analysis: '项目目标明确，先输出一份报告。',
            successCriteria: ['完成报告'],
            phases: [{
              id: 'phase-1',
              name: '交付',
              items: [{
                id: 'item-1',
                title: '撰写报告',
                brief: '写一份 markdown 报告。',
                rationale: '核心交付物',
                assignedAgent: 'xiaok-worker',
                dependencies: [],
                acceptanceCriteria: '报告结构完整。',
              }],
            }],
          }),
        });
      },
    });
    original.bind(services);

    const run = services.runKSwarmAssignPo({
      targetParticipantId: 'xiaok-po',
      payload: {
        projectId: 'proj-1',
        projectName: 'Project',
        goal: 'Write report',
        requirements: 'Chinese output',
        members: ['xiaok-worker'],
      },
    });

    await entered;
    const active = await services.getActiveTask();
    const taskFile = readdirSync(join(rootDir, 'data/tasks/snapshots')).find(name => name.endsWith('.json'))!;
    const seen = await services.recoverTask(taskFile.slice(0, -5));
    finish();
    const result = await run;
    expect(active).toBeNull();
    expect(seen?.snapshot.status).toBe('running');
    expect(result).toEqual({ ok: true });
    expect(receivedPrompt).toContain('用户没有明确指定数量时，不要为本月/近期/最新类信息收集任务编造固定条数门槛');
    expect(requests.map(item => item.path)).toEqual([
      '/projects/proj-1/plan',
      '/projects/proj-1/tasks',
    ]);
    expect(requests[0].body).toMatchObject({
      fromAgent: 'xiaok-po',
      plan: expect.objectContaining({ analysis: '项目目标明确，先输出一份报告。' }),
    });
    expect(requests[1].body).toMatchObject({
      fromAgent: 'xiaok-po',
      tasks: [expect.objectContaining({
        id: 'item-1',
        title: '撰写报告',
        assignedAgent: 'xiaok-worker',
      })],
    });
  });

  it('runs project planning even while a foreground conversation is waiting', async () => {
    const original=await openOriginalProjectService('proj-1');
    const requests: Array<{ path: string; body: Record<string, unknown> }> = [];
    let receivedPrompt = '';
    const coordinator = new DesktopExecutionCoordinator({ backgroundCapacity: 1 });
    const foreground = await coordinator.acquireLease({ policy: 'ordinary', lane: 'foreground' });
    const services = createDesktopServices({
      executionCoordinator: coordinator,
      dataRoot: join(rootDir, 'data'),
      kswarmService: {
        ...original.kswarmService,
        request: async (path: string, init?: RequestInit) => {
          if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
          requests.push({ path, body: JSON.parse(String(init?.body ?? '{}')) });
          return new Response(JSON.stringify({ ok: true, taskIds: ['proj-1__item-1'] }), { status: 200 });
        },
      },
      now: () => 300,
      runner: async ({ sessionId, prompt, emitRuntimeEvent }) => {
        receivedPrompt = prompt;
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: JSON.stringify({
            analysis: '项目目标明确，先输出一份报告。',
            successCriteria: ['完成报告'],
            phases: [{
              id: 'phase-1',
              name: '交付',
              items: [{
                id: 'item-1',
                title: '撰写报告',
                brief: '写一份 markdown 报告。',
                rationale: '核心交付物',
                assignedAgent: 'xiaok-worker',
                dependencies: [],
                acceptanceCriteria: '报告结构完整。',
              }],
            }],
          }),
        });
      },
    });
    original.bind(services);

    const run = services.runKSwarmAssignPo({
      targetParticipantId: 'xiaok-po',
      payload: {
        projectId: 'proj-1',
        projectName: 'Project',
        goal: 'Write report',
        requirements: 'Chinese output',
        members: ['xiaok-worker'],
      },
    });

    const first = await Promise.race([run, new Promise<'blocked'>(resolve => setTimeout(() => resolve('blocked'), 2000))]);
    foreground.release();
    const result = await run;
    expect(first).not.toBe('blocked');
    expect(result).toEqual({ ok: true });
    expect(receivedPrompt).toContain('用户没有明确指定数量时，不要为本月/近期/最新类信息收集任务编造固定条数门槛');
    expect(requests.map(item => item.path)).toEqual([
      '/projects/proj-1/plan',
      '/projects/proj-1/tasks',
    ]);
    expect(requests[0].body).toMatchObject({
      fromAgent: 'xiaok-po',
      plan: expect.objectContaining({ analysis: '项目目标明确，先输出一份报告。' }),
    });
    expect(requests[1].body).toMatchObject({
      fromAgent: 'xiaok-po',
      tasks: [expect.objectContaining({
        id: 'item-1',
        title: '撰写报告',
        assignedAgent: 'xiaok-worker',
      })],
    });
  });

  it.each(['plan_only', 'auto_activate_after_plan', 'activate_and_dispatch_after_plan'] as const)('honors persisted %s after broker planning completes', async (startPolicy) => {
    const original=await openOriginalProjectService('proj-1');
    const requests: Array<{ path: string; body: Record<string, unknown> }> = [];
    let receivedPrompt = '';
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: {
        ...original.kswarmService,
        request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
          if (path === '/projects/proj-1' && !init?.body) return Response.json({ project: { id: 'proj-1', poAgent: 'xiaok-po', requestedStartPolicy: startPolicy } });
          requests.push({ path, body: JSON.parse(String(init?.body ?? '{}')) });
          return new Response(JSON.stringify({ ok: true, taskIds: ['proj-1__item-1'] }), { status: 200 });
        },
      },
      now: () => 300,
      runner: async ({ sessionId, prompt, emitRuntimeEvent }) => {
        receivedPrompt = prompt;
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: JSON.stringify({
            analysis: '项目目标明确，先输出一份报告。',
            successCriteria: ['完成报告'],
            phases: [{
              id: 'phase-1',
              name: '交付',
              items: [{
                id: 'item-1',
                title: '撰写报告',
                brief: '写一份 markdown 报告。',
                rationale: '核心交付物',
                assignedAgent: 'xiaok-worker',
                dependencies: [],
                acceptanceCriteria: '报告结构完整。',
              }],
            }],
          }),
        });
      },
    });
    original.bind(services);

    const result = await services.runKSwarmAssignPo({
      startAfterPlanning: true,
      targetParticipantId: 'xiaok-po',
      payload: {
        projectId: 'proj-1',
        projectName: 'Project',
        goal: 'Write report',
        requirements: 'Chinese output',
        members: ['xiaok-worker'],
      },
    });

    expect(result).toEqual({ ok: true });
    if (startPolicy !== 'plan_only') expect(requests[2].body).toMatchObject({ startPolicy, fromAgent: 'xiaok-po' });
    expect(receivedPrompt).toContain('用户没有明确指定数量时，不要为本月/近期/最新类信息收集任务编造固定条数门槛');
    expect(requests.map(item => item.path)).toEqual([
      '/projects/proj-1/plan',
      '/projects/proj-1/tasks',
      ...(startPolicy === 'plan_only' ? [] : ['/projects/proj-1/activate-and-start']),
    ]);
    expect(requests[0].body).toMatchObject({
      fromAgent: 'xiaok-po',
      plan: expect.objectContaining({ analysis: '项目目标明确，先输出一份报告。' }),
    });
    expect(requests[1].body).toMatchObject({
      fromAgent: 'xiaok-po',
      tasks: [expect.objectContaining({
        id: 'item-1',
        title: '撰写报告',
        assignedAgent: 'xiaok-worker',
      })],
    });
  });

  it('softens generated hard item counts for current-period research when user did not request a count', async () => {
    const original=await openOriginalProjectService('proj-soft-count');
    const requests: Array<{ path: string; body: Record<string, unknown> }> = [];
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: {
        ...original.kswarmService,
        request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
          requests.push({ path, body: JSON.parse(String(init?.body ?? '{}')) });
          return new Response(JSON.stringify({ ok: true }), { status: 200 });
        },
      },
      now: () => 300,
      runner: async ({ sessionId, emitRuntimeEvent }) => {
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: JSON.stringify({
            analysis: '收集本月产品动态并输出报告。',
            successCriteria: ['完成报告'],
            phases: [{
              id: 'phase-1',
              name: '信息收集',
              items: [{
                id: 'item-1',
                title: '收集本月产品动态',
                brief: '收集截至当前日期的公开产品动态。',
                assignedAgent: 'xiaok-worker',
                dependencies: [],
                acceptanceCriteria: '交付结构化笔记，包含至少10条本月产品动态，每条包含日期、来源链接、摘要。',
                requiredOutputs: ['markdown'],
              }],
            }],
          }),
        });
      },
    });
    original.bind(services);

    const result = await services.runKSwarmAssignPo({
      targetParticipantId: 'xiaok-po',
      payload: {
        projectId: 'proj-soft-count',
        projectName: '本月产品分析',
        goal: '分析本月产品特性并输出报告',
        requirements: '给高层看',
        members: ['xiaok-worker'],
      },
    });

    expect(result).toEqual({ ok: true });
    const taskRequest = requests.find(item => item.path === '/projects/proj-soft-count/tasks');
    const task = (taskRequest?.body.tasks as Array<{ acceptanceCriteria: string }>)[0];
    expect(task.acceptanceCriteria).toContain('尽可能完整覆盖已公开的本期相关动态');
    expect(task.acceptanceCriteria).toContain('不得编造或用弱相关内容凑数');
    expect(task.acceptanceCriteria).not.toContain('至少10条');
  });

  it('handles kswarm review_submission and synthesizes when all tasks are done', async () => {
    const original=await openOriginalProjectService('proj-1');
    const requests: Array<{ path: string; method: string; body: Record<string, unknown> }> = [];
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: {
        ...original.kswarmService,
        request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
          const method = init?.method ?? 'GET';
          const body = init?.body ? JSON.parse(String(init.body)) : {};
          requests.push({ path, method, body });
          if (path === '/projects/proj-1' && method === 'GET') {
            return new Response(JSON.stringify({
              project: { id: 'proj-1', name: 'Project', goal: 'Write report', status: 'active' },
              tasks: [{ id: 'task-1', projectId: 'proj-1', title: '撰写报告', brief: 'Produce Markdown', acceptanceCriteria: 'Complete report', requiredOutputs: ['markdown'], status: method === 'GET' && requests.some(r => r.method === 'POST' && r.path.endsWith('/review')) ? 'done' : 'submitted' }],
            }), { status: 200 });
          }
          return new Response(JSON.stringify({ ok: true }), { status: 200 });
        },
      },
      now: () => 300,
      runner: async ({ sessionId, prompt, emitRuntimeEvent }) => {
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: prompt.includes('项目所有任务已经完成')
            ? '# 项目小结\n\n项目已完成，交付物可用。'
            : JSON.stringify({ passed: true, feedback: '内容完整，可以通过。', planRevisionNeeded: false }),
        });
      },
    });
    original.bind(services);

    const result = await services.runKSwarmReviewSubmission({
      targetParticipantId: 'xiaok-po',
      payload: {
        projectId: 'proj-1',
        taskId: 'task-1',
        fromWorker: 'xiaok-worker',
        result: { summary: 'done', artifacts: [{ path: '/tmp/report.md', kind: 'markdown' }] },
      },
    });

    expect(result).toEqual({ ok: true });
    expect(requests.map(item => `${item.method} ${item.path}`)).toEqual([
      'GET /projects/proj-1', // current project-scoped read authorization preflight
      'POST /projects/proj-1/tasks/task-1/review',
      'GET /projects/proj-1',
      'POST /projects/proj-1/synthesize',
    ]);
    expect(requests[1].body).toMatchObject({
      fromAgent: 'xiaok-po',
      review: { passed: true, feedback: '内容完整，可以通过。', planRevisionNeeded: false },
    });
    expect(requests[3].body).toMatchObject({
      fromAgent: 'xiaok-po',
      synthesis: '# 项目小结\n\n项目已完成，交付物可用。',
    });
  });

  it('reviews once on the control lane while user and worker leases are occupied', async () => {
    const original=await openOriginalProjectService('proj-1');
    const requests: Array<{ path: string; method: string; body: Record<string, unknown> }> = [];
    const coordinator = new DesktopExecutionCoordinator({ backgroundCapacity: 1, projectControlCapacity: 1 });
    const user = await coordinator.acquireLease({ policy: 'ordinary', lane: 'foreground' });
    const worker = await coordinator.acquireLease({ policy: 'ordinary', lane: 'background' });
    const services = createDesktopServices({
      executionCoordinator: coordinator,
      dataRoot: join(rootDir, 'data'),
      kswarmService: {
        ...original.kswarmService,
        request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
          const method = init?.method ?? 'GET';
          const body = init?.body ? JSON.parse(String(init.body)) : {};
          requests.push({ path, method, body });
          if (path === '/projects/proj-1' && method === 'GET') {
            return new Response(JSON.stringify({
              project: { id: 'proj-1', name: 'Project', goal: 'Write report', status: 'active' },
              tasks: [{ id: 'task-1', projectId: 'proj-1', title: '撰写报告', brief: 'Produce Markdown', acceptanceCriteria: 'Complete report', requiredOutputs: ['markdown'], status: method === 'GET' && requests.some(r => r.method === 'POST' && r.path.endsWith('/review')) ? 'done' : 'submitted' }],
            }), { status: 200 });
          }
          return new Response(JSON.stringify({ ok: true }), { status: 200 });
        },
      },
      now: () => 300,
      runner: async ({ sessionId, prompt, emitRuntimeEvent }) => {
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: prompt.includes('项目所有任务已经完成')
            ? '# 项目小结\n\n项目已完成，交付物可用。'
            : JSON.stringify({ passed: true, feedback: '内容完整，可以通过。', planRevisionNeeded: false }),
        });
      },
    });
    original.bind(services);

    const submission = {
      targetParticipantId: 'xiaok-po',
      payload: {
        projectId: 'proj-1',
        taskId: 'task-1',
        fromWorker: 'xiaok-worker',
        result: { summary: 'done', artifacts: [{ path: '/tmp/report.md', kind: 'markdown' }] },
      },
    };
    const first = services.runKSwarmReviewSubmission(submission);
    const duplicate = services.runKSwarmReviewSubmission(submission);
    expect(first).toBe(duplicate);
    const early = await Promise.race([first, new Promise<'blocked'>(resolve => setTimeout(() => resolve('blocked'), 2500))]);
    user.release(); worker.release();
    expect(early).not.toBe('blocked');
    const result = await first;

    expect(result).toEqual({ ok: true });
    expect(requests.map(item => `${item.method} ${item.path}`)).toEqual([
      'GET /projects/proj-1', // current project-scoped read authorization preflight
      'POST /projects/proj-1/tasks/task-1/review',
      'GET /projects/proj-1',
      'POST /projects/proj-1/synthesize',
    ]);
    expect(requests[1].body).toMatchObject({
      fromAgent: 'xiaok-po',
      review: { passed: true, feedback: '内容完整，可以通过。', planRevisionNeeded: false },
    });
    expect(requests[3].body).toMatchObject({
      fromAgent: 'xiaok-po',
      synthesis: '# 项目小结\n\n项目已完成，交付物可用。',
    });
  });

  it('does not time out a queued PO review after ten minutes', async () => {
    const original=await openOriginalProjectService('proj-queued');
    const coordinator = new DesktopExecutionCoordinator({ backgroundCapacity: 1, projectControlCapacity: 1 });
    const blocker = await coordinator.acquireLease({ policy: 'ordinary', lane: 'project_control' });
    let clockNow = Date.now();
    const time = vi.spyOn(Date, 'now').mockImplementation(() => clockNow);
    let settled = false;
    const services = createDesktopServices({
      executionCoordinator: coordinator, dataRoot: join(rootDir, 'data'), now: () => 300,
      kswarmService: { ...original.kswarmService, request: async () => new Response(JSON.stringify({ project: {id:'proj-queued',status:'active'}, tasks:[{id:'task-queued',projectId:'proj-queued',status:'submitted',title:'Queued review',brief:'Review current output'}] }), { status: 200 }) },
      runner: async ({ sessionId, emitRuntimeEvent }) => {
        emitRuntimeEvent({ type: 'receipt_emitted', sessionId, turnId: 'turn_1', intentId: 'intent_1', stepId: 'step_1', note: JSON.stringify({ passed: true, feedback: '通过。', planRevisionNeeded: false }) });
      },
    });
    original.bind(services);
    const review = services.runKSwarmReviewSubmission({ payload: { projectId: 'proj-queued', taskId: 'task-queued', result: { summary: 'submitted' } } }).then(result => { settled = true; return result; });
    try {
      await vi.waitFor(() => expect(coordinator.snapshot().waiting).toBe(1));
      await new Promise(resolve => setTimeout(resolve, 600));
      clockNow += 11 * 60 * 1000;
      await new Promise(resolve => setTimeout(resolve, 750));
      expect(settled).toBe(false);
      expect(coordinator.snapshot().waiting).toBe(1);
      blocker.release();
      expect(await review).toEqual({ ok: true });
    } finally { blocker.release(); time.mockRestore(); }
  });

  it('cancels the actual PO runner before returning execution timeout', async () => {
    const original=await openOriginalProjectService('proj-timeout');
    let clockNow = Date.now();
    const time = vi.spyOn(Date, 'now').mockImplementation(() => clockNow);
    let started = false;
    let aborted = false;
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'), now: () => 300,
      kswarmService: { ...original.kswarmService, request: async (path: string) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        if (path === '/projects/proj-timeout') return Response.json({ project: { id: 'proj-timeout', status: 'active', name: 'Timeout project' }, tasks: [{id:'task-timeout',projectId:'proj-timeout',status:'submitted',title:'Timed review',brief:'Review current output'}] });
        throw new Error('fixture_route_unavailable');
      } },
      runner: async ({ signal }) => {
        started = true;
        await new Promise<void>(resolve => signal.addEventListener('abort', () => { aborted = true; resolve(); }, { once: true }));
      },
    });
    original.bind(services);
    const review = services.runKSwarmReviewSubmission({ payload: { projectId: 'proj-timeout', taskId: 'task-timeout', result: { summary: 'submitted' } } });
    try {
      await vi.waitFor(() => expect(started).toBe(true));
      clockNow += 11 * 60 * 1000;
      expect(await review).toMatchObject({ ok: false, error: 'desktop_task_timeout' });
      expect(aborted).toBe(true);
    } finally { time.mockRestore(); }
  });

  it('delegates scoped queued idle detection to the bounded KSwarm owner', async () => {
    const original=await openOriginalProjectService('proj-queued-idle');
    vi.stubEnv('XIAOK_TASK_IDLE_TIMEOUT_MS', '100');
    const coordinator = new DesktopExecutionCoordinator({ backgroundCapacity: 1, projectControlCapacity: 1 });
    const blocker = await coordinator.acquireLease({ policy: 'ordinary', lane: 'background' });
    const services = createDesktopServices({
      executionCoordinator: coordinator, dataRoot: join(rootDir, 'data'), kswarmService: original.kswarmService,
      runner: async ({ sessionId, emitRuntimeEvent }) => {
        emitRuntimeEvent({ type: 'receipt_emitted', sessionId, turnId: 'turn_1', intentId: 'intent_1', stepId: 'step_1', note: '已完成当前用户要求的分析步骤，结果已确认并可交接。' });
      },
    });
    original.bind(services);
    const legacyInput: unknown = { handoff: {
      runId: 'run-queued-idle', task: { id: 'task-queued-idle', title: '分析当前步骤', brief: '', acceptanceCriteria: '' },
      project: { id: 'proj-queued-idle', name: 'Project', goal: 'Analyze current step', requirements: '', workFolder: rootDir },
    } };
    // Keep the original kind-less raw compatibility input unqualified, rather than inventing a DTO field.
    const work: unknown = Reflect.apply(services.runKSwarmHandoffTask, services, [legacyInput]);
    if (!types.isPromise(work)) throw Error('legacy_queued_fixture_promise_required');
    void work.catch(() => undefined);
    try {
      await vi.waitFor(() => expect(coordinator.snapshot().waiting).toBe(1), { interval: 5 });
      await new Promise(resolve => setTimeout(resolve, 200));
      expect(coordinator.snapshot().waiting).toBe(1);
      blocker.release();
      const completed: unknown = await work;
      if (!completed || typeof completed !== 'object' || !('summary' in completed) || typeof completed.summary !== 'string') throw Error('legacy_queued_fixture_summary_required');
      expect(completed.summary).toContain('已完成当前用户要求');
    } finally { blocker.release(); vi.unstubAllEnvs(); }
  });

  it('handles kswarm plan approval by requesting dispatch as the PO', async () => {
    const original=await openOriginalProjectService('proj-1');
    const requests: Array<{ path: string; body: Record<string, unknown> }> = [];
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: {
        ...original.kswarmService,
        request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
          requests.push({ path, body: JSON.parse(String(init?.body ?? '{}')) });
          return new Response(JSON.stringify({ ok: true, dispatched: ['proj-1__item-1'] }), { status: 200 });
        },
      },
      now: () => 300,
      runner: async () => {},
    });
    original.bind(services);

    const result = await services.runKSwarmPlanApproved({
      targetParticipantId: 'xiaok-po',
      payload: { projectId: 'proj-1', decision: 'approved' },
    });

    expect(result).toEqual({ ok: true });
    expect(requests).toEqual([{
      path: '/projects/proj-1/dispatch',
      body: { fromAgent: 'xiaok-po' },
    }]);
  });

  it('reads and writes the same provider/model config catalog as xiaok cli', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    let snapshot = await services.getModelConfig();
    expect(snapshot.defaultModelId).toBe('anthropic-default');
    expect(snapshot.providerProfiles.map((profile) => profile.id)).toEqual(
      expect.arrayContaining(['anthropic', 'openai', 'kimi', 'deepseek', 'glm', 'minimax', 'gemini']),
    );

    snapshot = await services.saveModelConfig({
      providerId: 'kimi',
      modelName: 'kimi-k2-thinking',
      apiKey: 'sk-kimi',
    }, undefined, 'user');

    expect(snapshot.defaultProvider).toBe('kimi');
    expect(snapshot.defaultModelId).toBe('kimi-kimi-k2-thinking');
    expect(snapshot.providers.find((provider) => provider.id === 'kimi')).toMatchObject({
      protocol: 'openai_legacy',
      apiKeyConfigured: true,
      baseUrl: 'https://api.kimi.com/coding/v1',
    });
    expect(snapshot.models.find((model) => model.id === 'kimi-kimi-k2-thinking')).toMatchObject({
      provider: 'kimi',
      model: 'kimi-k2-thinking',
      label: 'kimi-k2-thinking',
      isDefault: true,
    });
  });

  it('exposes auth-free Kimi K3 defaults and constraints without persisting view-only constraints', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    await services.saveModelConfig({ providerId: 'kimi' }, undefined, 'user');
    const snapshot = await services.getModelConfig();
    const kimiProvider = snapshot.providers.find(provider => provider.id === 'kimi');
    const kimiDefault = snapshot.models.find(model => model.id === 'kimi-default');
    const kimiProfile = snapshot.providerProfiles.find(profile => profile.id === 'kimi');
    const catalogK3 = kimiProfile?.availableModels?.find(model => model.modelId === 'kimi-k3');

    expect(kimiProvider).toMatchObject({ apiKeyConfigured: false });
    expect(kimiDefault).toMatchObject({
      provider: 'kimi',
      model: 'k3',
      runtimeOptions: { contextLimit: 262_144, reasoningEffort: 'high' },
      runtimeConstraints: {
        maxContextLimit: 1_048_576,
        reasoningEfforts: ['low', 'high', 'max'],
      },
    });
    expect(catalogK3).toMatchObject({
      runtimeOptions: { contextLimit: 262_144, reasoningEffort: 'high' },
      runtimeConstraints: {
        maxContextLimit: 1_048_576,
        reasoningEfforts: ['low', 'high', 'max'],
      },
    });

    const persisted = JSON.parse(readFileSync(join(rootDir, 'config', 'config.json'), 'utf-8'));
    expect(persisted.models['kimi-default'].runtimeOptions).toEqual({
      contextLimit: 262_144,
      reasoningEffort: 'high',
    });
    expect(persisted.models['kimi-default'].runtimeConstraints).toBeUndefined();
  });

  it('copies runtime metadata only for an exact Kimi K3 catalog wire model', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    let snapshot = await services.saveModelConfig({ providerId: 'kimi', modelName: 'k3' }, undefined, 'user');
    expect(snapshot.models.find(model => model.id === 'kimi-k3')).toMatchObject({
      model: 'k3',
      runtimeOptions: { contextLimit: 262_144, reasoningEffort: 'high' },
      runtimeConstraints: {
        maxContextLimit: 1_048_576,
        reasoningEfforts: ['low', 'high', 'max'],
      },
    });

    snapshot = await services.saveModelConfig({ providerId: 'kimi', modelName: 'kimi-k2.6' }, undefined, 'user');
    const stable = snapshot.models.find(model => model.id === 'kimi-kimi-k2.6');
    expect(stable).toMatchObject({ model: 'kimi-k2.6' });
    // K2.6 有自己的官方窗口（262,144，与 K3 恰好相同），所以不能只看 contextLimit；
    // 区分点是 K3 独有的 reasoning 策略与 constraints。
    expect(stable?.runtimeOptions?.reasoningEffort).toBeUndefined();
    expect(stable).not.toHaveProperty('runtimeConstraints');

    const available = await services.listAvailableModelsForProvider('kimi');
    expect(available.find(model => model.modelId === 'kimi-k3')).toMatchObject({
      runtimeOptions: { contextLimit: 262_144, reasoningEffort: 'high' },
      runtimeConstraints: {
        maxContextLimit: 1_048_576,
        reasoningEfforts: ['low', 'high', 'max'],
      },
    });
    const k26 = available.find(model => model.modelId === 'kimi-k2.6');
    expect(k26?.runtimeOptions?.reasoningEffort).toBeUndefined();
    expect(k26).not.toHaveProperty('runtimeConstraints');
  });

  it('does not expose stale K3 runtime options on a Kimi K2.7 snapshot', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    await services.saveModelConfig({ providerId: 'kimi', modelName: 'kimi-k2.7' }, undefined, 'user');
    const configPath = join(rootDir, 'config', 'config.json');
    const persisted = JSON.parse(readFileSync(configPath, 'utf-8'));
    persisted.models['kimi-kimi-k2.7'].runtimeOptions = {
      contextLimit: 1_048_576,
      reasoningEffort: 'max',
    };
    writeFileSync(configPath, JSON.stringify(persisted, null, 2));

    const snapshot = await services.getModelConfig();
    expect(snapshot.models.find(model => model.id === 'kimi-kimi-k2.7'))
      .not.toHaveProperty('runtimeOptions');
  });

  it('carries the official GLM context window from Desktop save through to adapter capabilities', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    const snapshot = await services.saveModelConfig({
      providerId: 'glm',
      apiKey: 'sk-glm',
      modelName: 'GLM-5.2',
    }, undefined, 'user');

    // Desktop 合成的 modelId 与 catalog 的 'glm-5.2' 并不相等 —— 这是本测试要守的前提，
    // 而不是要修的东西。修的是「即使 id 不相等，元数据也必须到位」。
    const saved = snapshot.models.find(model => model.model === 'GLM-5.2');
    expect(saved?.id).toBe('glm-glm-5.2');
    expect(saved).toMatchObject({ runtimeOptions: { contextLimit: 1_000_000 } });

    // 跨层闭环：读回真正落盘的 config.json，走 CLI 的运行时绑定与 adapter。
    const persisted = JSON.parse(
      readFileSync(join(rootDir, 'config', 'config.json'), 'utf-8'),
    );
    expect(persisted.providers.glm.apiKey).toBeUndefined();
    const binding = resolveRuntimeModelBinding(await loadConfig(), 'glm-glm-5.2');
    expect(binding.runtimeOptions).toEqual({ contextLimit: 1_000_000 });

    // OpenAI SDK 在 jsdom 环境下拒绝初始化，需临时摘掉 browser globals。
    const contextLimit = await withoutBrowserGlobals(async () => (
      resolveModelCapabilities(createAdapterFromBinding(binding)).contextLimit
    ));
    expect(contextLimit).toBe(1_000_000);
  });

  it('filters custom-endpoint Kimi K3 options without suppressing another provider named K3', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    await services.saveModelConfig({
      providerId: 'kimi',
      modelName: 'k3',
      baseUrl: 'https://proxy.example.com/v1',
    }, undefined, 'user');
    await services.saveModelConfig({
      providerId: 'acme',
      modelName: 'k3',
      baseUrl: 'https://api.acme.example/v1',
      protocol: 'openai_legacy',
    }, undefined, 'user');

    const configPath = join(rootDir, 'config', 'config.json');
    const persisted = JSON.parse(readFileSync(configPath, 'utf-8'));
    persisted.models['kimi-k3'].runtimeOptions = {
      contextLimit: 1_048_576,
      reasoningEffort: 'max',
    };
    persisted.models['acme-k3'].runtimeOptions = {
      contextLimit: 128_000,
      reasoningEffort: 'low',
    };
    writeFileSync(configPath, JSON.stringify(persisted, null, 2));

    const snapshot = await services.getModelConfig();
    expect(snapshot.models.find(model => model.id === 'kimi-k3'))
      .not.toHaveProperty('runtimeOptions');
    expect(snapshot.models.find(model => model.id === 'acme-k3')?.runtimeOptions).toEqual({
      contextLimit: 128_000,
    });
  });

  it('does not half-migrate an existing kimi-default binding from K2.7 when updating credentials', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });
    await services.saveModelConfig({ providerId: 'kimi', apiKey: 'sk-old' }, undefined, 'user');

    const configPath = join(rootDir, 'config', 'config.json');
    const seeded = JSON.parse(readFileSync(configPath, 'utf-8'));
    seeded.models['kimi-default'] = {
      ...seeded.models['kimi-default'],
      model: 'kimi-k2.7',
      label: 'Kimi K2.7',
    };
    delete seeded.models['kimi-default'].runtimeOptions;
    writeFileSync(configPath, JSON.stringify(seeded, null, 2));

    const before = new ProtectedJsonFile(configPath).read() as any;
    const snapshot = await services.saveModelConfig({ providerId: 'kimi', apiKey: 'sk-new' }, undefined, 'user');
    const after = new ProtectedJsonFile(configPath).read() as any;
    const rawAfter=readFileSync(configPath,'utf8');expect(rawAfter).not.toContain('sk-old');expect(rawAfter).not.toContain('sk-new');

    expect(snapshot.defaultModelId).toBe('kimi-default');
    expect(snapshot.models.find(model => model.id === 'kimi-default')).toMatchObject({
      model: 'kimi-k2.7',
      isDefault: true,
    });
    expect(snapshot.models.find(model => model.id === 'kimi-default')).not.toHaveProperty('runtimeOptions');
    expect(after.models['kimi-default']).toEqual(before.models['kimi-default']);
    expect(before.providers.kimi.apiKey).toBe('sk-old');
    expect(after.providers.kimi.apiKey).toBe('sk-new');
    expect(after.providers.kimi.protocol).toBe(before.providers.kimi.protocol);
    expect(after.providers.kimi.baseUrl).toBe(before.providers.kimi.baseUrl);
  });

  it('updates only an existing Kimi K3 runtime policy and preserves it across reload', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });
    await services.saveModelConfig({ providerId: 'kimi' }, undefined, 'user');
    await services.saveModelConfig({ providerId: 'kimi', modelName: 'kimi-k2.7' }, undefined, 'user');

    const configPath = join(rootDir, 'config', 'config.json');
    const before = JSON.parse(readFileSync(configPath, 'utf-8'));
    const snapshot = await services.updateModelRuntimeOptions({
      modelId: 'kimi-default',
      runtimeOptions: { contextLimit: 1_048_576, reasoningEffort: 'max' },
    }, 'user');
    const after = JSON.parse(readFileSync(configPath, 'utf-8'));

    expect(snapshot.defaultModelId).toBe(before.defaultModelId);
    expect(Object.keys(after.models)).toEqual(Object.keys(before.models));
    expect(after.models['kimi-default']).toEqual({
      ...before.models['kimi-default'],
      runtimeOptions: { contextLimit: 1_048_576, reasoningEffort: 'max' },
    });
    expect(after.models['kimi-default'].provider).toBe(before.models['kimi-default'].provider);
    expect(after.models['kimi-default'].model).toBe(before.models['kimi-default'].model);
    expect(after.providers).toEqual(before.providers);
    expect(after.defaultProvider).toBe(before.defaultProvider);
    expect(after.defaultModelId).toBe(before.defaultModelId);
    expect(after.models['kimi-default'].runtimeConstraints).toBeUndefined();

    const reloadedServices = createDesktopServices({
      dataRoot: join(rootDir, 'data-reloaded'),
      kswarmService: mockKSwarmService(),
      now: () => 301,
    });
    const reloaded = await reloadedServices.getModelConfig();
    expect(reloaded.models.find(model => model.id === 'kimi-default')).toMatchObject({
      runtimeOptions: { contextLimit: 1_048_576, reasoningEffort: 'max' },
      runtimeConstraints: {
        maxContextLimit: 1_048_576,
        reasoningEfforts: ['low', 'high', 'max'],
      },
    });
  });

  it.each(OLD_MODEL_EFFORT_CONFIGS)('keeps old strength-free config compatible with CLI and reload: $name', async ({ config, wireModel, effort, contextLimit }) => {
    const configDir = join(rootDir, 'config');
    mkdirSync(configDir, { recursive: true });
    const path = join(configDir, 'config.json');
    const oldContent = JSON.stringify(config, null, 2);
    writeFileSync(path, oldContent);
    const services = createDesktopServices({ dataRoot: join(rootDir, 'data'), kswarmService: mockKSwarmService(), now: () => 300 });
    const snapshot = await services.getModelConfig();
    const current = snapshot.models.find(model => model.id === snapshot.defaultModelId)!;
    expect(current.model).toBe(wireModel);
    expect(current.runtimeOptions?.reasoningEffort).toBe(effort);
    expect(current.runtimeOptions?.contextLimit).toBe(contextLimit);
    expect(Boolean(current.runtimeConstraints?.reasoningEfforts?.length)).toBe(Boolean(effort));
    expect(new ProtectedJsonFile(path).read()).toEqual(JSON.parse(oldContent));
    expect(readFileSync(path,'utf8')).not.toContain('test-compat-key');
    const binding = resolveRuntimeModelBinding(await loadConfig());
    expect(binding.runtimeOptions).toEqual(current.runtimeOptions);
    const selected = await services.saveModelConfig({ providerId: current.provider, modelId: current.id }, undefined, 'user');
    expect(selected.defaultModelId).toBe(current.id);
    expect(selected.models.find(model => model.id === current.id)?.runtimeOptions).toEqual(current.runtimeOptions);
    const reloaded = await services.getModelConfig();
    expect(reloaded.models.find(model => model.id === current.id)?.runtimeOptions).toEqual(current.runtimeOptions);
    const persisted = JSON.parse(readFileSync(path, 'utf8'));
    if (config.schemaVersion === 2) {
      expect((new ProtectedJsonFile(path).read() as any).providers).toEqual(JSON.parse(JSON.stringify(config.providers)));
      expect(persisted.models[current.id].label).toBe(config.models[current.id].label);
      expect(persisted.models[current.id].runtimeOptions?.contextLimit).toBe(config.models[current.id].runtimeOptions?.contextLimit);
    }
  });

  it('adds effort to a context-only old model without overwriting the pinned context limit', async () => {
    const config = OLD_MODEL_EFFORT_CONFIGS.find(entry => entry.name.startsWith('kimi/k3: context-only'))!.config;
    mkdirSync(join(rootDir, 'config'), { recursive: true });
    writeFileSync(join(rootDir, 'config', 'config.json'), JSON.stringify(config));
    const services = createDesktopServices({ dataRoot: join(rootDir, 'data'), kswarmService: mockKSwarmService(), now: () => 300 });
    const snapshot = await services.updateModelRuntimeOptions({ modelId: 'old-pinned-model', runtimeOptions: { reasoningEffort: 'max' } }, 'user');
    expect(snapshot.models.find(model => model.id === 'old-pinned-model')?.runtimeOptions).toEqual({ contextLimit: 128_000, reasoningEffort: 'max' });
    expect((await services.getModelConfig()).models.find(model => model.id === 'old-pinned-model')?.runtimeOptions).toEqual({ contextLimit: 128_000, reasoningEffort: 'max' });
  });

  it('selects and persists the middle GLM default, preserving an explicit choice on reselection', async () => {
    const services = createDesktopServices({ dataRoot: join(rootDir, 'data'), kswarmService: mockKSwarmService(), now: () => 300 });
    const snapshot = await services.saveModelConfig({ providerId: 'glm', modelName: 'GLM-5.3' }, undefined, 'user');
    const model = snapshot.models.find(entry => entry.model === 'GLM-5.3')!;
    expect(model.runtimeOptions?.reasoningEffort).toBe('high');
    const persisted = JSON.parse(readFileSync(join(rootDir, 'config', 'config.json'), 'utf-8'));
    expect(persisted.models[model.id].runtimeOptions.reasoningEffort).toBe('high');
    await services.updateModelRuntimeOptions({ modelId: model.id, runtimeOptions: { ...model.runtimeOptions, reasoningEffort: 'max' } }, 'user');
    const reselected = await services.saveModelConfig({ providerId: 'glm', modelId: model.id }, undefined, 'user');
    expect(reselected.models.find(entry => entry.id === model.id)?.runtimeOptions?.reasoningEffort).toBe('max');
  });

  it('hides effort for unsupported protocols and unknown endpoints without losing the context window', async () => {
    const services = createDesktopServices({ dataRoot: join(rootDir, 'data'), kswarmService: mockKSwarmService(), now: () => 300 });
    await services.saveModelConfig({ providerId: 'openai', modelName: 'gpt-5.5' }, undefined, 'user');
    const configPath = join(rootDir, 'config', 'config.json');
    const config = JSON.parse(readFileSync(configPath, 'utf-8'));
    for (const override of [{ protocol: 'openai_responses', baseUrl: 'https://api.openai.com/v1' }, { protocol: 'openai_legacy', baseUrl: 'https://proxy.example.com/v1' }]) {
      Object.assign(config.providers.openai, override);
      writeFileSync(configPath, JSON.stringify(config));
      const model = (await services.getModelConfig()).models.find(entry => entry.model === 'gpt-5.5')!;
      expect(model.runtimeConstraints?.reasoningEfforts ?? []).toEqual([]);
      expect(model.runtimeOptions).toEqual({ contextLimit: 1_050_000 });
      await expect(services.updateModelRuntimeOptions({ modelId: model.id, runtimeOptions: { reasoningEffort: 'high' } }, 'user')).rejects.toThrow();
    }
  });

  it.each(['k3.1-pro', 'k3.1-pro-highspeed', 'kimi-for-coding'])('persists %s catalog capabilities and native runtime choices', async modelName => {
    const services = createDesktopServices({ dataRoot: join(rootDir, 'data'), kswarmService: mockKSwarmService(), now: () => 300 });
    await services.saveModelConfig({ providerId: 'kimi', modelName }, undefined, 'user');
    const before = await services.getModelConfig();
    const model = before.models.find(entry => entry.model === modelName)!;
    expect(model).toBeDefined();
    expect(model.runtimeOptions).toEqual({ contextLimit: modelName === 'kimi-for-coding' ? 1_048_576 : 262_144, reasoningEffort: 'high' });
    expect(model.runtimeConstraints).toEqual({ maxContextLimit: 1_048_576, reasoningEfforts: ['low', 'high', 'max'] });
    const updated = await services.updateModelRuntimeOptions({ modelId: model.id, runtimeOptions: { contextLimit: 1_048_576, reasoningEffort: 'max' } }, 'user');
    expect(updated.models.find(entry => entry.id === model.id)?.runtimeOptions).toEqual({ contextLimit: 1_048_576, reasoningEffort: 'max' });
    await expect(services.updateModelRuntimeOptions({ modelId: model.id, runtimeOptions: { reasoningEffort: 'none' } }, 'user')).rejects.toThrow(/reasoningEffort/);
    const persisted = JSON.parse(readFileSync(join(rootDir, 'config', 'config.json'), 'utf8'));
    expect(persisted.models[model.id].capabilities).toEqual(['tools', 'thinking', 'image_in']);
    expect((await services.getModelConfig()).models.find(entry => entry.id === model.id)?.runtimeOptions?.reasoningEffort).toBe('max');
  });

  it('updates the declared GLM effort while preserving its context limit', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });
    await services.saveModelConfig({ providerId: 'glm', modelName: 'GLM-5.3' }, undefined, 'user');
    const before = await services.getModelConfig();
    const model = before.models.find(entry => entry.model === 'GLM-5.3');
    expect(model?.runtimeConstraints?.reasoningEfforts).toEqual(['low', 'high', 'max']);
    const after = await services.updateModelRuntimeOptions({
      modelId: model!.id,
      runtimeOptions: { ...model!.runtimeOptions, reasoningEffort: 'low' },
    }, 'user');
    expect(after.models.find(entry => entry.id === model!.id)?.runtimeOptions).toEqual({
      contextLimit: 1_048_576,
      reasoningEffort: 'low',
    });
    expect((await services.getModelConfig()).models.find(entry => entry.id === model!.id)?.runtimeOptions?.reasoningEffort).toBe('low');
  });

  it('keeps GPT-5.5 effort choices distinct from GPT-5 and rejects an unsupported tier', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });
    await services.saveModelConfig({ providerId: 'openai', modelName: 'gpt-5.5' }, undefined, 'user');
    const snapshot = await services.getModelConfig();
    const model = snapshot.models.find(entry => entry.model === 'gpt-5.5')!;
    expect(model.runtimeConstraints?.reasoningEfforts).toEqual(['none', 'low', 'medium', 'high', 'xhigh']);
    const updated = await services.updateModelRuntimeOptions({
      modelId: model.id,
      runtimeOptions: { ...model.runtimeOptions, reasoningEffort: 'xhigh' },
    }, 'user');
    expect(updated.models.find(entry => entry.id === model.id)?.runtimeOptions?.reasoningEffort).toBe('xhigh');
    await expect(services.updateModelRuntimeOptions({
      modelId: model.id,
      runtimeOptions: { ...model.runtimeOptions, reasoningEffort: 'max' },
    }, 'user')).rejects.toThrow(/reasoningEffort/);
  });

  it('rejects invalid or out-of-scope runtime policy updates without mutating config', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });
    await services.saveModelConfig({ providerId: 'kimi' }, undefined, 'user');
    await services.saveModelConfig({ providerId: 'kimi', modelName: 'kimi-k2.7' }, undefined, 'user');
    await services.saveModelConfig({
      providerId: 'custom-k3',
      modelName: 'k3',
      baseUrl: 'https://example.com/v1',
      protocol: 'openai_legacy',
    }, undefined, 'user');

    const configPath = join(rootDir, 'config', 'config.json');
    const cases = [
      {
        input: { modelId: 'missing-model', runtimeOptions: { reasoningEffort: 'high' as const } },
        error: /model.*not found|不存在/i,
      },
      {
        input: { modelId: 'kimi-kimi-k2.7', runtimeOptions: { reasoningEffort: 'high' as const } },
        error: /Kimi K3/,
      },
      {
        input: { modelId: 'custom-k3-k3', runtimeOptions: { reasoningEffort: 'high' as const } },
        error: /Kimi K3/,
      },
      {
        input: { modelId: 'kimi-default', runtimeOptions: { reasoningEffort: 'medium' as never } },
        error: /reasoningEffort/,
      },
      {
        input: { modelId: 'kimi-default', runtimeOptions: { contextLimit: 1_048_577 } },
        error: /contextLimit/,
      },
    ];

    for (const testCase of cases) {
      const before = readFileSync(configPath, 'utf-8');
      await expect(services.updateModelRuntimeOptions(testCase.input, 'user')).rejects.toThrow(testCase.error);
      expect(readFileSync(configPath, 'utf-8')).toBe(before);
    }
  });

  it.each([
    ['an array', []],
    ['a non-plain object', new Date(0)],
    ['a primitive', 'invalid'],
    ['unknown keys', { contextLimit: 262_144, unexpected: true }],
  ])('rejects runtimeOptions with %s without mutating config', async (_label, runtimeOptions) => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });
    await services.saveModelConfig({ providerId: 'kimi' }, undefined, 'user');
    const configPath = join(rootDir, 'config', 'config.json');
    const before = readFileSync(configPath, 'utf-8');

    await expect(services.updateModelRuntimeOptions({
      modelId: 'kimi-default',
      runtimeOptions: runtimeOptions as never,
    }, 'user')).rejects.toThrow('model_config_input_invalid');
    expect(readFileSync(configPath, 'utf-8')).toBe(before);
  });

  it('tests the requested model binding instead of the current default model', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });
    await services.saveModelConfig({ providerId: 'kimi', apiKey: 'sk-kimi' }, undefined, 'user');
    await services.saveModelConfig({ providerId: 'kimi', modelName: 'kimi-k2.7' }, undefined, 'user');

    const observed: Array<{ model: string; contextLimit?: number }> = [];
    const streamSpy = vi.spyOn(OpenAIAdapter.prototype, 'stream').mockImplementation(async function* (this: OpenAIAdapter) {
      observed.push({
        model: this.getModelName(),
        contextLimit: this.getCapabilities().contextLimit,
      });
      yield { type: 'text', delta: 'ok' };
      yield { type: 'done' };
    });

    try {
      const result = await withoutBrowserGlobals(() => services.testProviderConnection({
        providerId: 'kimi',
        modelId: 'kimi-default',
      }, 'user'));
      expect(result.error).toBeUndefined();
      expect(result).toMatchObject({ success: true });
      expect(observed).toEqual([{ model: 'k3', contextLimit: 262_144 }]);
    } finally {
      streamSpy.mockRestore();
    }
  });

  it('tests a provider-owned configured model when modelId is omitted without changing the global default', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });
    await services.saveModelConfig({ providerId: 'kimi', apiKey: 'sk-kimi' }, undefined, 'user');
    await services.saveModelConfig({ providerId: 'anthropic', apiKey: 'sk-anthropic' }, undefined, 'user');
    const before = await services.getModelConfig();
    expect(before.defaultProvider).toBe('anthropic');

    const observed: Array<{ model: string; contextLimit?: number }> = [];
    const streamSpy = vi.spyOn(OpenAIAdapter.prototype, 'stream').mockImplementation(async function* (this: OpenAIAdapter) {
      observed.push({
        model: this.getModelName(),
        contextLimit: this.getCapabilities().contextLimit,
      });
      yield { type: 'text', delta: 'ok' };
      yield { type: 'done' };
    });

    try {
      const result = await withoutBrowserGlobals(() => services.testProviderConnection({ providerId: 'kimi' }, 'user'));
      expect(result.error).toBeUndefined();
      expect(result).toMatchObject({ success: true });
      expect(observed).toEqual([{ model: 'k3', contextLimit: 262_144 }]);
      expect((await services.getModelConfig()).defaultModelId).toBe(before.defaultModelId);
    } finally {
      streamSpy.mockRestore();
    }
  });

  it('prefers the configured provider catalog default when modelId is omitted', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });
    await services.saveModelConfig({ providerId: 'kimi', apiKey: 'sk-kimi' }, undefined, 'user');
    await services.saveModelConfig({ providerId: 'kimi', modelName: 'kimi-k2.7' }, undefined, 'user');
    const before = await services.getModelConfig();
    expect(before.defaultModelId).toBe('kimi-kimi-k2.7');

    const observed: string[] = [];
    const streamSpy = vi.spyOn(OpenAIAdapter.prototype, 'stream').mockImplementation(async function* (this: OpenAIAdapter) {
      observed.push(this.getModelName());
      yield { type: 'text', delta: 'ok' };
      yield { type: 'done' };
    });

    try {
      const result = await withoutBrowserGlobals(() => services.testProviderConnection({ providerId: 'kimi' }, 'user'));
      expect(result).toMatchObject({ success: true });
      expect(observed).toEqual(['k3']);
      expect((await services.getModelConfig()).defaultModelId).toBe(before.defaultModelId);
    } finally {
      streamSpy.mockRestore();
    }
  });

  it.each([
    {
      name: 'usage then pending error',
      chunks: [{ type: 'usage' as const, usage: { inputTokens: 7, outputTokens: 2 } }],
      pendingError: new Error('usage pending failure'),
      expectedSuccess: false,
    },
    {
      name: 'text then pending error',
      chunks: [{ type: 'text' as const, delta: 'partial' }],
      pendingError: new Error('text pending failure'),
      expectedSuccess: false,
    },
    {
      name: 'empty clean exhaustion',
      chunks: [],
      expectedSuccess: false,
    },
    {
      name: 'usage-only clean exhaustion',
      chunks: [{ type: 'usage' as const, usage: { inputTokens: 7, outputTokens: 0 } }],
      expectedSuccess: false,
    },
    {
      name: 'usage then done clean exhaustion',
      chunks: [
        { type: 'usage' as const, usage: { inputTokens: 7, outputTokens: 0 } },
        { type: 'done' as const },
      ],
      expectedSuccess: true,
    },
    {
      name: 'text and done clean exhaustion',
      chunks: [
        { type: 'text' as const, delta: 'ok' },
        { type: 'done' as const },
      ],
      expectedSuccess: true,
    },
  ])('drains provider connection protocol: $name', async ({
    chunks,
    pendingError,
    expectedSuccess,
  }: {
    chunks: StreamChunk[];
    pendingError?: Error;
    expectedSuccess: boolean;
  }) => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });
    await services.saveModelConfig({ providerId: 'kimi', apiKey: 'sk-kimi' }, undefined, 'user');
    const calls: Array<{
      messages: Message[];
      tools: ToolDefinition[];
      options?: StreamOptions;
      cleanExhaustion: boolean;
    }> = [];
    const streamSpy = vi.spyOn(OpenAIAdapter.prototype, 'stream').mockImplementation(async function* (
      messages,
      tools,
      _systemPrompt,
      options,
    ) {
      const call = { messages, tools, options, cleanExhaustion: false };
      calls.push(call);
      for (const chunk of chunks) {
        yield chunk;
      }
      if (pendingError) {
        throw pendingError;
      }
      call.cleanExhaustion = true;
    });

    try {
      const result = await withoutBrowserGlobals(() => services.testProviderConnection({ providerId: 'kimi' }, 'user'));

      expect(result.success).toBe(expectedSuccess);
      expect(calls).toHaveLength(1);
      expect(calls[0].tools).toEqual([]);
      expect(calls[0].options).toEqual({
        providerConversationAuthorization: expect.any(Object),
        signal: expect.any(AbortSignal),
      });
      expect(Object.isFrozen(calls[0].options?.providerConversationAuthorization)).toBe(true);
      expect(Reflect.ownKeys(calls[0].options?.providerConversationAuthorization ?? {})).toEqual([]);
      expect(calls[0].options).not.toHaveProperty('cacheKey');
      if (pendingError) {
        expect(result.error).toBe(pendingError.message);
        expect(calls[0].cleanExhaustion).toBe(false);
      } else {
        expect(calls[0].cleanExhaustion).toBe(true);
      }
    } finally {
      streamSpy.mockRestore();
    }
  });

  it('reports provider connection latency at clean completion rather than first chunk', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });
    await services.saveModelConfig({ providerId: 'kimi', apiKey: 'sk-kimi' }, undefined, 'user');
    vi.useFakeTimers();
    const streamSpy = vi.spyOn(OpenAIAdapter.prototype, 'stream').mockImplementation(async function* () {
      yield { type: 'text' as const, delta: 'first' };
      await new Promise(resolve => setTimeout(resolve, 125));
      yield { type: 'done' as const };
    });

    try {
      const pending = withoutBrowserGlobals(() => services.testProviderConnection({ providerId: 'kimi' }, 'user'));
      await vi.advanceTimersByTimeAsync(125);
      await expect(pending).resolves.toMatchObject({ success: true, latencyMs: 125 });
    } finally {
      streamSpy.mockRestore();
      vi.useRealTimers();
    }
  });

  it('uses one real OpenAI outer stream attempt and no retry after the independent 30 second timeout', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });
    await services.saveModelConfig({ providerId: 'kimi', apiKey: 'sk-kimi' }, undefined, 'user');
    vi.useFakeTimers();
    let attempts = 0;
    let timeoutReason: unknown;
    let releaseAttempt: ((reason: unknown) => void) | undefined;
    type StreamOnce = (...args: unknown[]) => AsyncIterable<StreamChunk>;
    const attemptSpy = vi.spyOn(
      OpenAIAdapter.prototype as unknown as { streamOnce: StreamOnce },
      'streamOnce',
    ).mockImplementation(async function* (...args: unknown[]) {
      attempts += 1;
      const signal = args[4] as AbortSignal;
      await new Promise<void>((_resolve, reject) => {
        releaseAttempt = reject;
        signal.addEventListener('abort', () => {
          timeoutReason = signal.reason;
          reject(signal.reason);
        }, { once: true });
      });
    });

    try {
      const pending = withoutBrowserGlobals(() => services.testProviderConnection({ providerId: 'kimi' }, 'user'));
      for (let index = 0; index < 10 && attempts === 0; index += 1) {
        await Promise.resolve();
      }
      expect(attempts).toBe(1);

      await vi.advanceTimersByTimeAsync(30_000);
      await Promise.resolve();
      if (timeoutReason === undefined) {
        releaseAttempt?.(Object.assign(
          new Error('test released missing external abort'),
          { status: 400 },
        ));
      }
      const result = await pending;

      expect(result).toEqual({ success: false, error: 'provider connection timeout' });
      expect(attempts).toBe(1);
      expect(timeoutReason).toMatchObject({ name: 'TimeoutError', message: 'provider connection timeout' });
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      attemptSpy.mockRestore();
      vi.useRealTimers();
    }
  });

  it('creates managed xiaok agents from desktop config without asking renderer for provider details', async () => {
    const originalFetch = globalThis.fetch;
    const appDataRoot = join(rootDir, 'appdata');
    const npmDir = join(appDataRoot, 'npm');
    mkdirSync(npmDir, { recursive: true });
    writeFileSync(join(npmDir, 'xiaok.ps1'), '# stub');
    process.env.APPDATA = appDataRoot;

    const fetchMock = vi.fn<KSwarmService['request']>(async () => new Response(JSON.stringify({ ok: true, agent: { id: 'xiaok-po' } })));
    globalThis.fetch = fetchMock as typeof globalThis.fetch;

    try {
      const services = createDesktopServices({
        dataRoot: join(rootDir, 'data'),
        kswarmService: { ...mockKSwarmService(), request: fetchMock, getDesktopMutationToken: () => 'user-token' } as any,
        now: () => 300,
      });

      await services.saveModelConfig({
        providerId: 'anthropic',
        modelId: 'anthropic-default',
        apiKey: 'sk-anthropic',
      }, undefined, 'user');

      const result = await services.createManagedXiaokAgent({
        name: 'PO-Agent',
        roles: ['project_owner'],
        instructions: '负责规划',
      }, { requestSource: 'user' });

      expect(result).toEqual({ ok: true, agent: { id: 'xiaok-po' } });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock).toHaveBeenCalledWith('/agents', expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-kswarm-mutation-token': 'user-token' },
      }));
      const payload = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
      expect(payload).toMatchObject({
        name: 'PO-Agent',
        instructions: '负责规划',
        runtimeType: 'xiaok',
        runtimeSource: 'desktop-agent-runtime',
        roles: ['project_owner'],
        runtimeModel: 'claude-opus-4-7',
      });
      for (const key of ['provider', 'model', 'baseUrl', 'apiKey', 'runtimePath', 'execution']) expect(payload).not.toHaveProperty(key);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('lists available models for a first-party provider', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    const models = await services.listAvailableModelsForProvider('anthropic');
    expect(models.length).toBeGreaterThan(0);
    expect(models[0]).toMatchObject({
      modelId: expect.stringContaining('anthropic'),
      model: expect.stringContaining('claude'),
      label: expect.stringContaining('Claude'),
    });
  });

  it('returns empty array for unknown provider', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    const models = await services.listAvailableModelsForProvider('unknown-provider');
    expect(models).toEqual([]);
  });

  it('deletes built-in providers, repairs defaults, and keeps an empty configuration deleted', async () => {
    const services = createDesktopServices({ dataRoot: join(rootDir, 'data'), kswarmService: mockKSwarmService(), now: () => 300 });
    await services.saveModelConfig({ providerId: 'kimi', apiKey: 'test' }, undefined, 'user');
    await services.deleteProvider('kimi', { requestSource: 'user' });
    let snapshot = await services.getModelConfig();
    expect(snapshot.models.some(model => model.id === snapshot.defaultModelId && model.provider === snapshot.defaultProvider)).toBe(true);
    await services.deleteProvider('anthropic', { requestSource: 'user' });
    snapshot = await services.getModelConfig();
    expect(snapshot.providers.filter(provider => provider.id !== 'local-codex')).toEqual([]);
    expect(snapshot.models.filter(model => model.projectAgentSelectable !== false)).toEqual([]);
    expect(snapshot.defaultProvider).toBe('');
    expect(snapshot.defaultModelId).toBe('');
    expect((await services.getModelConfig()).providers.filter(provider => provider.id !== 'local-codex')).toEqual([]);
    const persisted = JSON.parse(readFileSync(join(rootDir, 'config', 'config.json'), 'utf-8'));
    expect(persisted.providers).toEqual({});
    expect(persisted.models).toEqual({});
  });

  it('clears the default after deleting the last configured model without recreating it', async () => {
    const services = createDesktopServices({ dataRoot: join(rootDir, 'data'), kswarmService: mockKSwarmService(), now: () => 300 });
    await services.deleteModel('anthropic-default', { requestSource: 'user' });
    const snapshot = await services.getModelConfig();
    expect(snapshot.defaultModelId).toBe('');
    expect(snapshot.models.filter(model => model.projectAgentSelectable !== false)).toEqual([]);
  });

  it('rejects non-user provider and model deletion', async () => {
    const services = createDesktopServices({ dataRoot: join(rootDir, 'data'), kswarmService: mockKSwarmService(), now: () => 300 });
    for (const requestSource of ['agent', 'scheduler'] as const) {
      await expect(services.deleteProvider('anthropic', { requestSource })).rejects.toThrow('model_config_user_required');
      await expect(services.deleteModel('anthropic-default', { requestSource })).rejects.toThrow('model_config_user_required');
    }
    await expect(services.deleteProvider('anthropic')).rejects.toThrow('model_config_user_required');
    expect((await services.getModelConfig()).providers.some(provider => provider.id === 'anthropic')).toBe(true);
  });

  it('deletes a provider and its associated models', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    // First add a custom provider
    await services.saveModelConfig({
      providerId: 'custom-test',
      modelName: 'test-model',
      baseUrl: 'https://api.test.com/v1',
      apiKey: 'test-key',
      protocol: 'openai_legacy',
    }, undefined, 'user');

    let snapshot = await services.getModelConfig();
    expect(snapshot.providers.find(p => p.id === 'custom-test')).toBeDefined();
    expect(snapshot.models.find(m => m.provider === 'custom-test')).toBeDefined();

    // Delete the provider
    await services.deleteProvider('custom-test', { requestSource: 'user' });

    snapshot = await services.getModelConfig();
    expect(snapshot.providers.find(p => p.id === 'custom-test')).toBeUndefined();
    expect(snapshot.models.find(m => m.provider === 'custom-test')).toBeUndefined();
  });

  it('deletes a specific model but keeps the provider', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    // Add a custom model
    await services.saveModelConfig({
      providerId: 'anthropic',
      modelName: 'claude-test-model',
      label: 'Test Model',
    }, undefined, 'user');

    let snapshot = await services.getModelConfig();
    const testModel = snapshot.models.find(m => m.model === 'claude-test-model');
    expect(testModel).toBeDefined();

    // Delete the model
    await services.deleteModel(testModel!.id, { requestSource: 'user' });

    snapshot = await services.getModelConfig();
    expect(snapshot.models.find(m => m.model === 'claude-test-model')).toBeUndefined();
    expect(snapshot.providers.find(p => p.id === 'anthropic')).toBeDefined();
  });

  it('testProviderConnection returns error when API key not configured', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    // Default config has no API key
    const result = await services.testProviderConnection({ providerId: 'anthropic' }, 'user');
    expect(result.success).toBe(false);
    expect(result.error).toContain('API key');
  });

  it('testProviderConnection attempts connection when API key is configured', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
      runner: async () => { // Minimal runner
      },
    });

    const requests:Array<{method:string|undefined,path:string|undefined,key:string|string[]|undefined,body:any}>=[];
    const server=createServer((request,response)=>{
      let body='';request.setEncoding('utf8');request.on('data',chunk=>{body+=chunk;});
      request.on('end',()=>{
        requests.push({method:request.method,path:request.url,key:request.headers['x-api-key'],body:JSON.parse(body)});
        response.writeHead(401,{'content-type':'application/json'});response.end(JSON.stringify({type:'error',error:{type:'authentication_error',message:'synthetic key rejected'}}));
      });
    });
    try{
      for(const key of ['XIAOK_ANTHROPIC_API_KEY','XIAOK_CLAUDE_API_KEY','ANTHROPIC_API_KEY','CLAUDE_API_KEY','ANTHROPIC_BASE_URL'])vi.stubEnv(key,undefined);
      await new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
      await services.saveModelConfig({providerId:'anthropic',apiKey:'sk-test-key',baseUrl:`http://127.0.0.1:${(server.address() as AddressInfo).port}`}, undefined, 'user');
      const result=await services.testProviderConnection({providerId:'anthropic'}, 'user');
      expect(result.success).toBeDefined();expect(result.success).toBe(false);expect(result.error).toBeDefined();expect(result.error).toContain('synthetic key rejected');
      expect(requests).toHaveLength(1);expect(requests[0]).toMatchObject({method:'POST',path:'/v1/messages',key:'sk-test-key'});
      expect(requests[0].body.model).toEqual(expect.any(String));expect(JSON.stringify(requests[0].body.messages)).toContain('ping');
      expect(requests[0].body.system).toBe('Reply with "ok" to verify connection.');
    }finally{
      try{if(server.listening)await new Promise<void>((resolve,reject)=>server.close(error=>error?reject(error):resolve()));}
      finally{vi.unstubAllEnvs();}
    }
  });

  it('resets defaultProvider when deleted provider was default', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    // Set kimi as default
    await services.saveModelConfig({
      providerId: 'kimi',
      apiKey: 'sk-kimi',
    }, undefined, 'user');

    let snapshot = await services.getModelConfig();
    expect(snapshot.defaultProvider).toBe('kimi');

    // Delete kimi
    await services.deleteProvider('kimi', { requestSource: 'user' });

    snapshot = await services.getModelConfig();
    expect(snapshot.defaultProvider).not.toBe('kimi');
    expect(snapshot.providers.find(p => p.id === 'anthropic')).toBeDefined(); // Falls back to anthropic
  });

  it('provider profiles include availableModels for all first-party providers', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    const snapshot = await services.getModelConfig();
    const providers = ['openai', 'anthropic', 'kimi', 'deepseek', 'glm', 'minimax', 'gemini'];
    for (const id of providers) {
      const profile = snapshot.providerProfiles.find(p => p.id === id);
      expect(profile, `profile for ${id} should exist`).toBeDefined();
      expect(profile!.availableModels, `${id} should have availableModels`).toBeDefined();
      expect(profile!.availableModels!.length, `${id} should have at least 1 model`).toBeGreaterThanOrEqual(1);
      // Each model should have modelId, model, label
      for (const m of profile!.availableModels!) {
        expect(m.modelId).toBeTruthy();
        expect(m.model).toBeTruthy();
        expect(m.label).toBeTruthy();
      }
    }
  });

  it('keeps protected fixture credentials bound to their original private config file',async()=>{
    const services=createDesktopServices({dataRoot:join(rootDir,'data'),kswarmService:mockKSwarmService(),now:()=>300});
    await services.saveModelConfig({providerId:'kimi',apiKey:'fixture-owner-bound-key'},undefined,'user');
    const path=join(rootDir,'config','config.json'),raw=readFileSync(path,'utf8');
    expect(raw).not.toContain('fixture-owner-bound-key');
    expect((new ProtectedJsonFile(path).read() as any).providers.kimi.apiKey).toBe('fixture-owner-bound-key');
    const foreign=join(rootDir,'other-owner','config.json');mkdirSync(join(rootDir,'other-owner'),{recursive:true});writeFileSync(foreign,raw);
    expect(()=>new ProtectedJsonFile(foreign).read()).toThrow('credential_binding_invalid');
  });

  it('stores the Jev (System One) key in the top-level systemOne block', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    const before = await services.getSystemOneConfig();
    expect(before).toEqual({
      configured: false,
      keySource: 'none',
      keyEnvVar: null,
      baseUrl: 'https://api.typesafe.ai',
      model: 'jev-latest',
      apiKeyMasked: null,
    });

    const saved = await services.saveSystemOneConfig({ apiKey: 'k-jev-desktop-1234' }, 'user');
    expect(saved).toEqual({
      configured: true,
      keySource: 'config',
      keyEnvVar: null,
      baseUrl: 'https://api.typesafe.ai',
      model: 'jev-latest',
      apiKeyMasked: expect.stringMatching(/^k-je•+1234$/),
    });
    // 明文 Key 不得离开主进程。
    expect(JSON.stringify(saved)).not.toContain('k-jev-desktop-1234');

    // 真落盘到 config.json 顶层的 systemOne，而不是 providers/models。
    const raw = JSON.parse(readFileSync(join(process.env.XIAOK_CONFIG_DIR!, 'config.json'), 'utf8')) as Record<string, unknown>;
    expect(raw.systemOne).toEqual({});
    expect(JSON.stringify(raw)).not.toContain('k-jev-desktop-1234');
    expect((new ProtectedJsonFile(join(process.env.XIAOK_CONFIG_DIR!,'config.json')).read() as any).systemOne).toEqual({apiKey:'k-jev-desktop-1234'});
    expect(Object.keys((raw.providers ?? {}) as Record<string, unknown>)).not.toContain('jev');
    expect(Object.keys((raw.models ?? {}) as Record<string, unknown>)).not.toContain('jev-latest');
    expect(raw.defaultProvider).not.toBe('jev');
    expect(raw.defaultModelId).not.toBe('jev-latest');

    const reopened = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });
    expect(await reopened.getSystemOneConfig()).toEqual(saved);
  });

  it('falls back to the env var only while no systemOne key is saved', async () => {
    process.env.XIAOK_TYPESAFE_API_KEY = 'env-jev-key-9999';
    try {
      const services = createDesktopServices({
        dataRoot: join(rootDir, 'data'),
        kswarmService: mockKSwarmService(),
        now: () => 300,
      });

      const fromEnv = await services.getSystemOneConfig();
      expect(fromEnv.configured).toBe(true);
      expect(fromEnv.keySource).toBe('env');
      expect(fromEnv.keyEnvVar).toBe('XIAOK_TYPESAFE_API_KEY');
      expect(fromEnv.apiKeyMasked).toMatch(/^env-•+9999$/);
      expect(JSON.stringify(fromEnv)).not.toContain('env-jev-key-9999');

      // 显式保存的配置优先于环境变量。
      const saved = await services.saveSystemOneConfig({ apiKey: 'k-jev-config-0001' }, 'user');
      expect(saved.keySource).toBe('config');
      expect(saved.keyEnvVar).toBeNull();

      // 清空后整块删除，回落到环境变量。
      const cleared = await services.saveSystemOneConfig({ apiKey: '' }, 'user');
      expect(cleared.keySource).toBe('env');
      const raw = JSON.parse(readFileSync(join(process.env.XIAOK_CONFIG_DIR!, 'config.json'), 'utf8')) as Record<string, unknown>;
      expect(raw.systemOne).toBeUndefined();
    } finally {
      delete process.env.XIAOK_TYPESAFE_API_KEY;
    }
  });

  it('keeps Jev out of the desktop model catalog, model list and default model', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    await services.saveSystemOneConfig({ apiKey: 'k-jev-isolation' }, 'user');
    const snapshot = await services.getModelConfig();

    expect(snapshot.providers.map((provider) => provider.id)).not.toContain('jev');
    expect(snapshot.providerProfiles.map((profile) => profile.id)).not.toContain('jev');
    expect(snapshot.models.map((model) => model.id).filter((id) => id.includes('jev'))).toEqual([]);
    expect(snapshot.defaultProvider).not.toBe('jev');
    expect(snapshot.defaultModelId).not.toBe('jev-latest');
  });

  it('projects GLM-5.3-Flash into the Desktop provider profile', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    const snapshot = await services.getModelConfig();
    const glmProfile = snapshot.providerProfiles.find(profile => profile.id === 'glm');
    const flash = glmProfile?.availableModels?.find(model => model.modelId === 'glm-5.3-flash');

    expect(flash).toMatchObject({
      model: 'glm-5.3-flash',
      label: 'GLM 5.3 Flash',
      capabilities: ['tools', 'thinking', 'image_in'],
      runtimeOptions: {
        contextLimit: 1_048_576,
        reasoningEffort: 'high',
      },
    });
  });

  it('projects the current DeepSeek Flash catalog without advertising the retired vision alias', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    const snapshot = await services.getModelConfig();
    const profile = snapshot.providerProfiles.find(candidate => candidate.id === 'deepseek');
    const flash = profile?.availableModels?.find(
      model => model.modelId === 'deepseek-flash',
    );

    expect(profile).toMatchObject({
      defaultModelId: 'deepseek-default', defaultModel: 'deepseek-flash',
      defaultModelLabel: 'DeepSeek V4.1 Flash (1214)',
    });
    expect(profile?.availableModels?.map(model => model.model)).toEqual(['deepseek-flash', 'deepseek-v4-pro']);
    expect(flash).toMatchObject({
      model: 'deepseek-flash',
      label: 'DeepSeek V4.1 Flash (1214)',
      capabilities: ['tools', 'thinking', 'image_in'],
      runtimeOptions: { contextLimit: 1_000_000 },
    });
  });

  it('shows Flash 1214 for a saved 1017 label without rewriting the Desktop model', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'), kswarmService: mockKSwarmService(), now: () => 300,
    });
    await services.saveModelConfig({
      providerId: 'deepseek', modelName: 'deepseek-flash', label: 'DeepSeek V4.1 Flash (1017)',
    }, undefined, 'user');
    const snapshot = await services.getModelConfig();
    expect(snapshot.models.find(model => model.isDefault)).toMatchObject({
      model: 'deepseek-flash', label: 'DeepSeek V4.1 Flash (1214)',
      capabilities: ['tools', 'thinking', 'image_in'], runtimeOptions: { contextLimit: 1_000_000 },
    });
    expect((await loadConfig()).models[snapshot.defaultModelId].label).toBe('DeepSeek V4.1 Flash (1017)');
  });

  it('projects retired DeepSeek Flash entries without changing stored models or proxy names', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'), kswarmService: mockKSwarmService(), now: () => 300,
    });
    for (const modelName of ['deepseek-v4-flash', 'deepseek-v4-flash-vision-exp', 'deepseek-v4.1-flash-expires-on-0910']) {
      const snapshot = await services.saveModelConfig({ providerId: 'deepseek', modelName }, undefined, 'user');
      expect(snapshot.models.find(m => m.id === snapshot.defaultModelId)).toMatchObject({
        model: 'deepseek-flash', label: 'DeepSeek V4.1 Flash (1214)',
        capabilities: ['tools', 'thinking', 'image_in'], runtimeOptions: { contextLimit: 1_000_000 },
      });
      expect((await loadConfig()).models[snapshot.defaultModelId].model).toBe(modelName);
    }
    const proxy = await services.saveModelConfig({
      providerId: 'deepseek', modelName: 'deepseek-v4-flash', baseUrl: 'https://proxy.example/v1',
    }, undefined, 'user');
    expect(proxy.models.find(m => m.isDefault)?.model).toBe('deepseek-v4-flash');
  });

  it('provider profiles include baseUrl for all first-party providers', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    const snapshot = await services.getModelConfig();
    const expectedUrls: Record<string, string> = {
      openai: 'https://api.openai.com/v1',
      anthropic: 'https://api.anthropic.com',
      kimi: 'https://api.kimi.com/coding/v1',
      deepseek: 'https://api.deepseek.com/v1',
      glm: 'https://open.bigmodel.cn/api/paas/v4',
      minimax: 'https://api.minimax.io/v1',
      gemini: 'https://generativelanguage.googleapis.com/v1beta/openai',
    };

    for (const [id, expectedUrl] of Object.entries(expectedUrls)) {
      const profile = snapshot.providerProfiles.find(p => p.id === id);
      expect(profile, `profile for ${id}`).toBeDefined();
      expect(profile!.baseUrl).toBe(expectedUrl);
    }
  });

  it('adding a first-party provider sets default baseUrl from registry', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    const snapshot = await services.saveModelConfig({
      providerId: 'deepseek',
      apiKey: 'sk-ds-test',
    }, undefined, 'user');

    const dsProvider = snapshot.providers.find(p => p.id === 'deepseek');
    expect(dsProvider).toBeDefined();
    expect(dsProvider!.baseUrl).toBe('https://api.deepseek.com/v1');
    expect(dsProvider!.protocol).toBe('openai_legacy');
    expect(dsProvider!.apiKeyConfigured).toBe(true);
  });

  it('lists available models for all first-party providers with models', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    const providersWithModels = ['openai', 'anthropic', 'kimi', 'deepseek', 'glm', 'minimax', 'gemini'];
    for (const id of providersWithModels) {
      const models = await services.listAvailableModelsForProvider(id);
      expect(models.length, `${id} should have available models`).toBeGreaterThanOrEqual(1);
      for (const m of models) {
        expect(m.modelId).toBeTruthy();
        expect(m.model).toBeTruthy();
        expect(m.label).toBeTruthy();
      }
    }
  });

  // ===== Channel API Tests (shared config.json) =====

  it('returns empty channels when config has no channels', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    const channels = await services.listChannels();
    expect(channels).toEqual([]);
  });

  it('reads channels from config.json', async () => {
    // Write config with channels first
    const configDir = join(rootDir, 'config');
    mkdirSync(configDir, { recursive: true });
    writeFileSync(join(configDir, 'config.json'), JSON.stringify({
      schemaVersion: 2,
      defaultProvider: 'anthropic',
      defaultModelId: 'anthropic-default',
      providers: { anthropic: { type: 'first_party', protocol: 'anthropic' } },
      models: { 'anthropic-default': { provider: 'anthropic', model: 'claude-opus-4-6', label: 'Opus' } },
      channels: {
        yzj: { sendMsgUrl: 'https://example.com/webhook', inboundMode: 'websocket' },
      },
    }));

    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    const channels = await services.listChannels();
    expect(channels).toHaveLength(1);
    expect(channels[0].id).toBe('yzj');
    expect(channels[0].type).toBe('yzj');
    expect(channels[0].webhookUrl).toBe('https://example.com/webhook');
  });

  it('creates a channel and persists to config.json', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    const channel = await services.createChannel({ type: 'discord', name: 'My Discord', webhookUrl: 'https://discord.com/api/webhooks/...' }, 'user');
    expect(channel.id).toBe('discord');
    expect(channel.type).toBe('discord');
    expect(channel.name).toBe('My Discord');
    expect(channel.enabled).toBe(true);

    // Verify it's in config.json
    const configPath = join(rootDir, 'config', 'config.json');
    expect(existsSync(configPath)).toBe(true);
    const config = JSON.parse(readFileSync(configPath, 'utf-8'));
    expect(config.channels.discord).toBeDefined();
  });

  it('updates an existing channel', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    // First create
    await services.createChannel({ type: 'telegram', name: 'Old Name' }, 'user');

    // Then update
    const updated = await services.updateChannel('telegram', { name: 'New Name', webhookUrl: 'https://api.telegram.org/bot123' }, 'user');
    expect(updated.name).toBe('New Name');
    expect(updated.webhookUrl).toBe('https://api.telegram.org/bot123');
  });

  it('throws on updating non-existent channel', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    await expect(services.updateChannel('nonexistent', { name: 'test' }, 'user')).rejects.toThrow('not found');
  });

  it('deletes a channel from config.json', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    await services.createChannel({ type: 'feishu', name: 'Feishu' }, 'user');
    let channels = await services.listChannels();
    expect(channels.find(c => c.id === 'feishu')).toBeDefined();

    await services.deleteChannel('feishu', 'user');
    channels = await services.listChannels();
    expect(channels.find(c => c.id === 'feishu')).toBeUndefined();
  });

  // ===== MCP API Tests =====

  it('returns empty MCP installs initially', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    const installs = await services.listMCPInstalls();
    expect(installs).toEqual([]);
  });

  it('creates an MCP install and persists to file', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    const install = await services.createMCPInstall({
      name: 'Playwright',
      source: 'npm',
      command: '@anthropic/mcp-playwright',
    }, 'user');

    expect(install.id).toBeDefined();
    expect(install.name).toBe('Playwright');
    expect(install.source).toBe('npm');
    expect(install.enabled).toBe(true);

    // Verify file
    const mcpPath = join(rootDir, 'data', 'mcp-installs.json');
    expect(existsSync(mcpPath)).toBe(true);
    const saved = JSON.parse(readFileSync(mcpPath, 'utf-8'));
    expect(saved).toHaveLength(1);
    expect(saved[0].name).toBe('Playwright');
  });

  it('updates an MCP install', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    const created = await services.createMCPInstall({
      name: 'Brave Search',
      source: 'npm',
      command: '@anthropic/mcp-brave-search',
    }, 'user');

    const updated = await services.updateMCPInstall(created.id, { enabled: false }, 'user');
    expect(updated.enabled).toBe(false);
  });

  it('throws on updating non-existent MCP install', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    await expect(services.updateMCPInstall('nonexistent', { enabled: false }, 'user')).rejects.toThrow('not found');
  });

  it('deletes an MCP install', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    const created = await services.createMCPInstall({ name: 'Test MCP', source: 'npm', command: 'test' }, 'user');
    await services.deleteMCPInstall(created.id, 'user');

    const installs = await services.listMCPInstalls();
    expect(installs).toHaveLength(0);
  });

  it('supports multiple MCP installs with distinct IDs', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
    });

    const install1 = await services.createMCPInstall({ name: 'MCP1', source: 'npm', command: 'cmd1' }, 'user');
    const install2 = await services.createMCPInstall({ name: 'MCP2', source: 'github', command: 'cmd2' }, 'user');

    expect(install1.id).not.toBe(install2.id);
    expect(install1.source).toBe('npm');
    expect(install2.source).toBe('github');

    const installs = await services.listMCPInstalls();
    expect(installs).toHaveLength(2);
  });

  it('enqueues a durable initial plan bootstrap job and returns before planning finishes', async () => {
    const original=await openOriginalProjectService('proj-bootstrap');
    const requests: Array<{ path: string; init?: RequestInit; body: Record<string, unknown> }> = [];
    let releasePlanner!: () => void;
    const plannerCanFinish = new Promise<void>((resolve) => {
      releasePlanner = resolve;
    });
    const kswarmService: KSwarmService = {
      ...original.kswarmService,
      request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        const body = init?.body ? JSON.parse(String(init.body)) : {};
        requests.push({ path, init, body });
        if (path === '/agents') {
          return new Response(JSON.stringify({
            agents: [
              { id: 'xiaok-po', name: 'PO-Agent', runtimeType: 'xiaok', roles: ['project_owner'], status: 'idle' },
              { id: 'xiaok-worker', name: 'Worker-Agent', runtimeType: 'xiaok', roles: ['worker'], status: 'idle' },
            ],
          }));
        }
        if (path === '/projects') {
          return new Response(JSON.stringify({
            ok: true,
            project: { id: 'proj-bootstrap', name: '海外AI产品五月动态分析', status: 'created', createdAt: 123 },
          }), { status: 201 });
        }
        if (path === '/projects/proj-bootstrap/plan') {
          return new Response(JSON.stringify({ ok: true, plan: { version: 1 } }));
        }
        if (path === '/projects/proj-bootstrap/tasks') {
          return new Response(JSON.stringify({ ok: true, taskIds: ['item-1'] }));
        }
        if (path === '/projects/proj-bootstrap/activate-and-start') {
          return new Response(JSON.stringify({
            ok: true,
            phase: 'dispatch_started',
            dispatch: { ok: true, dispatched: ['item-1'] },
          }));
        }
        return new Response(JSON.stringify({ error: 'unexpected' }), { status: 500 });
      },
    };
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService,
      now: () => 300,
      runner: async ({ sessionId, emitRuntimeEvent }) => {
        await plannerCanFinish;
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: JSON.stringify({
            analysis: '需要覆盖主要海外 AI 公司动态并形成报告。',
            successCriteria: ['完成有来源的分析报告'],
            phases: [{
              id: 'phase-1',
              name: '研究与交付',
              items: [{
                id: 'item-1',
                title: '完成五月 AI 产品动态分析报告',
                brief: '按公司和产品线整理五月动态，包含时间线、特性、影响评估和来源。',
                assignedAgent: 'xiaok-worker',
                dependencies: [],
                acceptanceCriteria: '报告覆盖用户指定公司，并列出来源和信息缺口。',
                requiredOutputs: ['report_html'],
              }],
            }],
          }),
        });
      },
    });
    original.bind(services);

    // The project itself is now created through the trusted user Room-first
    // path after the agent's proposal-only tool (design §9.3); this test
    // drives the planning bootstrap directly from the semantic service.
    const executePromise = Promise.resolve(services.startProjectPlanning({
      projectId: 'proj-bootstrap',
      projectName: '海外AI产品五月动态分析',
      goal: '完成2026年5月国外主要AI产品动态分析',
      requirements: '覆盖OpenAI、Google、Anthropic、Meta、Microsoft，包含来源。',
      planningGuidance: '',
      poAgent: 'xiaok-po',
      members: ['xiaok-worker'],
      startPolicy: 'activate_and_dispatch_after_plan',
    }, 'user')).then(value=>JSON.stringify(value));

    const immediateResult = await Promise.race([
      executePromise.then((value) => ({ kind: 'returned' as const, value })),
      new Promise<{ kind: 'blocked' }>((resolve) => setTimeout(() => resolve({ kind: 'blocked' }), 25)),
    ]);
    if (immediateResult.kind === 'blocked') {
      releasePlanner();
      await executePromise;
    }

    expect(immediateResult.kind).toBe('returned');
    const result = JSON.parse(immediateResult.kind === 'returned' ? immediateResult.value : '{}');

    expect(result).toMatchObject({ ok: true, status: 'queued' });

    const jobsFile = join(rootDir, 'data', 'kswarm-initial-plan-bootstrap-jobs.json');
    expect(existsSync(jobsFile)).toBe(true);
    const jobsData = JSON.parse(readFileSync(jobsFile, 'utf8'));
    expect(jobsData.jobs).toContainEqual(expect.objectContaining({
      projectId: 'proj-bootstrap',
      status: expect.stringMatching(/^(pending|running)$/),
      attempts: 0,
    }));

    releasePlanner();
    await waitFor(() => requests.some(request => request.path === '/projects/proj-bootstrap/plan'));
    await waitFor(() => requests.some(request => request.path === '/projects/proj-bootstrap/tasks'));
    await waitFor(() => requests.some(request => request.path === '/projects/proj-bootstrap/activate-and-start'));

    expect(requests.map(request => request.path)).toEqual([
      '/projects/proj-bootstrap/plan',
      '/projects/proj-bootstrap/tasks',
      '/projects/proj-bootstrap/activate-and-start',
    ]);
    expect(requests.find(request => request.path === '/projects/proj-bootstrap/plan')?.body).toMatchObject({
      fromAgent: 'xiaok-po',
      plan: expect.objectContaining({
        analysis: '需要覆盖主要海外 AI 公司动态并形成报告。',
      }),
    });
    expect(requests.find(request => request.path === '/projects/proj-bootstrap/tasks')?.body).toMatchObject({
      fromAgent: 'xiaok-po',
      tasks: [expect.objectContaining({
        id: 'item-1',
        title: '完成五月 AI 产品动态分析报告',
        assignedAgent: 'xiaok-worker',
      })],
    });
    const activateRequest = requests.find(request => request.path === '/projects/proj-bootstrap/activate-and-start');
    expect((activateRequest?.init?.headers instanceof Headers ? activateRequest.init.headers.get('x-kswarm-mutation-token') : undefined)===original.kswarmService.getDesktopMutationToken()).toBe(true);
    expect(activateRequest?.body).toMatchObject({
      fromAgent: 'xiaok-po',
      startPolicy: 'activate_and_dispatch_after_plan',
      idempotencyKey: 'initial-plan-bootstrap:proj-bootstrap:activate_and_dispatch_after_plan',
    });
  });

  it('records initial plan bootstrap failure for retry without failing the create_project card', async () => {
    const original=await openOriginalProjectService('proj-no-plan');
    const kswarmService: KSwarmService = {
      ...original.kswarmService,
      request: async (path: string) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        if (path === '/agents') {
          return new Response(JSON.stringify({
            agents: [
              { id: 'xiaok-po', name: 'PO-Agent', runtimeType: 'xiaok', roles: ['project_owner'], status: 'idle' },
              { id: 'xiaok-worker', name: 'Worker-Agent', runtimeType: 'xiaok', roles: ['worker'], status: 'idle' },
            ],
          }));
        }
        if (path === '/projects') {
          return new Response(JSON.stringify({
            ok: true,
            project: { id: 'proj-no-plan', name: 'No Plan', status: 'created', createdAt: 123 },
          }), { status: 201 });
        }
        return new Response(JSON.stringify({ error: 'unexpected' }), { status: 500 });
      },
    };
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService,
      now: () => 300,
      runner: async () => {
        throw new Error('planner runtime unavailable');
      },
    });
    original.bind(services);

    const result = await services.startProjectPlanning({
      projectId: 'proj-no-plan',
      projectName: 'No Plan',
      goal: 'Create project but fail planning',
      requirements: '',
      planningGuidance: '',
      poAgent: 'xiaok-po',
      members: [],
      startPolicy: 'auto_activate_after_plan',
    }, 'user');

    expect(result).toMatchObject({ ok: true, status: 'queued' });
    await waitFor(() => {
      const jobsFile = join(rootDir, 'data', 'kswarm-initial-plan-bootstrap-jobs.json');
      if (!existsSync(jobsFile)) return false;
      const jobsData = JSON.parse(readFileSync(jobsFile, 'utf8'));
      const job = jobsData.jobs.find((item: { projectId?: string }) => item.projectId === 'proj-no-plan');
      return job?.status === 'pending'
        && job?.attempts === 1
        && /(planner runtime unavailable|desktop_task_failed)/.test(job?.lastError || '');
    }, 3000);
  });

  it('recovers pending initial plan bootstrap jobs on desktop service startup', async () => {
    const original=await openOriginalProjectService('proj-recover');
    const dataRoot = join(rootDir, 'data');
    mkdirSync(dataRoot, { recursive: true });
    new JsonKSwarmInitialPlanBootstrapStore(dataRoot).upsertPending({projectId:'proj-recover',projectName:'Recover Me',goal:'Recover pending planning job',requirements:'',planningGuidance:'',poAgent:'xiaok-po',members:['xiaok-worker']},1);

    const requests: Array<{ path: string; body?: Record<string, unknown> }> = [];
    const kswarmService: KSwarmService = {
      ...original.kswarmService,
      request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        requests.push({
          path,
          body: init?.body ? JSON.parse(String(init.body)) : undefined,
        });
        if (path === '/projects/proj-recover/plan') {
          return new Response(JSON.stringify({ ok: true, plan: { version: 1 } }));
        }
        if (path === '/projects/proj-recover/tasks') {
          return new Response(JSON.stringify({ ok: true, taskIds: ['item-1'] }));
        }
        if (path === '/projects/proj-recover/activate-and-start') {
          return new Response(JSON.stringify({
            ok: true,
            phase: 'dispatch_started',
            dispatch: { ok: true, dispatched: ['item-1'] },
          }));
        }
        return new Response(JSON.stringify({ error: 'unexpected' }), { status: 500 });
      },
    };

    const services = createDesktopServices({
      dataRoot,
      kswarmService,
      now: () => 300,
      runner: async ({ sessionId, emitRuntimeEvent }) => {
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: JSON.stringify({
            analysis: 'Recovered planning job.',
            phases: [{
              id: 'phase-1',
              name: '恢复规划',
              items: [{
                id: 'item-1',
                title: '恢复后生成任务',
                assignedAgent: 'xiaok-worker',
                dependencies: [],
              }],
            }],
          }),
        });
      },
    });
    original.bind(services);

    await waitFor(() => requests.some(request => request.path === '/projects/proj-recover/plan'));
    await waitFor(() => requests.some(request => request.path === '/projects/proj-recover/tasks'));
    await waitFor(() => requests.some(request => request.path === '/projects/proj-recover/activate-and-start'));

    const jobsData = JSON.parse(readFileSync(join(dataRoot, 'kswarm-initial-plan-bootstrap-jobs.json'), 'utf8'));
    expect(jobsData.jobs).toContainEqual(expect.objectContaining({
      projectId: 'proj-recover',
      status: 'succeeded',
    }));
  });

  it('keeps a schema-less legacy bootstrap job unverified at the actual Main startup',async()=>{
    const dataRoot=join(rootDir,'data');mkdirSync(dataRoot,{recursive:true});
    const path=join(dataRoot,'kswarm-initial-plan-bootstrap-jobs.json');
    writeFileSync(path,JSON.stringify({jobs:[{id:'legacy-recovery',projectId:'legacy-recovery',projectName:'Legacy',goal:'Retain original launch state',requirements:'',planningGuidance:'',poAgent:'xiaok-po',members:[],status:'pending',attempts:0,maxAttempts:3,nextAttemptAt:1,createdAt:1,updatedAt:1}]}));
    const manager=mockKSwarmService(),request=vi.spyOn(manager,'request'),runner=vi.fn(async()=>{});
    const services=createDesktopServices({dataRoot,kswarmService:manager,runner,now:()=>300});
    try{
      expect(new JsonKSwarmInitialPlanBootstrapStore(dataRoot).list()).toMatchObject([{projectId:'legacy-recovery',status:'legacy_unverified',legacyImport:true}]);
      await services.disposeMultiAgent();expect(runner).not.toHaveBeenCalled();expect(request).not.toHaveBeenCalled();
    }finally{await services.closeTaskSourceWritersForMigration();await services.disposeMultiAgent();}
  });

  it('keeps the bootstrap job pending when the dispatch phase fails', async () => {
    const original=await openOriginalProjectService('proj-dispatch-fail');
    const requests: Array<{ path: string }> = [];
    const kswarmService: KSwarmService = {
      ...original.kswarmService,
      request: async (path: string) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        requests.push({ path });
        if (path === '/agents') {
          return new Response(JSON.stringify({
            agents: [
              { id: 'xiaok-po', name: 'PO-Agent', runtimeType: 'xiaok', roles: ['project_owner'], status: 'idle' },
              { id: 'xiaok-worker', name: 'Worker-Agent', runtimeType: 'xiaok', roles: ['worker'], status: 'idle' },
            ],
          }));
        }
        if (path === '/projects') {
          return new Response(JSON.stringify({
            ok: true,
            project: { id: 'proj-dispatch-fail', name: 'Dispatch Fail', status: 'created', createdAt: 123 },
          }), { status: 201 });
        }
        if (path === '/projects/proj-dispatch-fail/plan') {
          return new Response(JSON.stringify({ ok: true, plan: { version: 1 } }));
        }
        if (path === '/projects/proj-dispatch-fail/tasks') {
          return new Response(JSON.stringify({ ok: true, taskIds: ['item-1'] }));
        }
        if (path === '/projects/proj-dispatch-fail/activate-and-start') {
          return new Response(JSON.stringify({ ok: false, error: 'dispatch_unavailable' }), { status: 200 });
        }
        return new Response(JSON.stringify({ error: 'unexpected' }), { status: 500 });
      },
    };
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService,
      now: () => 300,
      runner: async ({ sessionId, emitRuntimeEvent }) => {
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: JSON.stringify({
            analysis: 'Plan ok but dispatch will fail.',
            phases: [{
              id: 'phase-1',
              name: '交付',
              items: [{
                id: 'item-1',
                title: '任务一',
                assignedAgent: 'xiaok-worker',
                dependencies: [],
              }],
            }],
          }),
        });
      },
    });
    original.bind(services);

    const result = await services.startProjectPlanning({
      projectId: 'proj-dispatch-fail',
      projectName: 'Dispatch Fail',
      goal: 'Plan succeeds but dispatch fails',
      requirements: '',
      planningGuidance: '',
      poAgent: 'xiaok-po',
      members: [],
      startPolicy: 'activate_and_dispatch_after_plan',
    }, 'user');
    expect(result).toMatchObject({ ok: true, status: 'queued' });

    await waitFor(() => requests.some(request => request.path === '/projects/proj-dispatch-fail/activate-and-start'));
    await waitFor(() => {
      const jobsFile = join(rootDir, 'data', 'kswarm-initial-plan-bootstrap-jobs.json');
      if (!existsSync(jobsFile)) return false;
      const jobsData = JSON.parse(readFileSync(jobsFile, 'utf8'));
      const job = jobsData.jobs.find((item: { projectId?: string }) => item.projectId === 'proj-dispatch-fail');
      return job?.status === 'pending'
        && job?.attempts === 1
        && /dispatch_unavailable/.test(job?.lastError || '');
    }, 3000);
  });

  it('treats plan_already_exists as non-fatal and still runs tasks and dispatch', async () => {
    const original=await openOriginalProjectService('proj-replan');
    const requests: Array<{ path: string }> = [];
    const kswarmService: KSwarmService = {
      ...original.kswarmService,
      request: async (path: string) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        requests.push({ path });
        if (path === '/agents') {
          return new Response(JSON.stringify({
            agents: [
              { id: 'xiaok-po', name: 'PO-Agent', runtimeType: 'xiaok', roles: ['project_owner'], status: 'idle' },
              { id: 'xiaok-worker', name: 'Worker-Agent', runtimeType: 'xiaok', roles: ['worker'], status: 'idle' },
            ],
          }));
        }
        if (path === '/projects') {
          return new Response(JSON.stringify({
            ok: true,
            project: { id: 'proj-replan', name: 'Replan', status: 'created', createdAt: 123 },
          }), { status: 201 });
        }
        if (path === '/projects/proj-replan/plan') {
          return new Response(JSON.stringify({ ok: false, error: 'plan_already_exists' }), { status: 200 });
        }
        if (path === '/projects/proj-replan/tasks') {
          return new Response(JSON.stringify({ ok: true, taskIds: ['item-1'] }));
        }
        if (path === '/projects/proj-replan/activate-and-start') {
          return new Response(JSON.stringify({
            ok: true,
            phase: 'dispatch_started',
            dispatch: { ok: true, dispatched: ['item-1'] },
          }));
        }
        return new Response(JSON.stringify({ error: 'unexpected' }), { status: 500 });
      },
    };
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService,
      now: () => 300,
      runner: async ({ sessionId, emitRuntimeEvent }) => {
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_1',
          intentId: 'intent_1',
          stepId: 'step_1',
          note: JSON.stringify({
            analysis: 'Plan already exists, continue to tasks.',
            phases: [{
              id: 'phase-1',
              name: '交付',
              items: [{
                id: 'item-1',
                title: '任务一',
                assignedAgent: 'xiaok-worker',
                dependencies: [],
              }],
            }],
          }),
        });
      },
    });
    original.bind(services);

    const result = await services.startProjectPlanning({
      projectId: 'proj-replan',
      projectName: 'Replan',
      goal: 'Plan already exists path',
      requirements: '',
      planningGuidance: '',
      poAgent: 'xiaok-po',
      members: [],
      startPolicy: 'activate_and_dispatch_after_plan',
    }, 'user');
    expect(result).toMatchObject({ ok: true, status: 'queued' });

    await waitFor(() => requests.some(request => request.path === '/projects/proj-replan/activate-and-start'));
    await waitFor(() => {
      const jobsFile = join(rootDir, 'data', 'kswarm-initial-plan-bootstrap-jobs.json');
      if (!existsSync(jobsFile)) return false;
      const jobsData = JSON.parse(readFileSync(jobsFile, 'utf8'));
      const job = jobsData.jobs.find((item: { projectId?: string }) => item.projectId === 'proj-replan');
      return job?.status === 'succeeded';
    }, 3000);
    expect(requests.some(request => request.path === '/projects/proj-replan/tasks')).toBe(true);
    expect(requests.some(request => request.path === '/projects/proj-replan/activate-and-start')).toBe(true);
  });

  it('forwards workFolder from the chat create_project tool to kswarm', async () => {
    const requests: Array<{ path: string; init?: RequestInit }> = [];
    const kswarmService: KSwarmService = {
      ...mockKSwarmService(),
      request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        requests.push({ path, init });
        if (path === '/agents') {
          return new Response(JSON.stringify({
            agents: [
              { id: 'po-agent', name: 'PO', roles: ['project_owner'], status: 'idle' },
              { id: 'worker-agent', name: 'Worker', roles: ['worker'], status: 'idle' },
            ],
          }));
        }
        if (path === '/projects') {
          return new Response(JSON.stringify({
            ok: true,
            project: { id: 'proj-1', name: 'Demo', status: 'created', createdAt: 123 },
          }));
        }
        return new Response(JSON.stringify({ error: 'unexpected' }), { status: 500 });
      },
    };

    const tool = createKSwarmCreateProjectTool(kswarmService);
    const result = await tool.execute({
      name: 'Demo',
      goal: 'Ship a report',
      workFolder: '  /tmp/kswarm-demo  ',
    });

    const parsed = JSON.parse(result);
    expect(parsed).toMatchObject({ ok: true, proposal: { kind: 'project_proposal' } });
    expect(parsed.proposal).toMatchObject({
      name: 'Demo',
      goal: 'Ship a report',
      poAgent: 'po-agent',
      members: ['worker-agent'],
      workFolder: '/tmp/kswarm-demo',
    });
    expect(requests.filter(request => (request.init?.method ?? 'GET').toUpperCase() !== 'GET')).toEqual([]);
  });

  it('maps explicit workflow execution mode from chat create_project tool to kswarm workflow_preferred mode', async () => {
    const requests: Array<{ path: string; init?: RequestInit }> = [];
    const kswarmService: KSwarmService = {
      ...mockKSwarmService(),
      request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        requests.push({ path, init });
        if (path === '/agents') {
          return new Response(JSON.stringify({
            agents: [
              { id: 'po-agent', name: 'PO', roles: ['project_owner'], status: 'idle' },
              { id: 'worker-agent', name: 'Worker', roles: ['worker'], status: 'idle' },
            ],
          }));
        }
        if (path === '/projects') {
          return new Response(JSON.stringify({
            ok: true,
            project: { id: 'proj-workflow', name: 'Workflow Demo', status: 'planning', createdAt: 123 },
          }));
        }
        return new Response(JSON.stringify({ error: 'unexpected' }), { status: 500 });
      },
    };

    const tool = createKSwarmCreateProjectTool(kswarmService);
    const result = JSON.parse(await tool.execute({
      name: 'Workflow Demo',
      goal: '用动态工作流生成分析报告',
      requirements: '两个智能体并行调研，最终输出 HTML 报告',
      executionMode: 'workflow',
    }));

    expect(result).toMatchObject({
      ok: true,
      proposal: {
        kind: 'project_proposal',
        name: 'Workflow Demo',
        executionMode: 'workflow_preferred',
      },
    });
  });

  it('infers workflow_preferred mode from real workflow wording when create_project omits executionMode', async () => {
    const requests: Array<{ path: string; init?: RequestInit }> = [];
    const kswarmService: KSwarmService = {
      ...mockKSwarmService(),
      request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        requests.push({ path, init });
        if (path === '/agents') {
          return new Response(JSON.stringify({
            agents: [
              { id: 'po-agent', name: 'PO', roles: ['project_owner'], status: 'idle' },
              { id: 'worker-agent', name: 'Worker', roles: ['worker'], status: 'idle' },
            ],
          }));
        }
        if (path === '/projects') {
          return new Response(JSON.stringify({
            ok: true,
            project: { id: 'proj-inferred-workflow', name: 'Workflow Smoke', status: 'created', createdAt: 123 },
          }));
        }
        return new Response(JSON.stringify({ error: 'unexpected' }), { status: 500 });
      },
    };

    const tool = createKSwarmCreateProjectTool(kswarmService);
    const result = JSON.parse(await tool.execute({
      name: 'dynamic workflow smoke 2026-06-02',
      goal: '创建项目，用workflow方式让2个智能体并行完成动态工作流 smoke 验证报告',
      requirements: '最终生成 HTML 报告',
    }));

    expect(result).toMatchObject({
      ok: true,
      proposal: {
        kind: 'project_proposal',
        name: 'dynamic workflow smoke 2026-06-02',
        executionMode: 'workflow_preferred',
      },
    });
  });

  it('uses a stable scoped clientRequestKey so repeated create_project tool calls reuse the same project', async () => {
    const requests: Array<{ path: string; init?: RequestInit; body?: Record<string, unknown> }> = [];
    const createdProjects: Array<{ id: string; name: string; status: string; createdAt: number; clientRequestKey?: string }> = [];
    const kswarmService: KSwarmService = {
      ...mockKSwarmService(),
      request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        const body = init?.body ? JSON.parse(String(init.body)) : undefined;
        requests.push({ path, init, body });
        if (path === '/agents') {
          return new Response(JSON.stringify({
            agents: [
              { id: 'po-agent', name: 'PO', roles: ['project_owner'], status: 'idle' },
              { id: 'worker-agent', name: 'Worker', roles: ['worker'], status: 'idle' },
            ],
          }));
        }
        if (path === '/projects') {
          const existing = createdProjects.find(project => project.clientRequestKey === body?.clientRequestKey);
          if (existing) {
            return new Response(JSON.stringify({ ok: true, project: existing, reused: true }));
          }
          const project = {
            id: `proj-${createdProjects.length + 1}`,
            name: String(body?.name || ''),
            status: 'planning',
            createdAt: 100 + createdProjects.length,
            clientRequestKey: typeof body?.clientRequestKey === 'string' ? body.clientRequestKey : undefined,
          };
          createdProjects.push(project);
          return new Response(JSON.stringify({ ok: true, project }), { status: 201 });
        }
        return new Response(JSON.stringify({ error: 'unexpected' }), { status: 500 });
      },
    };

    const tool = createKSwarmCreateProjectTool(kswarmService);
    const input = {
      _xiaokRequestScope: 'task-session:same-task',
      name: '欢迎页固定项目',
      goal: '让 2 个智能体完成分析',
      requirements: '输出报告',
    };

    const first = JSON.parse(await tool.execute(input));
    const second = JSON.parse(await tool.execute(input));

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(createdProjects).toHaveLength(0);
    // proposal-only: repeated proposals assemble the same stable key that
    // the Room-first create will deduplicate on
    expect(first.proposal.clientRequestKey).toEqual(second.proposal.clientRequestKey);
    expect(first.proposal).not.toHaveProperty('reuseExistingLiveProject');
  });

  it('injects the runtime session id as create_project request scope', () => {
    expect(attachRuntimeToolRequestScope('create_project', {
      name: '欢迎页固定项目',
      goal: '让 2 个智能体完成分析',
    }, 'session-123')).toMatchObject({
      name: '欢迎页固定项目',
      goal: '让 2 个智能体完成分析',
      _xiaokRequestScope: 'task-session:session-123',
    });

    expect(attachRuntimeToolRequestScope('read', { file_path: '/tmp/a.md' }, 'session-123')).toEqual({
      file_path: '/tmp/a.md',
    });
  });

  it('preserves user goal and requirements while forwarding renderer planning guidance', async () => {
    const requests: Array<{ path: string; init?: RequestInit }> = [];
    const kswarmService: KSwarmService = {
      ...mockKSwarmService(),
      request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        requests.push({ path, init });
        if (path === '/agents') {
          return new Response(JSON.stringify({
            agents: [
              { id: 'po-agent', name: 'PO', roles: ['project_owner'], status: 'idle' },
              { id: 'worker-agent', name: 'Worker', roles: ['worker'], status: 'idle' },
            ],
          }));
        }
        if (path === '/projects') {
          return new Response(JSON.stringify({
            ok: true,
            project: { id: 'proj-report', name: 'OpenAI本月分析', status: 'created', createdAt: 123 },
          }));
        }
        return new Response(JSON.stringify({ error: 'unexpected' }), { status: 500 });
      },
    };

    const tool = createKSwarmCreateProjectTool(kswarmService);
    // proposal-only boundary wording (design §9.3); renderer planning guidance
    // now lives in the assembled proposal payload below
    expect(tool.definition.description).toMatch(/严禁直接创建正式项目/);
    expect(tool.definition.description).not.toMatch(/必须调用|应该调用/);

    const raw = await tool.execute({
      name: 'OpenAI本月分析',
      goal: '输出OpenAI本月分析报告',
      requirements: '使用中文，保留来源。',
    });
    const body = JSON.parse(raw).proposal;
    expect(body.goal).toBe('输出OpenAI本月分析报告');
    expect(body.requirements).toBe('使用中文，保留来源。');
    expect(body.planningGuidance).toMatch(/report renderer/i);
    expect(body.planningGuidance).toMatch(/HTML/);
    expect(body.planningGuidance).not.toContain('Markdown 报告');
  });

  it('adds visual PDF export guidance for PDF report projects', async () => {
    const requests: Array<{ path: string; init?: RequestInit }> = [];
    const kswarmService: KSwarmService = {
      ...mockKSwarmService(),
      request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        requests.push({ path, init });
        if (path === '/agents') {
          return new Response(JSON.stringify({
            agents: [
              { id: 'po-agent', name: 'PO', roles: ['project_owner'], status: 'idle' },
              { id: 'worker-agent', name: 'Worker', roles: ['worker'], status: 'idle' },
            ],
          }));
        }
        if (path === '/projects') {
          return new Response(JSON.stringify({
            ok: true,
            project: { id: 'proj-pdf-report', name: 'PDF Report', status: 'created', createdAt: 123 },
          }));
        }
        return new Response(JSON.stringify({ error: 'unexpected' }), { status: 500 });
      },
    };

    const tool = createKSwarmCreateProjectTool(kswarmService);
    const raw = await tool.execute({
      name: 'PDF Report',
      goal: '输出 PDF 报告',
      requirements: '先做分析，再交付 PDF 文件。',
    });

    const body = JSON.parse(raw).proposal;
    expect(body.planningGuidance).toMatch(/report renderer/i);
    expect(body.planningGuidance).toContain('浏览器打印/print-to-pdf');
    expect(body.planningGuidance).toContain('不要用 make-pdf');
  });

  it('adds report renderer guidance for high-level analysis projects without mutating user fields', async () => {
    const requests: Array<{ path: string; init?: RequestInit }> = [];
    const kswarmService: KSwarmService = {
      ...mockKSwarmService(),
      request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        requests.push({ path, init });
        if (path === '/agents') {
          return new Response(JSON.stringify({
            agents: [
              { id: 'po-agent', name: 'PO', roles: ['project_owner'], status: 'idle' },
              { id: 'worker-agent', name: 'Worker', roles: ['worker'], status: 'idle' },
            ],
          }));
        }
        if (path === '/projects') {
          return new Response(JSON.stringify({
            ok: true,
            project: { id: 'proj-analysis', name: '金蝶AI产品分析', status: 'created', createdAt: 123 },
          }));
        }
        return new Response(JSON.stringify({ error: 'unexpected' }), { status: 500 });
      },
    };

    const tool = createKSwarmCreateProjectTool(kswarmService);
    const raw = await tool.execute({
      name: '金蝶AI产品分析',
      goal: '金蝶今年AI产品分析',
      requirements: '要进行2轮分析，是提供给研发高层看的内容，要有高度',
    });

    const body = JSON.parse(raw).proposal;
    expect(body.goal).toBe('金蝶今年AI产品分析');
    expect(body.requirements).toBe('要进行2轮分析，是提供给研发高层看的内容，要有高度');
    expect(body.planningGuidance).toMatch(/report renderer/i);
    expect(body.planningGuidance).toMatch(/HTML/);
    expect(body.planningGuidance).not.toContain('金蝶今年AI产品分析');
    expect(body.planningGuidance).not.toContain('要进行2轮分析，是提供给研发高层看的内容，要有高度');
  });

  it('keeps explicit output format details in planningGuidance without rewriting create_project tool fields', async () => {
    const requests: Array<{ path: string; init?: RequestInit }> = [];
    const kswarmService: KSwarmService = {
      ...mockKSwarmService(),
      request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        requests.push({ path, init });
        if (path === '/agents') {
          return new Response(JSON.stringify({
            agents: [
              { id: 'po-agent', name: 'PO', roles: ['project_owner'], status: 'idle' },
              { id: 'worker-agent', name: 'Worker', roles: ['worker'], status: 'idle' },
            ],
          }));
        }
        if (path === '/projects') {
          return new Response(JSON.stringify({
            ok: true,
            project: { id: 'proj-explicit', name: 'Explicit', status: 'created', createdAt: 123 },
          }));
        }
        return new Response(JSON.stringify({ error: 'unexpected' }), { status: 500 });
      },
    };

    const tool = createKSwarmCreateProjectTool(kswarmService);
    const raw = await tool.execute({
      name: 'OpenAI本月分析',
      goal: '输出OpenAI本月分析报告，最终用 Markdown 交付',
      requirements: '不要改写我的目标和要求。',
    });

    const body = JSON.parse(raw).proposal;
    expect(body.goal).toBe('输出OpenAI本月分析报告，最终用 Markdown 交付');
    expect(body.requirements).toBe('不要改写我的目标和要求。');
    expect(body.planningGuidance).toMatch(/Markdown/i);
    expect(body.planningGuidance).toMatch(/计划|plan/i);
    expect(body.planningGuidance).not.toContain('输出OpenAI本月分析报告，最终用 Markdown 交付');
    expect(body.planningGuidance).not.toContain('不要改写我的目标和要求。');
  });

  it('prefers the dedicated xiaok PO and worker seeds when chat creates a project', async () => {
    const requests: Array<{ path: string; init?: RequestInit }> = [];
    const kswarmService: KSwarmService = {
      ...mockKSwarmService(),
      request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        requests.push({ path, init });
        if (path === '/agents') {
          return new Response(JSON.stringify({
            agents: [
              { id: 'xiaok', name: 'xiaok', runtimeType: 'xiaok', roles: ['project_owner', 'worker'], status: 'idle' },
              { id: 'xiaok-po', name: 'PO-Agent', runtimeType: 'xiaok', roles: ['project_owner'], status: 'offline' },
              { id: 'xiaok-worker', name: 'Worker-Agent', runtimeType: 'xiaok', roles: ['worker'], status: 'offline' },
              { id: 'codex-worker', name: 'Codex', runtimeType: 'codex', roles: ['worker'], status: 'idle' },
            ],
          }));
        }
        if (path === '/projects') {
          return new Response(JSON.stringify({
            ok: true,
            project: { id: 'proj-seed', name: 'Seed Demo', status: 'created', createdAt: 456 },
          }));
        }
        return new Response(JSON.stringify({ error: 'unexpected' }), { status: 500 });
      },
    };

    const tool = createKSwarmCreateProjectTool(kswarmService);
    const result = await tool.execute({
      name: 'Seed Demo',
      goal: 'Verify seed routing',
    });

    const parsed = JSON.parse(result);
    expect(parsed).toMatchObject({ ok: true });
    expect(parsed.proposal).toMatchObject({
      kind: 'project_proposal',
      name: 'Seed Demo',
      goal: 'Verify seed routing',
      poAgent: 'xiaok-po',
      members: ['xiaok-worker'],
      agentSelection: {
        poAgent: { agentId: 'xiaok-po', source: 'default_seed' },
        members: [{ agentId: 'xiaok-worker', source: 'default_seed' }],
      },
    });
  });

  it('marks user-named project members as explicit agent selection', async () => {
    const requests: Array<{ path: string; init?: RequestInit }> = [];
    const kswarmService: KSwarmService = {
      ...mockKSwarmService(),
      request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        requests.push({ path, init });
        if (path === '/agents') {
          return new Response(JSON.stringify({
            agents: [
              { id: 'xiaok-po', name: 'PO-Agent', runtimeType: 'xiaok', roles: ['project_owner'], status: 'offline' },
              { id: 'cli-qoder', name: 'Qoder', runtimeType: 'qoder', roles: ['worker'], status: 'idle' },
            ],
          }));
        }
        if (path === '/projects') {
          return new Response(JSON.stringify({
            ok: true,
            project: { id: 'proj-explicit-member', name: 'Explicit Member', status: 'created', createdAt: 456 },
          }));
        }
        return new Response(JSON.stringify({ error: 'unexpected' }), { status: 500 });
      },
    };

    const tool = createKSwarmCreateProjectTool(kswarmService);
    const raw = await tool.execute({
      name: 'Explicit Member',
      goal: 'Use selected member',
      memberNames: ['Qoder'],
    });

    expect(JSON.parse(raw).proposal).toMatchObject({
      poAgent: 'xiaok-po',
      members: ['cli-qoder'],
      agentSelection: {
        poAgent: { agentId: 'xiaok-po', source: 'default_seed' },
        members: [{ agentId: 'cli-qoder', source: 'explicit_user' }],
      },
    });
  });

  it('forwards chat continue_project tool requests to kswarm', async () => {
    const requests: Array<{ path: string; init?: RequestInit }> = [];
    const kswarmService: KSwarmService = {
      ...mockKSwarmService(),
      request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        requests.push({ path, init });
        return new Response(JSON.stringify({
          ok: true,
          action: 'continue_project',
          strategy: 'retry_best_agent',
          dispatched: ['item-1'],
        }));
      },
    };

    const tool = createKSwarmContinueProjectTool(kswarmService);
    const result = await tool.execute({
      projectId: 'proj-1',
      expectedPrimaryTaskId: 'item-1',
      expectedTaskUpdatedAt: 1779093510355,
      idempotencyKey: 'chat-idem-1',
    });

    expect(JSON.parse(result)).toMatchObject({
      ok: true,
      action: 'continue_project',
      strategy: 'retry_best_agent',
    });
    expect(requests).toHaveLength(1);
    expect(requests[0].path).toBe('/projects/proj-1/continue');
    expect(requests[0].init?.method).toBe('POST');
    expect(JSON.parse(String(requests[0].init?.body))).toMatchObject({
      expectedPrimaryTaskId: 'item-1',
      expectedTaskUpdatedAt: 1779093510355,
      idempotencyKey: 'chat-idem-1',
    });
  });

  it('does not call kswarm when continue_project is missing projectId', async () => {
    const request = vi.fn();
    const tool = createKSwarmContinueProjectTool({
      ...mockKSwarmService(),
      request,
    });

    const result = await tool.execute({ expectedPrimaryTaskId: 'item-1' });

    expect(JSON.parse(result)).toMatchObject({ error: 'projectId is required' });
    expect(request).not.toHaveBeenCalled();
  });

  it('repair_project_task refuses inline deliverable content', async () => {
    const request = vi.fn();
    const tool = createKSwarmRepairProjectTaskTool({
      ...mockKSwarmService(),
      request,
    });

    const result = await tool.execute({
      projectId: 'proj-1',
      taskId: 'proj-1__item-1',
      filename: 'foreign_trade_trend.md',
      content: '这是一份人工补齐后的外贸趋势分析报告正文，包含数据源、假设、分析和结论，长度足够提交审核。',
    });

    expect(JSON.parse(result)).toMatchObject({
      ok: false,
      error: 'inline_content_forbidden',
    });
    expect(request).not.toHaveBeenCalled();
  });

  it('repair_project_task_from_file submits repaired artifact paths without inline content', async () => {
    const requests: Array<{ path: string; init?: RequestInit }> = [];
    const kswarmService: KSwarmService = {
      ...mockKSwarmService(),
      request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        requests.push({ path, init });
        if (path === '/projects/proj-1/intervention/resolve') {
          return new Response(JSON.stringify({
            ok: true,
            outcome: 'submitted_for_review',
            projectChanged: true,
            taskId: 'proj-1__item-1',
            reviewNotification: 'sent',
          }));
        }
        return new Response(JSON.stringify({ error: 'unexpected' }), { status: 500 });
      },
    };

    const tool = createKSwarmRepairProjectTaskFromFileTool(kswarmService);
    const result = await tool.execute({
      projectId: 'proj-1',
      taskId: 'proj-1__item-1',
      expectedTaskUpdatedAt: 1779093510355,
      summary: '已补齐报告',
      artifactPath: 'artifacts/foreign_trade_trend.md',
      mimeType: 'text/markdown',
    });

    expect(JSON.parse(result)).toMatchObject({
      ok: true,
      outcome: 'submitted_for_review',
      projectChanged: true,
      reviewNotification: 'sent',
    });
    expect(requests).toHaveLength(1);
    expect(requests[0].path).toBe('/projects/proj-1/intervention/resolve');
    expect(JSON.parse(String(requests[0].init?.body))).toMatchObject({
      resolution: 'repair_and_submit',
      fromAgent: 'xiaok',
      expectedPrimaryTaskId: 'proj-1__item-1',
      expectedTaskUpdatedAt: 1779093510355,
      summary: '已补齐报告',
      artifacts: [
        {
          path: 'artifacts/foreign_trade_trend.md',
          mimeType: 'text/markdown',
        },
      ],
    });
    expect(String(requests[0].init?.body)).not.toContain('这是一份人工补齐后的外贸趋势分析报告正文');
  });

  it('inspect_project finds a kswarm project by name and returns the blocking context with readable artifacts', async () => {
    const requests: Array<{ path: string; init?: RequestInit }> = [];
    const kswarmService: KSwarmService = {
      ...mockKSwarmService(),
      request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        requests.push({ path, init });
        if (path === '/projects') {
          return new Response(JSON.stringify({
            projects: [
              { id: 'proj-1', name: '外贸趋势分析', status: 'active', createdAt: 100, updatedAt: 300 },
              { id: 'proj-2', name: '写一个AI工作小故事', status: 'active', createdAt: 200, updatedAt: 200 },
            ],
          }));
        }
        if (path === '/projects/proj-1') {
          return new Response(JSON.stringify({
            project: { id: 'proj-1', name: '外贸趋势分析', goal: '生成外贸趋势报告', status: 'active' },
            tasks: [
              {
                id: 'proj-1__item-1',
                title: '确定数据源与假设基线',
                status: 'failed',
                assignedAgent: 'xiaok-worker',
                updatedAt: 1779117987675,
                qualityFailureCount: 27,
                result: {
                  summary: '旧结果缺字段',
                  artifacts: [
                    {
                      filename: 'data_sources_and_assumptions.json',
                      url: '/projects/proj-1/artifacts/data_sources_and_assumptions.json',
                      mimeType: 'application/json',
                      size: 512,
                      generatedAt: 1779131000347,
                    },
                  ],
                },
              },
              { id: 'proj-1__item-2', title: '生成模拟数据集', status: 'pending', dependencies: ['proj-1__item-1'] },
            ],
            workspace: {
              artifacts: [
                {
                  filename: 'data_sources_and_assumptions.json',
                  url: '/projects/proj-1/artifacts/data_sources_and_assumptions.json',
                  mimeType: 'application/json',
                  size: 512,
                  generatedAt: 1779131000347,
                },
              ],
            },
            projectHealth: { state: 'waiting', gate: 'waiting_for_assignment' },
            dispatchPlan: { dispatchedTasks: [], blocked: [{ taskId: 'proj-1__item-2', reason: 'dependency_pending' }] },
            projectIntervention: {
              required: true,
              primaryTaskId: 'proj-1__item-1',
              primaryTaskTitle: '确定数据源与假设基线',
              message: '需要带着质量反馈重新执行',
              primaryAction: {
                id: 'continue_project',
                strategy: 'retry_with_repair_instruction',
                taskId: 'proj-1__item-1',
                taskUpdatedAt: 1779117987675,
              },
            },
          }));
        }
        if (path === '/projects/proj-1/artifacts/data_sources_and_assumptions.json') {
          return new Response(JSON.stringify({
            trade_overview: {},
            trade_partners: {},
            exchange_rate: {},
            policy_changes: [],
            hot_events: [],
          }), { headers: { 'Content-Type': 'application/json' } });
        }
        return new Response(JSON.stringify({ error: 'unexpected path' }), { status: 500 });
      },
    };

    const tool = createKSwarmInspectProjectTool(kswarmService);
    const result = JSON.parse(await tool.execute({ projectName: '外贸趋势分析' }));

    expect(result).toMatchObject({
      ok: true,
      match: { mode: 'name_exact' },
      project: { id: 'proj-1', name: '外贸趋势分析', status: 'active' },
      projectIntervention: {
        required: true,
        primaryTaskId: 'proj-1__item-1',
      },
      projectHealth: { state: 'waiting' },
    });
    expect(result.tasks).toEqual([
      expect.objectContaining({
        id: 'proj-1__item-1',
        title: '确定数据源与假设基线',
        status: 'failed',
        qualityFailureCount: 27,
        artifactCount: 1,
      }),
      expect.objectContaining({
        id: 'proj-1__item-2',
        title: '生成模拟数据集',
        status: 'pending',
      }),
    ]);
    expect(result.readableArtifacts).toEqual([
      expect.objectContaining({
        filename: 'data_sources_and_assumptions.json',
        url: '/projects/proj-1/artifacts/data_sources_and_assumptions.json',
        content: expect.stringContaining('exchange_rate'),
        truncated: false,
      }),
    ]);
    expect(requests.map(request => request.path)).toEqual([
      '/projects',
      '/projects/proj-1',
      '/projects/proj-1/artifacts/data_sources_and_assumptions.json',
    ]);
  });

  it('inspect_project prioritizes artifacts from the current intervention task', async () => {
    const requests: Array<{ path: string; init?: RequestInit }> = [];
    const kswarmService: KSwarmService = {
      ...mockKSwarmService(),
      request: async (path: string, init?: RequestInit) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        requests.push({ path, init });
        if (path === '/projects/proj-priority') {
          return new Response(JSON.stringify({
            project: { id: 'proj-priority', name: 'OpenAI本月分析', goal: '生成报告', status: 'active' },
            tasks: [
              {
                id: 'proj-priority__item-6',
                title: '撰写报告草稿',
                status: 'failed',
                assignedAgent: 'xiaok-po',
                updatedAt: 1779201306940,
                qualityFailureCount: 26,
                result: {
                  artifacts: [
                    {
                      filename: 'current-report.md',
                      url: '/projects/proj-priority/artifacts/current-report.md',
                      mimeType: 'text/markdown',
                      generatedAt: 100,
                    },
                  ],
                },
              },
              {
                id: 'proj-priority__item-2',
                title: '旧任务',
                status: 'done',
                result: {
                  artifacts: [
                    {
                      filename: 'newer-but-unrelated.md',
                      url: '/projects/proj-priority/artifacts/newer-but-unrelated.md',
                      mimeType: 'text/markdown',
                      generatedAt: 999,
                    },
                  ],
                },
              },
            ],
            workspace: {
              artifacts: [
                {
                  filename: 'newer-but-unrelated.md',
                  url: '/projects/proj-priority/artifacts/newer-but-unrelated.md',
                  mimeType: 'text/markdown',
                  generatedAt: 999,
                },
                {
                  filename: 'current-report.md',
                  url: '/projects/proj-priority/artifacts/current-report.md',
                  mimeType: 'text/markdown',
                  generatedAt: 100,
                },
              ],
            },
            projectIntervention: {
              required: true,
              primaryTaskId: 'proj-priority__item-6',
              primaryTaskTitle: '撰写报告草稿',
              primaryAction: {
                id: 'continue_project',
                strategy: 'needs_conversation',
                taskId: 'proj-priority__item-6',
                taskUpdatedAt: 1779201306940,
              },
            },
          }));
        }
        if (path === '/projects/proj-priority/artifacts/current-report.md') {
          return new Response('# Current report\n\n当前卡住任务的报告草稿');
        }
        if (path === '/projects/proj-priority/artifacts/newer-but-unrelated.md') {
          return new Response('# Unrelated\n\n无关旧任务内容');
        }
        return new Response(JSON.stringify({ error: 'unexpected path' }), { status: 500 });
      },
    };

    const tool = createKSwarmInspectProjectTool(kswarmService);
    const result = JSON.parse(await tool.execute({ projectId: 'proj-priority' }));

    expect(result.ok).toBe(true);
    expect(result.readableArtifacts[0]).toMatchObject({
      filename: 'current-report.md',
      content: expect.stringContaining('当前卡住任务'),
    });
    expect(requests.map(request => request.path).slice(0, 3)).toEqual([
      '/projects/proj-priority',
      '/projects/proj-priority/artifacts/current-report.md',
      '/projects/proj-priority/artifacts/newer-but-unrelated.md',
    ]);
  });

  it('inspect_project asks for clarification when a project name matches multiple projects', async () => {
    const kswarmService: KSwarmService = {
      ...mockKSwarmService(),
      request: async (path: string) => {
        if(path.endsWith('/initial-plan-producer'))return Response.json({ok:true,projectId:path.split('/')[2],producer:'broker_legacy_v1'});
        if (path === '/projects') {
          return new Response(JSON.stringify({
            projects: [
              { id: 'proj-1', name: '外贸趋势分析', status: 'active', createdAt: 100, updatedAt: 100 },
              { id: 'proj-2', name: '外贸趋势分析', status: 'active', createdAt: 200, updatedAt: 200 },
            ],
          }));
        }
        return new Response(JSON.stringify({ error: 'unexpected path' }), { status: 500 });
      },
    };

    const tool = createKSwarmInspectProjectTool(kswarmService);
    const result = JSON.parse(await tool.execute({ projectName: '外贸趋势分析' }));

    expect(result).toMatchObject({
      ok: false,
      error: 'ambiguous_project',
      candidates: [
        { id: 'proj-2', name: '外贸趋势分析', status: 'active' },
        { id: 'proj-1', name: '外贸趋势分析', status: 'active' },
      ],
    });
  });

  it('system prompt separates notification reminders from automatic scheduled tasks', async () => {
    const prompt = buildDesktopSystemPrompt();

    expect(prompt).toContain('reminder_create 只到点通知');
    expect(prompt).toContain('scheduled_task_create');
    expect(prompt).toContain('重复检查写明频率和业务停止条件');
    expect(prompt).toContain('只有用户明确要求时才用脚本、cron 或系统定时');
    expect(prompt).toContain('不会自动执行 AI、检查项目或调用工具');
  });

  it('system prompt preserves visual PDF export format instead of Markdown repagination', async () => {
    const prompt = buildDesktopSystemPrompt();

    expect(prompt).toContain('保留原产物版式');
    expect(prompt).toContain('浏览器打印/print-to-pdf');
    expect(prompt).toContain('不要用 make-pdf');
  });

  it('timed action tools create notification reminders and agent scheduled tasks', async () => {
    const store = new TimedActionStore(join(rootDir, 'timed-actions.sqlite'));
    let fixture: ReturnType<typeof createScheduledToolFixture> | undefined;
    let failed = false;
    const cleanupErrors: unknown[] = [];
    try {
    const service = new TimedActionService(store, { now: () => 1_000 });
    const tools = createTimedActionTools(service, 'Asia/Shanghai');
    fixture = createScheduledToolFixture(tools, 'legacy-agent-task');

    const reminderTool = tools.find(tool => tool.definition.name === 'reminder_create');
    const scheduledTool = tools.find(tool => tool.definition.name === 'scheduled_task_create');
    expect(reminderTool).toBeTruthy();
    expect(scheduledTool).toBeTruthy();

    const reminderResult = JSON.parse(await fixture.execute('reminder_create', {
      content: '看项目',
      schedule_at: 61_000,
    }));
    expect(reminderResult).toMatchObject({
      status: 'pending',
      content: '看项目',
      note: 'notification only; will not run AI tasks',
    });
    expect(store.getAction(reminderResult.reminderId)?.executor.kind).toBe('notify');

    const scheduledResult = JSON.parse(await fixture.execute('scheduled_task_create', {
      name: '检查 OpenAI本月分析',
      prompt: '检查 proj-1779188304918，如果完成调用 scheduled_task_cancel',
      frequency: 'interval',
      interval_minutes: 5,
    }));
    expect(scheduledResult).toMatchObject({
      ok: true,
      name: '检查 OpenAI本月分析',
      frequency: 'interval',
      maxRuns: 288,
    });
    expect(store.getAction(scheduledResult.taskId)?.executor.kind).toBe('agent_task');

    } catch (error) {
      failed = true;
      throw error;
    } finally {
      try { fixture?.close(); } catch (error) { cleanupErrors.push(error); }
      try { store.close(); } catch (error) { cleanupErrors.push(error); }
      if (failed && cleanupErrors.length) console.error('Timed fixture cleanup failed alongside original test failure', cleanupErrors);
    }
    if (cleanupErrors.length) throw new AggregateError(cleanupErrors, 'Timed fixture cleanup failed');
  });

  it('system prompt routes stuck Swarm project recovery through file-first repair', async () => {
    const prompt = buildDesktopSystemPrompt();

    expect(prompt).toContain('先 inspect_project');
    expect(prompt).toContain('recovery_budget_exceeded');
    expect(prompt).toContain('repair_project_task_from_file');
    expect(prompt).toContain('写完整修复文件到 artifacts');
    expect(prompt).toContain('回复、stdout、tool 参数和消息只传 artifactPath');
    expect(prompt).toContain('不要重复 continue');
    expect(prompt).toContain('needs_conversation');
  });

  it('system prompt documents resuming interrupted dynamic workflows without re-pasting the script', async () => {
    const prompt = buildDesktopSystemPrompt();

    expect(prompt).toContain('script_workflow');
    expect(prompt).toContain('resumeWorkflowRunId');
    expect(prompt).toContain('不要传 script');
  });

  describe('recoverInterruptedScriptWorkflows', () => {
    function mockScanService(handler: (path: string, init?: RequestInit) => Response, original?:KSwarmService): {
      service: KSwarmService;
      paths: string[];
    } {
      const paths: string[] = [];
      const service = original || mockKSwarmService();
      service.request = async (path: string, init?: RequestInit): Promise<Response> => {
        paths.push(path);
        return handler(path, init);
      };
      return { service, paths };
    }

    function jsonResponse(body: unknown, status = 200): Response {
      return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
    }

    it('uses the v1 global replay cap of 3 resumable script workflow jobs', async () => {
      const { readFileSync } = await import('node:fs');
      const { join: pathJoin } = await import('node:path');
      const sourceFile = readFileSync(pathJoin(__dirname, '../../electron/desktop-services.ts'), 'utf-8');

      expect(sourceFile).toContain('const maxRestarts = 3');
    });

    it('restores a resumable script run that has a persisted script source', async () => {
      const owned=await openOwnedWorkflowNormalCase({project:{id:'proj-1',name:'Original Main restore',goal:'Read'},workflowName:'main_restore_fixture',phaseTitle:'Read',prompt:'Read',label:'Read'});
      await owned.kswarmService.readProjectExecutionStart('proj-1');
      ownedProjectClosers.push(async()=>{try{await sealAndDrainKSwarmWorkflowScriptJobs(owned.kswarmService);}finally{await owned.close();}});
      const runId = `run-${Date.now()}`;
      const scriptSource = "export const meta = { name: 'demo', description: 'd' }\nawait agent('x')";
      const { service, paths } = mockScanService((path) => {
        if (path === '/projects') {
          return jsonResponse({ projects: [{ id: 'proj-1' }] });
        }
        if (path === '/projects/proj-1/workflows') {
          return jsonResponse({
            workflowRuns: [{
              projectId:'proj-1', id: runId,
              source: 'script_generated',
              status: 'running',
              scriptSource,
            }],
          });
        }
        // Background job's controller calls land here; keep them benign.
        return jsonResponse({ workflowRun: { projectId:'proj-1', id: runId, status: 'running', nodes: [] } });
      },owned.kswarmService);

      const read=vi.spyOn(service,'readProjectExecutionStart');
      await recoverInterruptedScriptWorkflows(service);
      sealKSwarmWorkflowScriptJobs(service);
      expect(read).toHaveBeenCalledExactlyOnceWith('proj-1');

      expect(paths).toContain('/projects');
      expect(paths).toContain('/projects/proj-1/workflows');
    });

    it('skips non-script runs and runs without a persisted script source', async () => {
      const { service, paths } = mockScanService((path) => {
        if (path === '/projects') {
          return jsonResponse({ projects: [{ id: 'proj-1' }] });
        }
        if (path === '/projects/proj-1/workflows') {
          return jsonResponse({
            workflowRuns: [
              { id: 'po-run', source: 'po_generated', status: 'running', scriptSource: 'x' },
              { id: 'no-source', source: 'script_generated', status: 'running' },
            ],
          });
        }
        return jsonResponse({ error: 'unexpected' }, 500);
      });

      await recoverInterruptedScriptWorkflows(service);

      // Only the listing endpoints are hit; no restore/controller traffic.
      expect(paths).toEqual(['/projects', '/projects/proj-1/workflows']);
    });

    it('returns silently when kswarm is unavailable', async () => {
      const { service, paths } = mockScanService(() => jsonResponse({ error: 'mock' }, 503));
      await expect(recoverInterruptedScriptWorkflows(service)).resolves.toBeUndefined();
      expect(paths).toEqual(['/projects']);
    });

    it('continues scanning when one project workflow listing fails', async () => {
      const { service, paths } = mockScanService((path) => {
        if (path === '/projects') {
          return jsonResponse({ projects: [{ id: 'bad' }, { id: 'good' }] });
        }
        if (path === '/projects/bad/workflows') {
          return jsonResponse({ error: 'boom' }, 500);
        }
        if (path === '/projects/good/workflows') {
          return jsonResponse({ workflowRuns: [] });
        }
        return jsonResponse({ workflowRun: { id: 'x', status: 'running', nodes: [] } });
      });

      await recoverInterruptedScriptWorkflows(service);

      expect(paths).toContain('/projects/bad/workflows');
      expect(paths).toContain('/projects/good/workflows');
    });
  });

  describe('resumeOneScriptWorkflow', () => {
    function mockRunService(handler: (path: string, init?: RequestInit) => Response, original?:KSwarmService): {
      service: KSwarmService;
      paths: string[];
    } {
      const paths: string[] = [];
      const service = original || mockKSwarmService();
      service.request = async (path: string, init?: RequestInit): Promise<Response> => {
        paths.push(path);
        return handler(path, init);
      };
      return { service, paths };
    }

    function jsonResponse(body: unknown, status = 200): Response {
      return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
    }

    it('rejects empty input without hitting kswarm', async () => {
      const { service, paths } = mockRunService(() => jsonResponse({ error: 'unexpected' }, 500));
      await expect(resumeOneScriptWorkflow(service, '', '')).resolves.toEqual({
        restored: false,
        reason: 'invalid_input',
      });
      expect(paths).toEqual([]);
    });

    it('returns kswarm_unavailable when the run snapshot request fails', async () => {
      const { service } = mockRunService(() => jsonResponse({ error: 'boom' }, 503));
      await expect(resumeOneScriptWorkflow(service, 'proj-1', 'run-1')).resolves.toEqual({
        restored: false,
        reason: 'kswarm_unavailable',
      });
    });

    it('returns not_script_workflow for a po_generated run', async () => {
      const { service } = mockRunService(() => jsonResponse({
        workflowRun: { projectId:'proj-1', id: 'run-1', source: 'po_generated', status: 'running', scriptSource: 'x' },
      }));
      await expect(resumeOneScriptWorkflow(service, 'proj-1', 'run-1')).resolves.toEqual({
        restored: false,
        reason: 'not_script_workflow',
      });
    });

    it('returns not_resumable for a completed script run', async () => {
      const { service } = mockRunService(() => jsonResponse({
        workflowRun: { projectId:'proj-1', id: 'run-1', source: 'script_generated', status: 'completed', scriptSource: 'x' },
      }));
      await expect(resumeOneScriptWorkflow(service, 'proj-1', 'run-1')).resolves.toEqual({
        restored: false,
        reason: 'not_resumable',
      });
    });

    it('returns no_script_source when the run has no persisted script source', async () => {
      const { service } = mockRunService(() => jsonResponse({
        workflowRun: { projectId:'proj-1', id: 'run-1', source: 'script_generated', status: 'running' },
      }));
      await expect(resumeOneScriptWorkflow(service, 'proj-1', 'run-1')).resolves.toEqual({
        restored: false,
        reason: 'no_script_source',
      });
    });

    it('restores a resumable script run and is idempotent on a second call', async () => {
      const owned=await openOwnedWorkflowNormalCase({project:{id:'proj-1',name:'Original Main restore',goal:'Read'},workflowName:'main_restore_fixture',phaseTitle:'Read',prompt:'Read',label:'Read'});
      await owned.kswarmService.readProjectExecutionStart('proj-1');
      ownedProjectClosers.push(async()=>{try{await sealAndDrainKSwarmWorkflowScriptJobs(owned.kswarmService);}finally{await owned.close();}});
      const runId = `resume-run-${Date.now()}`;
      const scriptSource = "export const meta = { name: 'demo', description: 'd' }\nawait agent('x')";
      const { service } = mockRunService((path) => {
        if (path === `/projects/proj-1/workflows/${runId}`) {
          return jsonResponse({
            workflowRun: { projectId:'proj-1', id: runId, source: 'script_generated', status: 'running', scriptSource },
          });
        }
        // Background job controller traffic — keep benign.
        return jsonResponse({ workflowRun: { projectId:'proj-1', id: runId, status: 'running', nodes: [] } });
      },owned.kswarmService);

      const first = await resumeOneScriptWorkflow(service, 'proj-1', runId);
      expect(first.restored).toBe(true);
      expect(first.jobId).toBe(`wf-script-job-${runId}`);

      const second = await resumeOneScriptWorkflow(service, 'proj-1', runId);
      expect(second.reason).toBe('already_running');
      sealKSwarmWorkflowScriptJobs(service);
    });
  });

  it('preserves history for cancelled context tasks so subsequent tasks see prior context', async () => {
    let runCount = 0;
    let historySeenOnSecondRun: Array<{ role: string; content: string }> = [];
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
      runner: async ({ signal, history, emitRuntimeEvent, sessionId }) => {
        runCount++;
        if (runCount === 1) {
          // Simulate cancelled task: wait for abort
          await new Promise<void>((resolve) => {
            signal.addEventListener('abort', () => resolve(), { once: true });
          });
          throw new Error('task cancelled');
        }
        // Second run: capture the history the host passed in
        historySeenOnSecondRun = history;
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: 'turn_2',
          intentId: 'intent_2',
          stepId: 'step_2',
          note: 'ok',
        });
      },
    });
    const continuityThreadId = (() => { const { service, actor } = services.continuity.port(); return service.createConversation(actor, { operationId: 'thread-a' }).id; })();

    // First task - will be cancelled
    const task1 = await services.createTask({
      prompt: '创建定时任务，每天晚上11点同步mydocs',
      materials: [],
      context: { threadId: continuityThreadId },
    });
    await waitFor(async () => runCount === 1);
    await services.cancelTask(task1.taskId);
    await waitFor(async () => (await services.recoverTask(task1.taskId)).snapshot.status === 'cancelled', 5000);

    // Let executeTask finally block finish snapshot persistence
    await new Promise((resolve) => setTimeout(resolve, 100));

    // Second task explicitly references the prior thread task.
    await waitFor(() => Boolean(services.continuity.port().service.store.db.prepare('SELECT 1 FROM source_settlements WHERE task_id=?').get(task1.taskId)), 5000);
    const task2 = await services.createTask({
      prompt: '不是创建mac定时任务，是xiaok定时任务',
      materials: [],
      context: { threadId: continuityThreadId, taskIds: [task1.taskId] },
    });
    await waitFor(async () => runCount === 2, 5000);
    await waitFor(async () => (await services.recoverTask(task2.taskId)).snapshot.status === 'completed', 5000);

    // Core assertion: the runner received history from the cancelled first task
    expect(historySeenOnSecondRun.length).toBe(2);
    expect(historySeenOnSecondRun[0].role).toBe('user');
    expect(historySeenOnSecondRun[0].content).toContain('每天晚上11点同步mydocs');
    expect(historySeenOnSecondRun[1].role).toBe('assistant');
    const recovered = await services.recoverTask(task2.taskId);
    expect(recovered.snapshot.context).toEqual({
      threadId: continuityThreadId,
      taskIds: [task1.taskId],
      loadedTaskIds: [task1.taskId],
      skipped: [],
    });
  });

  it('passes createTaskWithFiles thread context through to the runtime host', async () => {
    let runCount = 0;
    let historySeenOnSecondRun: Array<{ role: string; content: string }> = [];
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      now: () => 300,
      runner: async ({ history, emitRuntimeEvent, sessionId }) => {
        runCount++;
        if (runCount === 2) {
          historySeenOnSecondRun = history;
        }
        emitRuntimeEvent({
          type: 'receipt_emitted',
          sessionId,
          turnId: `turn_${runCount}`,
          intentId: `intent_${runCount}`,
          stepId: `step_${runCount}`,
          note: `完成任务${runCount}`,
        });
      },
    });
    const continuityThreadId = (() => { const { service, actor } = services.continuity.port(); return service.createConversation(actor, { operationId: 'thread-files' }).id; })();

    const task1 = await services.createTask({
      prompt: '第一轮带附件任务',
      materials: [],
      context: { threadId: continuityThreadId },
    });
    await waitFor(async () => (await services.recoverTask(task1.taskId)).snapshot.status === 'completed', 5000);

    await waitFor(() => Boolean(services.continuity.port().service.store.db.prepare('SELECT 1 FROM source_settlements WHERE task_id=?').get(task1.taskId)), 5000);
    const task2 = await services.createTaskWithFiles({
      prompt: '第二轮继续分析新材料',
      filePaths: [],
      context: { threadId: continuityThreadId, taskIds: [task1.taskId] },
    });
    await waitFor(async () => runCount === 2, 5000);
    await waitFor(async () => (await services.recoverTask(task2.taskId)).snapshot.status === 'completed', 5000);

    expect(historySeenOnSecondRun.map(message => message.content)).toEqual(['第一轮带附件任务', '完成任务1']);
    const recovered = await services.recoverTask(task2.taskId);
    expect(recovered.snapshot.context).toEqual({
      threadId: continuityThreadId,
      taskIds: [task1.taskId],
      loadedTaskIds: [task1.taskId],
      skipped: [],
    });
  });

  it('wires Goal lifecycle through the desktop service and keeps continuation tasks internal', async () => {
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      runner: async ({ sessionId, emitRuntimeEvent, emitUsage }) => {
        await emitUsage({ inputTokens: 2, outputTokens: 3 });
        await emitRuntimeEvent({
          type: 'receipt_emitted', sessionId, turnId: 'turn_1', intentId: 'intent_1',
          stepId: 'step_1', note: '继续工作',
        });
      },
    });
    const prepared: Array<{ threadId: string; attachmentId: string; taskId: string }> = [];
    services.subscribeGoalTaskPrepared(event => prepared.push(event));
    const continuityThreadId = (() => { const { service, actor } = services.continuity.port(); return service.createConversation(actor, { operationId: 'thread-goal' }).id; })();

    const created = await services.createGoal({
      threadId: continuityThreadId, objective: '持续工作', expectedEvidenceKinds: ['answer'], turnLimit: 3,
    });
    expect(await services.getActiveTask()).toBeNull();
    await services.ackGoalTaskAttached({
      threadId: continuityThreadId, attachmentId: created.preparedTask.attachmentId,
    });
    await waitFor(async () => (await services.getGoal(continuityThreadId))?.state.turnsUsed === 1, 5000);
    await waitFor(async () => prepared.length === 2, 5000);
    expect(prepared).toHaveLength(2);
    expect(await services.getActiveTask()).toBeNull();
    expect(await services.getGoal(continuityThreadId)).toMatchObject({
      activation: 'armed', state: { status: 'active', tokensUsed: 5 },
    });
    await services.pauseGoal(continuityThreadId);
  });

  it('prepares the automatic Goal continuation exactly once, after the predecessor work release and with no blocked_unsettled history', async () => {
    const warnings: string[] = [];
    const warn = vi.spyOn(console, 'warn').mockImplementation((...args: unknown[]) => { warnings.push(args.map(String).join(' ')); });
    try {
      const services = createDesktopServices({
        dataRoot: join(rootDir, 'data'),
        kswarmService: mockKSwarmService(),
        runner: async ({ sessionId, emitRuntimeEvent, emitUsage }) => {
          await emitUsage({ inputTokens: 2, outputTokens: 3 });
          await emitRuntimeEvent({ type: 'receipt_emitted', sessionId, turnId: 'turn_1', intentId: 'intent_1', stepId: 'step_1', note: '继续工作' });
        },
      });
      const prepared: Array<{ threadId: string; attachmentId: string; taskId: string }> = [];
      services.subscribeGoalTaskPrepared(event => prepared.push(event));
      const threadId = (() => { const { service, actor } = services.continuity.port(); return service.createConversation(actor, { operationId: 'thread-goal-once' }).id; })();
      const created = await services.createGoal({ threadId, objective: '持续工作', expectedEvidenceKinds: ['answer'], turnLimit: 3 });
      await services.ackGoalTaskAttached({ threadId, attachmentId: created.preparedTask.attachmentId });
      const failed = () => warnings.filter(line => line.includes('blocked_unsettled') || line.includes('automatic continuation failed'));
      await waitFor(async () => prepared.length === 2 || failed().length > 0, 5000);
      expect(failed()).toEqual([]);
      const first = prepared[0].taskId;
      // The predecessor is physically settled before its successor exists.
      expect(services.continuity.port().service.store.db.prepare('SELECT 1 AS ok FROM source_settlements WHERE task_id=?').get(first)).toEqual({ ok: 1 });
      await new Promise(resolve => setTimeout(resolve, 300));
      expect(prepared).toHaveLength(2);
      expect(new Set(prepared.map(event => event.taskId)).size).toBe(2);
      expect(failed()).toEqual([]);
      await services.pauseGoal(threadId);
    } finally { warn.mockRestore(); }
  }, 15_000);

  it('does not continue a Goal whose previous turn was cancelled', async () => {
    let started = 0;
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      runner: async ({ signal, emitUsage }) => {
        started += 1;
        await emitUsage({ inputTokens: 2, outputTokens: 3 });
        await new Promise<void>(resolve => { if (signal?.aborted) resolve(); else signal?.addEventListener('abort', () => resolve(), { once: true }); });
      },
    });
    const prepared: Array<{ threadId: string; attachmentId: string; taskId: string }> = [];
    services.subscribeGoalTaskPrepared(event => prepared.push(event));
    const threadId = (() => { const { service, actor } = services.continuity.port(); return service.createConversation(actor, { operationId: 'thread-goal-cancel' }).id; })();
    const created = await services.createGoal({ threadId, objective: '持续工作', expectedEvidenceKinds: ['answer'], turnLimit: 3 });
    await services.ackGoalTaskAttached({ threadId, attachmentId: created.preparedTask.attachmentId });
    await waitFor(async () => started === 1, 5000);
    await services.cancelTask(prepared[0].taskId);
    await waitFor(async () => (await services.getGoal(threadId))?.state.turnsUsed === 1, 5000);
    await waitFor(() => Boolean(services.continuity.port().service.store.db.prepare('SELECT 1 FROM source_settlements WHERE task_id=?').get(prepared[0].taskId)), 5000);
    await new Promise(resolve => setTimeout(resolve, 300));
    expect(prepared).toHaveLength(1);
    expect(started).toBe(1);
    expect((await services.getGoal(threadId))?.state.status).toBe('paused');
  }, 15_000);

  it('passes discussion cancellation through the real service runner boundary',async()=>{
    const controller=new AbortController();let seen:AbortSignal|undefined,settle!:()=>void;
    const services=createDesktopServices({dataRoot:join(rootDir,'data'),kswarmService:mockKSwarmService(),runner:async({signal})=>{seen=signal;await new Promise<void>(resolve=>{settle=resolve;});}});
    let finished=false;
    const run=services.runCollaborationRoomAgentTask({roomId:'r',roomTitle:'Discussion',roomRevision:1,roomMessageId:'m',logicalAgentId:'xiaok-worker',contextScope:{kind:'room_only'},messages:[],attachmentPaths:[],contextWindow:{fromSequence:0,toSequence:0,totalMessages:0,isComplete:true,snapshotAt:''}},'wake',undefined,controller.signal).then(()=>{finished=true;});
    await waitFor(async()=>Boolean(seen),5000);controller.abort();expect(seen).toBe(controller.signal);expect(seen?.aborted).toBe(true);expect(finished).toBe(false);
    settle();await run;
  });

  it('imports persisted Room attachments as materials and does not advertise a tool-less runtime', async () => {
    const attachmentPath = join(rootDir, 'room-brief.md');
    writeFileSync(attachmentPath, '# Room brief\n请核对附件。');
    let capturedPrompt = '';
    let capturedMaterials: Array<{ originalName: string; role: string }> = [];
    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      runner: async ({ sessionId, prompt, materials, emitRuntimeEvent }) => {
        capturedPrompt = prompt;
        capturedMaterials = materials.map(material => ({ originalName: material.originalName, role: material.role }));
        await emitRuntimeEvent({
          type: 'assistant_delta', sessionId, turnId: 'turn-room', intentId: 'intent-room',
          stepId: 'step-room', delta: 'ROOM-MATERIAL-OK',
        });
        await emitRuntimeEvent({
          type: 'receipt_emitted', sessionId, turnId: 'turn-room', intentId: 'intent-room',
          stepId: 'step-room', note: 'ROOM-MATERIAL-OK',
        });
      },
    });

    const result = await services.runCollaborationRoomAgentTask({
      roomId: 'room-1',
      roomTitle: '统一输入框',
      roomRevision: 2,
      roomMessageId: 'msg-1',
      logicalAgentId: 'xiaok-worker',
      contextScope: { kind: 'room_only' },
      attachmentPaths: [attachmentPath],
      contextWindow: {
        fromSequence: 1,
        toSequence: 1,
        totalMessages: 1,
        isComplete: true,
        snapshotAt: new Date().toISOString(),
      },
      messages: [{
        messageId: 'msg-1',
        sender: { kind: 'user', userId: 'user.local' },
        kind: 'text',
        text: '/report 请读取附件',
      }],
    }, 'msg-1|xiaok-worker|0|2026-01-01T00:00:00.000Z');

    expect(result.text).toContain('ROOM-MATERIAL-OK');
    expect(capturedMaterials).toEqual([{ originalName: 'room-brief.md', role: 'customer_material' }]);
    expect(capturedPrompt).toContain('/report 请读取附件');
    expect(capturedPrompt).not.toContain('本轮没有任何工具');
  });

  // design §6.2 RoomHistoryReadCapability：端到端验证 registerRoomHistoryCapability
  // 真的在 agent 执行期间生效（不只是单元测试里孤立验证），且任务结束后被
  // 释放——不是"接线正确但从未真正跑过一次"的孤岛能力。
  it('binds a Room task capability during execution, makes getRoomMessagesPage resolve it via context.taskId, and releases it after completion', async () => {
    let observedTaskId: string | null = null;
    let capabilityDuringExecution: unknown = null;
    const listRoomMessagesPage = vi.fn().mockResolvedValue({ ok: true, messages: [{ text: 'older message' }] });
    setRoomHistoryBrokerClient({ listRoomMessagesPage });

    const services = createDesktopServices({
      dataRoot: join(rootDir, 'data'),
      kswarmService: mockKSwarmService(),
      runner: async ({ taskId, sessionId, emitRuntimeEvent }) => {
        observedTaskId = taskId;
        capabilityDuringExecution = getRoomHistoryCapability(taskId);
        // 真实调用工具本身（不只是查表），证明整条链路——从
        // registerRoomHistoryCapability 到 getRoomMessagesPage.execute 到
        // 真实调用绑定的 broker client——完全打通。
        const tool = createGetRoomMessagesPageTool();
        const toolResult = await tool.execute({ limit: 5 }, { taskId } as any);
        await emitRuntimeEvent({
          type: 'assistant_delta', sessionId, turnId: 'turn-cap', intentId: 'intent-cap',
          stepId: 'step-cap', delta: toolResult.includes('older message') ? 'TOOL-CALL-OK' : 'TOOL-CALL-FAILED',
        });
        await emitRuntimeEvent({
          type: 'receipt_emitted', sessionId, turnId: 'turn-cap', intentId: 'intent-cap',
          stepId: 'step-cap', note: toolResult.includes('older message') ? 'TOOL-CALL-OK' : 'TOOL-CALL-FAILED',
        });
      },
    });

    const result = await services.runCollaborationRoomAgentTask({
      roomId: 'room-cap-1',
      roomTitle: '能力绑定验证',
      roomRevision: 1,
      roomMessageId: 'msg-cap-1',
      logicalAgentId: 'xiaok-worker',
      contextScope: { kind: 'room_only' },
      attachmentPaths: [],
      contextWindow: {
        fromSequence: 1, toSequence: 1, totalMessages: 1, isComplete: true,
        snapshotAt: new Date().toISOString(),
      },
      messages: [{ messageId: 'msg-cap-1', sender: { kind: 'user', userId: 'user.local' }, kind: 'text', text: '请核对历史' }],
    }, 'msg-cap-1|xiaok-worker|0|2026-01-01T00:00:00.000Z');

    expect(result.text).toContain('TOOL-CALL-OK');
    expect(capabilityDuringExecution).toEqual({ roomId: 'room-cap-1', claimToken: 'msg-cap-1|xiaok-worker|0|2026-01-01T00:00:00.000Z' });
    expect(listRoomMessagesPage).toHaveBeenCalledWith({
      roomId: 'room-cap-1',
      claimToken: 'msg-cap-1|xiaok-worker|0|2026-01-01T00:00:00.000Z',
      limit: 5,
    });
    // 任务结束后必须释放绑定，防止 taskId 复用/绑定残留。
    expect(observedTaskId).toBeTruthy();
    const readObservedTaskId = (): string | null => observedTaskId;
    const finishedTaskId = readObservedTaskId();
    if (typeof finishedTaskId !== 'string') throw Error('room_fixture_task_id_not_captured');
    expect(getRoomHistoryCapability(finishedTaskId)).toBeUndefined();
  });
});

async function collectFirst<T>(events: AsyncIterable<T>, count: number): Promise<T[]> {
  const collected: T[] = [];
  for await (const event of events) {
    collected.push(event);
    if (collected.length >= count) {
      break;
    }
  }
  return collected;
}

async function waitFor(predicate: () => boolean | Promise<boolean>, timeoutMs = 1000): Promise<void> {
  const startedAt = Date.now();
  while (!await predicate()) {
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error('timed out waiting for predicate');
    }
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

describe('A1 actual Main prepared-user admission entry',()=>{
  it('commits an actual Host task/session source before the ordinary user runner starts',async()=>{
    const root=join(tmpdir(),`main-user-source-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    mkdirSync(root,{recursive:true});const oldConfig=process.env.XIAOK_CONFIG_DIR;process.env.XIAOK_CONFIG_DIR=join(root,'config');
    const dataRoot=join(root,'data');let observed=false;let continuityThreadId='';
    const record=vi.spyOn(ConversationProjectService.prototype,'recordPreparedUserTask');
    const services=createDesktopServices({dataRoot,kswarmService:mockKSwarmService(),runner:async input=>{
      const path=join(dataRoot,'conversation-projects','user-inputs',createHash('sha256').update(input.taskId).digest('hex')+'.json');
      const fact=JSON.parse(readFileSync(path,'utf8'));
      expect(fact).toMatchObject({taskId:input.taskId,sessionId:input.sessionId,threadId:continuityThreadId,requestSource:'user'});
      expect(fact.promptSha256).toBe(createHash('sha256').update(input.prompt).digest('hex'));observed=true;
      await input.emitRuntimeEvent({type:'receipt_emitted',sessionId:input.sessionId,turnId:input.taskId,intentId:'analysis',stepId:'done',note:'已完成分析。'});
    }});
    continuityThreadId = (() => { const { service, actor } = services.continuity.port(); return service.createConversation(actor, { operationId: 'thread-a1-main' }).id; })();
    try{
      const task=await services.createTask({prompt:'请分析当前说明',materials:[],context:{threadId:continuityThreadId}});
      for await(const event of services.subscribeTask(task.taskId)){if(event.type==='task_terminal')break;}
      expect(observed).toBe(true);expect(record).toHaveBeenCalledOnce();
      expect(record.mock.calls[0][0]).toMatchObject({taskId:task.taskId,status:'understanding'});
    }finally{
      record.mockRestore();services.goalShutdown.ingress.stopAccepting();
      await services.closeTaskSourceWritersForMigration();await services.disposeMultiAgent();await services.goalShutdown.durable.close();
      if(oldConfig===undefined)delete process.env.XIAOK_CONFIG_DIR;else process.env.XIAOK_CONFIG_DIR=oldConfig;
      rmSync(root,{recursive:true,force:true});
    }
  });
  it('preserves actual atomic-write failure through Main and never invokes the prepared runner',async()=>{
    const root=join(tmpdir(),`main-user-source-fail-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    mkdirSync(root,{recursive:true});const oldConfig=process.env.XIAOK_CONFIG_DIR;process.env.XIAOK_CONFIG_DIR=join(root,'config');
    const runner=vi.fn(async()=>{}),failure=new Error('main-user-source-IO-failed'),actual=atomicUserFile.writeFileAtomicallySync;
    const services=createDesktopServices({dataRoot:join(root,'data'),kswarmService:mockKSwarmService(),runner});
    const continuityThreadId = (() => { const { service, actor } = services.continuity.port(); return service.createConversation(actor, { operationId: 'thread-a1-failure' }).id; })();
    const record=vi.spyOn(ConversationProjectService.prototype,'recordPreparedUserTask');
    const writer=vi.spyOn(atomicUserFile,'writeFileAtomicallySync').mockImplementation((path,...args)=>{
      if(path.includes('user-inputs'))throw failure;return actual(path,...args);
    });
    try{
      await expect(services.createTask({prompt:'创建一个项目',materials:[],context:{threadId:continuityThreadId}})).rejects.toBe(failure);
      expect(runner).not.toHaveBeenCalled();expect(record).toHaveBeenCalledOnce();
      const actualTaskId=record.mock.calls[0][0].taskId;
      expect((await services.recoverTask(actualTaskId)).snapshot.status).toBe('cancelled');
    }finally{
      writer.mockRestore();record.mockRestore();services.goalShutdown.ingress.stopAccepting();
      await services.closeTaskSourceWritersForMigration();await services.disposeMultiAgent();await services.goalShutdown.durable.close();
      if(oldConfig===undefined)delete process.env.XIAOK_CONFIG_DIR;else process.env.XIAOK_CONFIG_DIR=oldConfig;
      rmSync(root,{recursive:true,force:true});
    }
  });
});
