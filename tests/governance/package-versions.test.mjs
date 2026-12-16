import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';

const checker = resolve('scripts/check-package-versions.mjs');
const roots = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function git(root, ...args) {
  return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' });
}
function put(root, path, content) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}
function versions(version) {
  const pkg = JSON.stringify({ name: 'fixture', version }) + '\n';
  const lock = JSON.stringify({ name: 'fixture', version, packages: { '': { version } } }) + '\n';
  return { pkg, lock };
}
function writeVersions(root, rootVersion, desktopVersion = rootVersion) {
  const rootFiles = versions(rootVersion);
  const desktopFiles = versions(desktopVersion);
  put(root, 'package.json', rootFiles.pkg);
  put(root, 'package-lock.json', rootFiles.lock);
  put(root, 'desktop/package.json', desktopFiles.pkg);
  put(root, 'desktop/package-lock.json', desktopFiles.lock);
}
function repo() {
  const root = mkdtempSync(join(tmpdir(), 'xiaok-versions-'));
  roots.push(root);
  git(root, 'init', '--initial-branch=master');
  git(root, 'config', 'user.name', 'Fixture');
  git(root, 'config', 'user.email', 'fixture@example.invalid');
  git(root, 'config', 'commit.gpgsign', 'false');
  git(root, 'config', 'core.hooksPath', '.disabled-hooks');
  writeVersions(root, '1.6.11');
  put(root, 'src/prompt.ts', 'export const text = "full";\n');
  git(root, 'add', '.');
  git(root, 'commit', '-m', 'base');
  git(root, 'branch', 'start');
  return root;
}
function publishMaster(root, version) {
  git(root, 'checkout', 'master');
  writeVersions(root, version);
  git(root, 'add', '.');
  git(root, 'commit', '-m', `release ${version}`);
  git(root, 'update-ref', 'refs/remotes/origin/master', 'HEAD');
}
function check(root) {
  return spawnSync(process.execPath, [checker, '--root', root], { encoding: 'utf8' });
}

test('rejects the #289 split that sets root to 1.6.12 while desktop stays 1.6.11 and master is 1.6.13', () => {
  const root = repo();
  publishMaster(root, '1.6.13');
  git(root, 'checkout', '-b', 'feature', 'start');
  writeVersions(root, '1.6.12', '1.6.11');
  git(root, 'add', '.');
  git(root, 'commit', '-m', 'partial bump');
  const result = check(root);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /package\.json=1\.6\.12/);
  assert.match(result.stderr, /desktop\/package\.json=1\.6\.11/);
  assert.match(result.stderr, /低于主干 1\.6\.13/);
  assert.match(result.stderr, /撤销这次版本修改/);
});

test('accepts a stale branch that keeps the old version and only changes source', () => {
  const root = repo();
  publishMaster(root, '1.6.13');
  git(root, 'checkout', '-b', 'feature', 'start');
  put(root, 'src/prompt.ts', 'export const text = "shorter";\n');
  git(root, 'add', '.');
  git(root, 'commit', '-m', 'edit prompt');
  assert.equal(check(root).status, 0);
});

test('accepts a version-only increase above master and rejects one mixed with other files', () => {
  const root = repo();
  publishMaster(root, '1.6.13');
  git(root, 'checkout', '-b', 'release', 'master');
  writeVersions(root, '1.6.14');
  git(root, 'add', '.');
  git(root, 'commit', '-m', 'bump');
  assert.equal(check(root).status, 0);
  put(root, 'src/prompt.ts', 'export const text = "also changed";\n');
  git(root, 'add', '.');
  git(root, 'commit', '--amend', '--no-edit');
  const mixed = check(root);
  assert.equal(mixed.status, 1);
  assert.match(mixed.stderr, /不能夹带其它文件：src\/prompt\.ts/);
  assert.match(mixed.stderr, /把版本修改从功能改动里拿出去/);
});

test('rejects a version lowered below its baseline', () => {
  const root = repo();
  publishMaster(root, '1.6.13');
  git(root, 'checkout', '-b', 'downgrade', 'master');
  writeVersions(root, '1.6.12');
  git(root, 'add', '.');
  git(root, 'commit', '-m', 'downgrade');
  const result = check(root);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /不能比基线低/);
  assert.match(result.stderr, /撤销版本修改/);
});

test('current checkout keeps one version and does not move it backwards', () => {
  const result = check(resolve('.'));
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^package versions \d+\.\d+\.\d+\n?$/);
});

test('recorded #289 commit 3c0bbe37 fails when that object is in this clone', () => {
  const sha = '3c0bbe372b0c86ae24523a154a10619e373475d9';
  if (spawnSync('git', ['cat-file', '-e', `${sha}^{commit}`], { encoding: 'utf8' }).status !== 0) return;
  const parent = mkdtempSync(join(tmpdir(), 'xiaok-289-'));
  roots.push(parent);
  const worktree = join(parent, 'wt');
  try {
    git(resolve('.'), 'worktree', 'add', '--detach', worktree, sha);
    const result = check(worktree);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /package\.json=1\.6\.12/);
    assert.match(result.stderr, /desktop\/package\.json=1\.6\.11/);
    assert.match(result.stderr, /低于主干 1\.6\.13/);
  } finally {
    spawnSync('git', ['worktree', 'remove', '--force', worktree], { cwd: resolve('.'), encoding: 'utf8' });
  }
});
