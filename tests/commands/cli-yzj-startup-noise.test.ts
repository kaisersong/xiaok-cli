import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const roots: string[] = [];
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true, maxRetries: 3 }); });

function runCli(args: string[]) {
  const configDir = mkdtempSync(join(tmpdir(), 'xiaok-yzj-noise-'));
  roots.push(configDir);
  return spawnSync(process.execPath, [join(process.cwd(), 'dist/index.js'), ...args], {
    encoding: 'utf8',
    env: {
      ...process.env,
      XIAOK_CONFIG_DIR: configDir,
      PATH: process.platform === 'win32' ? 'C:\\Windows\\System32' : '/usr/bin:/bin',
    },
    timeout: 15000,
  });
}

describe('ordinary CLI commands stay silent when Yunzhijia CLI is absent', () => {
  it.each([['--version'], ['--help']])('does not print the missing Yunzhijia warning for %j', (...args) => {
    const result = runCli(args);
    expect(result.status).toBe(0);
    expect(`${result.stderr}${result.stdout}`).not.toContain('云之家 CLI 不可用');
  });
});
