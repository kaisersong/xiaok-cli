import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { findDesktopRuntimeDependencyViolations } from '../../scripts/check-desktop-runtime-dependencies.mjs';

const repo = fileURLToPath(new URL('../..', import.meta.url));
const roots = [];
afterEach(() => { for (const path of roots.splice(0)) rmSync(path, { recursive: true, force: true }); });

function put(root, path, text) {
  const abs = join(root, path);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, text);
}

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'xiaok-desktop-deps-'));
  roots.push(root);
  return root;
}

function names(root) {
  return findDesktopRuntimeDependencyViolations(root).violations.map((violation) => violation.name);
}

test('dynamic import and createRequire aliases count as packaged main imports; comments do not', () => {
  const root = fixture();
  put(root, 'desktop/package.json', JSON.stringify({
    dependencies: { 'electron-updater': '1.0.0', '@napi-rs/keyring': '2.1.2', '@yunzhijia/cli': '0.1.8', clsx: '2.1.1' },
  }));
  put(root, 'desktop/electron/updater.ts', "export async function load(){ const pkg = await import('electron-updater'); return pkg; }\n");
  put(root, 'src/utils/fixed-keyring-native.ts', "import { createRequire } from 'node:module';\nconst sourceRequire = createRequire(import.meta.url);\nexport const entry = sourceRequire.resolve('@napi-rs/keyring/package.json');\n");
  put(root, 'src/runtime/bundled-yzj-cli.ts', "import { createRequire } from 'node:module';\nexport const root = createRequire(import.meta.url).resolve('@yunzhijia/cli/package.json');\n");
  put(root, 'desktop/renderer/src/lib/utils.ts', "import { clsx } from 'clsx';\nexport const cn = clsx;\n// import 'electron-updater'\nconst note = \"from '@napi-rs/keyring'\";\n");
  const { violations } = findDesktopRuntimeDependencyViolations(root);
  assert.deepEqual(violations.map((violation) => violation.name), ['clsx']);
  assert.equal(violations[0].kind, 'renderer-only');
  assert.match(violations[0].evidence, /desktop\/renderer\/src\/lib\/utils\.ts$/);
  assert.match(violations[0].message, /Move clsx from dependencies to devDependencies/);
});

test('a const string passed to import() counts as a packaged main import', () => {
  const root = fixture();
  put(root, 'desktop/package.json', JSON.stringify({ dependencies: { 'sherpa-onnx-node': '1.13.4' } }));
  put(root, 'desktop/electron/meeting-sherpa-onnx-transcriber.ts', "export async function loadSherpaOnnxRuntime(){ const moduleName = 'sherpa-onnx-node'; return await import(moduleName); }\n");
  put(root, 'desktop/renderer/src/app.tsx', 'export const view = 1;\n');
  assert.deepEqual(names(root), []);
});

test('a let binding passed to import() does not keep a renderer package in production dependencies', () => {
  const root = fixture();
  put(root, 'desktop/package.json', JSON.stringify({ dependencies: { clsx: '2.1.1' } }));
  put(root, 'desktop/electron/leak.ts', "let moduleName = 'clsx';\nexport const loaded = import(moduleName);\n");
  put(root, 'desktop/renderer/src/lib/utils.ts', "import { clsx } from 'clsx';\nexport const cn = clsx;\n");
  const { violations } = findDesktopRuntimeDependencyViolations(root);
  assert.deepEqual(violations.map((violation) => violation.name), ['clsx']);
  assert.equal(violations[0].kind, 'renderer-only');
});

test('a type-only main import does not keep a renderer package in production dependencies', () => {
  const root = fixture();
  put(root, 'desktop/package.json', JSON.stringify({ dependencies: { zod: '1.0.0' } }));
  put(root, 'desktop/electron/types.ts', "import type { ZodType } from 'zod';\nexport type Box = ZodType;\n");
  put(root, 'desktop/renderer/src/app.tsx', "import { z } from 'zod';\nexport const schema = z;\n");
  const { violations } = findDesktopRuntimeDependencyViolations(root);
  assert.equal(violations.length, 1);
  assert.equal(violations[0].kind, 'renderer-only');
  assert.equal(violations[0].name, 'zod');
});

