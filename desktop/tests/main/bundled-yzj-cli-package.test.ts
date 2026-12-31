// @vitest-environment node
import { createRequire } from 'node:module';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
const require = createRequire(import.meta.url);
const { verifyPackagedYzjCli } = require('../../scripts/verify-packaged-yzj-cli.cjs');
const roots: string[] = [];
afterEach(() => { for (const dir of roots.splice(0)) rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); });
describe('packaged Yunzhijia CLI', () => {
  it('does not fail packaging when the optional native binary is absent', () => {
    const packageRoot = mkdtempSync(join(tmpdir(), 'packaged yzj missing ')); roots.push(packageRoot);
    mkdirSync(join(packageRoot, 'scripts')); writeFileSync(join(packageRoot, 'package.json'), JSON.stringify({ version: '0.1.8' }));
    writeFileSync(join(packageRoot, 'scripts', 'install.js'), '// fixture');
    expect(verifyPackagedYzjCli({ packageRoot, platform: 'win32', arch: 'x64' })).toMatchObject({ optional: true, present: false });
  });
  it('ships runner and skill resources without requiring a build-time native binary gate', () => {
    const desktop = resolve(process.cwd());
    const builder = JSON.parse(readFileSync(join(desktop, 'electron-builder.json'), 'utf8'));
    const afterPack = readFileSync(join(desktop, 'scripts', 'after-pack.cjs'), 'utf8');
    const nodeChildren = readFileSync(join(desktop, 'scripts', 'verify-packaged-node-children.cjs'), 'utf8');
    expect(builder.extraResources).toContainEqual({ from: '../data/skills/yzj-cli', to: 'skills/yzj-cli' });
    expect(builder.extraResources).toContainEqual({ from: '../data/yzj-cli', to: 'yzj-cli' });
    expect(builder.extraResources).toContainEqual({ from: '../../kswarm/src', to: 'services/kswarm/src', filter: ['**/*.js', '**/*.json', '!**/node_modules/**'] });
    expect(afterPack).not.toContain('await verifyPackagedYzjCli(context)');
    expect(nodeChildren).toContain('packaged_yzj_node_child_skipped');
    expect(JSON.parse(readFileSync(join(desktop, 'package.json'), 'utf8')).version).toBe('2.0.0');
    expect(JSON.parse(readFileSync(join(desktop, '..', 'package.json'), 'utf8')).version).toBe('2.0.0');
  });
});
