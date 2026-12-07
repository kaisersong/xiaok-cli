import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { execFile, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { platform } from 'node:process';

const execFileAsync = promisify(execFile);
const cliEntryPath = join(process.cwd(), '.test-dist', 'src', 'index.js');
const profileAccountChildSetupPath = join(process.cwd(), 'tests', 'support', 'profile-account-child.setup.mjs');

function canSpawnChildProcesses(): boolean {
  const result = spawnSync(process.execPath, ['-e', 'process.exit(0)'], { stdio: 'pipe' });
  return !result.error && result.status === 0;
}

function ensureTestDistPackageJson(): void {
  const packageJsonPath = join(process.cwd(), '.test-dist', 'package.json');
  const doc = {
    version: '0.0.0-test',
    type: 'module',
  };
  if (existsSync(packageJsonPath)) {
    writeFileSync(packageJsonPath, JSON.stringify(doc, null, 2), 'utf8');
    return;
  }

  writeFileSync(packageJsonPath, JSON.stringify(doc, null, 2), 'utf8');
}

function writeConfig(configDir: string, config: Record<string, unknown>): void {
  mkdirSync(configDir, { recursive: true });
  writeFileSync(join(configDir, 'config.json'), JSON.stringify(config, null, 2), 'utf8');
}

function writePlugin(
  cwd: string,
  name: string,
  manifest: Record<string, unknown>,
): void {
  const pluginDir = join(cwd, '.xiaok', 'plugins', name);
  mkdirSync(pluginDir, { recursive: true });
  writeFileSync(join(pluginDir, 'plugin.json'), JSON.stringify(manifest, null, 2), 'utf8');
}

function buildStreamingChunk(
  content: string,
  finishReason: string | null,
): string {
  return JSON.stringify({
    id: 'chatcmpl_fixture',
    object: 'chat.completion.chunk',
    created: 1,
    model: 'gpt-smoke',
    choices: [
      {
        index: 0,
        delta: content ? { content } : {},
        finish_reason: finishReason,
      },
    ],
  });
}

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function withFakeOpenAiServer(
  handler: (req: IncomingMessage, body: string, res: ServerResponse) => void | Promise<void>,
): Promise<{ baseUrl: string; close(): Promise<void> }> {
  const server = createServer(async (req, res) => {
    const body = await readBody(req);
    await handler(req, body, res);
  });

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('failed to bind fake OpenAI server');
  }

  return {
    baseUrl: `http://127.0.0.1:${address.port}/v1`,
    close: () => new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve();
      });
    }),
  };
}

function cleanupDir(dir: string): void {
  const attempts = platform === 'win32' ? 8 : 1;
  let lastError: unknown;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      rmSync(dir, { recursive: true, force: true });
      return;
    } catch (error) {
      lastError = error;
      const isRetryable = typeof error === 'object'
        && error !== null
        && 'code' in error
        && (error as { code?: string }).code === 'EBUSY';
      if (!isRetryable || attempt === attempts - 1) {
        throw error;
      }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50 * (attempt + 1));
    }
  }

  if (lastError) {
    throw lastError;
  }
}