test('an unused dependency is removed rather than moved', () => {
  const root = fixture();
  put(root, 'desktop/package.json', JSON.stringify({ dependencies: { 'class-variance-authority': '0.7.1', openai: '1.0.0' } }));
  put(root, 'src/ai/adapters/openai.ts', "import OpenAI from 'openai';\nexport const client = OpenAI;\n");
  put(root, 'desktop/renderer/src/app.tsx', "export const view = 1;\n");
  const { violations } = findDesktopRuntimeDependencyViolations(root);
  assert.deepEqual(violations.map((violation) => violation.name), ['class-variance-authority']);
  assert.equal(violations[0].kind, 'unused');
  assert.match(violations[0].message, /Remove class-variance-authority from dependencies/);
});

test('devDependencies are outside the production pack check', () => {
  const root = fixture();
  put(root, 'desktop/package.json', JSON.stringify({
    dependencies: { openai: '1.0.0' },
    devDependencies: { '@tanstack/react-query': '5.0.0', clsx: '2.1.1' },
  }));
  put(root, 'src/ai/adapters/openai.ts', "import OpenAI from 'openai';\nexport const client = OpenAI;\n");
  put(root, 'desktop/renderer/src/main.tsx', "import { QueryClient } from '@tanstack/react-query';\nimport { clsx } from 'clsx';\nexport const client = QueryClient;\nexport const cn = clsx;\n");
  assert.deepEqual(names(root), []);
});

test('a missing source tree fails instead of declaring every dependency unused', () => {
  const root = fixture();
  put(root, 'desktop/package.json', JSON.stringify({ dependencies: { openai: '1.0.0' } }));
  assert.throws(() => findDesktopRuntimeDependencyViolations(root), /no source files/);
});

test('a non-object dependencies field fails instead of passing', () => {
  const root = fixture();
  put(root, 'desktop/package.json', JSON.stringify({ dependencies: ['openai'] }));
  put(root, 'src/index.ts', 'export const value = 1;\n');
  assert.throws(() => findDesktopRuntimeDependencyViolations(root), /dependencies is not an object/);
});

function redactGit(text) {
  return String(text ?? '').replace(/https:\/\/[^@\s]+@/g, 'https://').replace(/x-access-token:[^\s]+/g, 'x-access-token:redacted');
}

// Actions checks out with depth 1. GitHub only serves a raw commit to
// `git fetch` when the argument is the full 40-character SHA.
const HISTORICAL_COMMITS = {
  slim: '890c6504ad802e06792d38910b09773b62964dd2',
  reactQuery: '0c6c0632f644b218bb99647bcb85c55ae628d9c4',
  cultUi: 'e1db0dd48c97e51c1b67728318c54be65227dcf4',
};

function fetchHistorical(rev) {
  const remote = spawnSync('git', ['-C', repo, 'remote', 'get-url', 'origin'], { encoding: 'utf8' });
  if (remote.status !== 0) throw new Error(`historical commit ${rev} is not available and origin is unknown`);
  const source = mkdtempSync(join(tmpdir(), 'xiaok-deps-git-'));
  roots.push(source);
  const init = spawnSync('git', ['init', '--quiet', source], { encoding: 'utf8' });
  if (init.status !== 0) throw new Error(redactGit(init.stderr) || 'git init failed');
  const header = spawnSync('git', ['-C', repo, 'config', '--local', '--get', 'http.https://github.com/.extraheader'], { encoding: 'utf8' });
  if (header.status === 0 && header.stdout.trim()) {
    const configured = spawnSync('git', ['-C', source, 'config', 'http.https://github.com/.extraheader', header.stdout.trim()], { encoding: 'utf8' });
    if (configured.status !== 0) throw new Error(redactGit(configured.stderr) || 'git config failed');
  }
  const fetched = spawnSync('git', ['-C', source, 'fetch', '--no-tags', '--depth=1', remote.stdout.trim(), rev], { encoding: 'utf8' });
  if (fetched.status !== 0) throw new Error(`cannot fetch ${rev}: ${redactGit(fetched.stderr)}`);
  return source;
}

