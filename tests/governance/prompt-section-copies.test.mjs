import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';

const checker = resolve('scripts/check-prompt-section-copies.mjs');
const roots = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function tempFile(name, source) {
  const root = mkdtempSync(join(tmpdir(), 'xiaok-prompt-'));
  roots.push(root);
  const path = join(root, name);
  writeFileSync(path, source);
  return path;
}
function check(args) {
  return spawnSync(process.execPath, [checker, ...args], { encoding: 'utf8' });
}

const duplicate = `export function getUsingToolsSection(concise = false): string {
  if (concise) return ["# Using your tools", "Prefer Read."].join("\\n");
  return ["# Using your tools", "Use Read before shell."].join("\\n");
}
`;

test('rejects a concise copy of the same prompt heading', () => {
  const result = check(['--file', tempFile('using-tools.ts', duplicate)]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /"# Using your tools" 写了 2 次/);
  assert.match(result.stderr, /不要在原文旁边再放一份精简副本/);
});

test('allows one heading plus a different subheading', () => {
  const source = 'export const text = ["# Using your tools", "## Structural-first reading"].join("\\n");\n';
  assert.equal(check(['--file', tempFile('using-tools.ts', source)]).status, 0);
});

test('current prompt sections keep one copy of each heading', () => {
  const result = check(['--root', resolve('.')]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /one copy of each heading/);
});

test('recorded #289 section file 91078e7b fails when that object is in this clone', () => {
  const sha = '91078e7bc8b4edfa405cfa96ddd0be221611ec99';
  if (spawnSync('git', ['cat-file', '-e', `${sha}^{commit}`], { encoding: 'utf8' }).status !== 0) return;
  const source = execFileSync('git', ['show', `${sha}:src/ai/prompts/sections/using-tools.ts`], { encoding: 'utf8' });
  const result = check(['--file', tempFile('using-tools.ts', source)]);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /"# Using your tools" 写了 2 次/);
  assert.match(result.stderr, /不要在原文旁边再放一份精简副本/);
});