describe('chat CLI smoke', () => {
  const tempDirs: string[] = [];
  const canSpawn = canSpawnChildProcesses();
  const itIfCanSpawn = canSpawn ? it : it.skip;
  const itIfCanSpawnPosix = canSpawn && platform !== 'win32' ? it : it.skip;

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      cleanupDir(dir);
    }
  });

  itIfCanSpawn('runs chat --auto --json end-to-end against a custom OpenAI-compatible provider', async () => {
    const rootDir = realpathSync(mkdtempSync(join(tmpdir(), 'xiaok-chat-cli-')));
    const configDir = join(rootDir, 'config');
    const homeDir = join(rootDir, 'home');
    const projectDir = join(rootDir, 'project');
    tempDirs.push(rootDir);
    mkdirSync(projectDir, { recursive: true });
    mkdirSync(homeDir, { recursive: true });
    ensureTestDistPackageJson();

    const server = await withFakeOpenAiServer(async (_req, body, res) => {
      expect(JSON.parse(body)).toMatchObject({
        model: 'gpt-smoke',
      });
      res.writeHead(200, {
        'content-type': 'text/event-stream',
        connection: 'keep-alive',
        'cache-control': 'no-cache',
      });
      res.write(`data: ${buildStreamingChunk('PONG', null)}\n\n`);
      res.write(`data: ${buildStreamingChunk('', 'stop')}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    });

    try {
      writeConfig(configDir, {
        schemaVersion: 1,
        defaultModel: 'custom',
        models: {
          custom: {
            baseUrl: server.baseUrl,
            apiKey: 'test-key',
            model: 'gpt-smoke',
          },
        },
        defaultMode: 'interactive',
        contextBudget: 4000,
        channels: {},
      });

      const { stdout, stderr } = await execFileAsync(
        process.execPath,
        ['--import', profileAccountChildSetupPath, cliEntryPath, 'chat', '--auto', '--json', '只回复 PONG'],
        {
          cwd: projectDir,
          env: {
            ...process.env,
            HOME: homeDir,
            XIAOK_CONFIG_DIR: configDir,
            XIAOK_TEST_ACCOUNT_HOME: homeDir,
          },
        },
      );

      // Ignore Node deprecation warnings (e.g. punycode DEP0040 on Node 22+)
      const significantStderr = stderr.replace(/\(node:\d+\) \[DEP\d+\].*\n?/g, '').replace(/\(Use `node --trace-deprecation.*\n?/g, '').trim();
      expect(significantStderr).toBe('');
      expect(JSON.parse(stdout)).toMatchObject({
        text: 'PONG',
      });
    } finally {
      await server.close();
    }
  }, 10_000);

  itIfCanSpawn('reports a held transcript lease without crashing', async () => {
    const rootDir = realpathSync(mkdtempSync(join(tmpdir(), 'xiaok-chat-lease-')));
    const configDir = join(rootDir, 'config');
    tempDirs.push(rootDir);
    ensureTestDistPackageJson();
    writeConfig(configDir, {
      schemaVersion: 1,
      defaultModel: 'custom',
      models: { custom: { baseUrl: 'http://127.0.0.1:1/v1', apiKey: 'test-key', model: 'fixture' } },
    });

    const transcriptUrl = pathToFileURL(join(cliEntryPath, '..', 'ui', 'transcript.js')).href;
    const storageUrl = pathToFileURL(join(cliEntryPath, '..', 'ui', 'transcript-storage.js')).href;
    const preload = join(rootDir, 'hold-transcript.mjs');
    writeFileSync(preload, `
      import { FileTranscriptLogger } from ${JSON.stringify(transcriptUrl)};
      import { acquireTranscriptLease } from ${JSON.stringify(storageUrl)};
      const open = FileTranscriptLogger.open;
      FileTranscriptLogger.open = async function (sessionId) {
        const lease = await acquireTranscriptLease(sessionId);
        try { return await open.call(this, sessionId); }
        finally { lease.close(); }
      };
    `);

    await expect(execFileAsync(process.execPath, [
      '--import', profileAccountChildSetupPath, '--import', preload,
      cliEntryPath, 'chat', '--auto', '-p', 'fixture',
    ], {
      cwd: rootDir,
      env: {
        ...process.env,
        HOME: rootDir,
        XIAOK_CONFIG_DIR: configDir,
        XIAOK_TEST_ACCOUNT_HOME: rootDir,
        XIAOK_DISABLE_GLOBAL_PLUGINS: '1',
      },
      timeout: 25_000,
    })).rejects.toMatchObject({
      code: 1,
      stderr: expect.stringContaining('该会话记录正在被另一个 Xiaok 进程或归档操作占用'),
    });
    expect(existsSync(join(configDir, 'crashes'))).toBe(false);
  }, 30_000);

  itIfCanSpawnPosix('rebinds the session source after device renumbering without failing auto startup', async () => {
    const rootDir = realpathSync(mkdtempSync(join(tmpdir(), 'xiaok-chat-device-rebind-')));
    const configDir = join(rootDir, 'config');
    const homeDir = join(rootDir, 'home');
    const projectDir = join(rootDir, 'project');
    const sessionRoot = join(configDir, 'sessions');
    tempDirs.push(rootDir);
    mkdirSync(projectDir, { recursive: true });
    mkdirSync(homeDir, { recursive: true });
    ensureTestDistPackageJson();

    const server = await withFakeOpenAiServer(async (_req, _body, res) => {
      res.writeHead(200, {
        'content-type': 'text/event-stream',
        connection: 'keep-alive',
        'cache-control': 'no-cache',
      });
      res.write(`data: ${buildStreamingChunk('PONG', null)}\n\n`);
      res.write(`data: ${buildStreamingChunk('', 'stop')}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    });

    try {
      writeConfig(configDir, {
        schemaVersion: 1,
        defaultModel: 'custom',
        models: {
          custom: {
            baseUrl: server.baseUrl,
            apiKey: 'test-key',
            model: 'gpt-smoke',
          },
        },
        defaultMode: 'interactive',
        contextBudget: 4000,
        channels: {},
      });
      const run = (deviceOffset?: string) => execFileAsync(
        process.execPath,
        ['--import', profileAccountChildSetupPath, cliEntryPath, 'chat', '--auto', '--json', '只回复 PONG'],
        {
          cwd: projectDir,
          env: {
            ...process.env,
            HOME: homeDir,
            XIAOK_CONFIG_DIR: configDir,
            XIAOK_TEST_ACCOUNT_HOME: homeDir,
            XIAOK_TEST_DEVICE_PATH: sessionRoot,
            ...(deviceOffset ? { XIAOK_TEST_DEVICE_OFFSET: deviceOffset } : {}),
          },
        },
      );

      const firstRun = await run('1');
      expect(JSON.parse(firstRun.stdout)).toMatchObject({ text: 'PONG' });
      const registryPath = join(configDir, 'profile-sources', 'registry.json');
      const canonicalSessionRoot = realpathSync(sessionRoot);
      const firstRegistry = JSON.parse(readFileSync(registryPath, 'utf8')) as { generation: string; sources: Array<{ sourceId: string; directory: { canonicalPath: string; device: string; inode: string } }> };
      const firstSource = firstRegistry.sources.find(source => source.directory.canonicalPath === canonicalSessionRoot)!;
      expect(firstSource.directory.device).toBe(String(statSync(sessionRoot, { bigint: true }).dev + 1n));

      const secondRun = await run();
      expect(JSON.parse(secondRun.stdout)).toMatchObject({ text: 'PONG' });
      const secondRegistry = JSON.parse(readFileSync(registryPath, 'utf8')) as typeof firstRegistry;
      const secondSource = secondRegistry.sources.find(source => source.directory.canonicalPath === canonicalSessionRoot)!;
      expect(secondRegistry.sources.filter(source => source.directory.canonicalPath === canonicalSessionRoot)).toHaveLength(1);
      expect(BigInt(secondRegistry.generation)).toBe(BigInt(firstRegistry.generation) + 1n);
      expect(secondSource.sourceId).not.toBe(firstSource.sourceId);
      expect(secondSource.directory).toEqual({ ...firstSource.directory, device: String(statSync(sessionRoot, { bigint: true }).dev) });
      expect(existsSync(join(configDir, 'crashes'))).toBe(false);
    } finally {
      await server.close();
    }
  }, 20_000);

  itIfCanSpawn('prints degraded capability health to stderr while still returning the chat result', async () => {
    const rootDir = realpathSync(mkdtempSync(join(tmpdir(), 'xiaok-chat-cli-')));
    const configDir = join(rootDir, 'config');
    const homeDir = join(rootDir, 'home');
    const projectDir = join(rootDir, 'project');
    tempDirs.push(rootDir);
    mkdirSync(join(projectDir, '.xiaok'), { recursive: true });
    mkdirSync(homeDir, { recursive: true });
    ensureTestDistPackageJson();

    const server = await withFakeOpenAiServer(async (_req, _body, res) => {
      res.writeHead(200, {
        'content-type': 'text/event-stream',
        connection: 'keep-alive',
        'cache-control': 'no-cache',
      });
      res.write(`data: ${buildStreamingChunk('healthy reply', null)}\n\n`);
      res.write(`data: ${buildStreamingChunk('', 'stop')}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    });

    try {
      writeConfig(configDir, {
        schemaVersion: 1,
        defaultModel: 'custom',
        models: {
          custom: {
            baseUrl: server.baseUrl,
            apiKey: 'test-key',
            model: 'gpt-smoke',
          },
        },
        defaultMode: 'interactive',
        contextBudget: 4000,
        channels: {},
      });
      writePlugin(projectDir, 'broken-platform', {
        name: 'broken-platform',
        version: '1.0.0',
        commands: [],
        mcpServers: [
          {
            name: 'broken-docs',
            type: 'stdio',
            command: process.execPath,
            args: ['-e', 'process.exit(1)'],
          },
        ],
      });

      const { stdout, stderr } = await execFileAsync(
        process.execPath,
        ['--import', profileAccountChildSetupPath, cliEntryPath, 'chat', '--auto', '--json', '只回复 healthy reply'],
        {
          cwd: projectDir,
          env: {
            ...process.env,
            HOME: homeDir,
            XIAOK_CONFIG_DIR: configDir,
            XIAOK_TEST_ACCOUNT_HOME: homeDir,
          },
        },
      );

      expect(JSON.parse(stdout)).toMatchObject({
        text: 'healthy reply',
      });
      expect(stderr).toContain('[platform] degraded capabilities detected');
      expect(stderr).toContain('mcp:broken-docs degraded');
    } finally {
      await server.close();
    }
  }, 10_000);
});