function violationsAt(source, tree) {
  const present = ['desktop/package.json', 'desktop/electron', 'desktop/shared', 'desktop/renderer/src', 'src']
    .filter((path) => spawnSync('git', ['-C', source, 'cat-file', '-e', `${tree}:${path}`], { stdio: 'ignore' }).status === 0);
  assert.ok(present.includes('desktop/package.json'));
  const archive = spawnSync('git', ['-C', source, 'archive', tree, '--', ...present], { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 });
  if (archive.status !== 0) throw new Error(redactGit(archive.stderr) || archive.error?.message || 'git archive failed');
  const dir = mkdtempSync(join(tmpdir(), 'xiaok-desktop-deps-'));
  roots.push(dir);
  const extracted = spawnSync('tar', ['-x', '-C', dir], { input: archive.stdout, maxBuffer: 64 * 1024 * 1024 });
  if (extracted.status !== 0) throw new Error(extracted.stderr.toString() || 'tar extract failed');
  return findDesktopRuntimeDependencyViolations(dir).violations;
}

function materialize(rev) {
  if (spawnSync('git', ['-C', repo, 'cat-file', '-e', `${rev}^{commit}`], { stdio: 'ignore' }).status === 0) return violationsAt(repo, rev);
  return violationsAt(fetchHistorical(rev), 'FETCH_HEAD');
}

test('890c6504 left only main-process packages in desktop dependencies', () => {
  assert.deepEqual(materialize(HISTORICAL_COMMITS.slim).map((violation) => violation.name), []);
});

test('a depth-1 fetch of 890c6504 still has no renderer production dependency', () => {
  assert.deepEqual(violationsAt(fetchHistorical(HISTORICAL_COMMITS.slim), 'FETCH_HEAD').map((violation) => violation.name), []);
});

test('0c6c0632 put @tanstack/react-query back into dependencies for a renderer import', () => {
  const violations = materialize(HISTORICAL_COMMITS.reactQuery);
  const hit = violations.find((violation) => violation.name === '@tanstack/react-query');
  assert.ok(hit, violations.map((violation) => `${violation.name}:${violation.kind}`).join(','));
  assert.equal(hit.kind, 'renderer-only');
  assert.match(hit.evidence, /desktop\/renderer\/src\/main\.tsx$/);
  assert.match(hit.message, /Move @tanstack\/react-query from dependencies to devDependencies/);
  for (const name of ['electron-updater', 'fast-glob', 'openai']) {
    assert.equal(violations.some((violation) => violation.name === name), false, name);
  }
});

test('e1db0dd4 added renderer packages and an unused package to dependencies', () => {
  const byName = new Map(materialize(HISTORICAL_COMMITS.cultUi).map((violation) => [violation.name, violation]));
  assert.equal(byName.get('clsx')?.kind, 'renderer-only');
  assert.match(byName.get('clsx')?.evidence ?? '', /desktop\/renderer\/src\/lib\/utils\.ts$/);
  assert.equal(byName.get('tailwind-merge')?.kind, 'renderer-only');
  assert.equal(byName.get('class-variance-authority')?.kind, 'unused');
  assert.match(byName.get('class-variance-authority')?.message ?? '', /Remove class-variance-authority from dependencies/);
});

test('the working tree no longer packs renderer-only or unused desktop dependencies', () => {
  assert.deepEqual(names(repo), []);
});
