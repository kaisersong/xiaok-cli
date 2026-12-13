#!/usr/bin/env node
// One release version across root and desktop. A feature change must not
// carry a lower or partial version bump (PR #289, 3c0bbe37).
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const VERSION_FILES = [
  'package.json',
  'package-lock.json',
  'desktop/package.json',
  'desktop/package-lock.json',
];

const FIELD_SPECS = [
  ['package.json', pkg => pkg.version],
  ['package-lock.json', pkg => pkg.version],
  ['package-lock.json packages[""]', pkg => pkg.packages?.['']?.version],
  ['desktop/package.json', pkg => pkg.version],
  ['desktop/package-lock.json', pkg => pkg.version],
  ['desktop/package-lock.json packages[""]', pkg => pkg.packages?.['']?.version],
];

function git(root, args) {
  return spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' });
}

function parseReleaseVersion(version) {
  if (typeof version !== 'string') return null;
  const match = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(version);
  return match ? match.slice(1).map(Number) : null;
}

function compareReleaseVersions(left, right) {
  const a = parseReleaseVersion(left);
  const b = parseReleaseVersion(right);
  if (!a || !b) return null;
  for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return a[i] > b[i] ? 1 : -1;
  return 0;
}

function fieldsFromPackageData(dataByFile) {
  return FIELD_SPECS.map(([label, read]) => {
    const file = label.split(' ')[0];
    return { label, version: dataByFile[file] ? read(dataByFile[file]) : undefined };
  });
}

export function readVersionFields(root) {
  const dataByFile = {};
  for (const file of VERSION_FILES) dataByFile[file] = JSON.parse(readFileSync(join(root, file), 'utf8'));
  return fieldsFromPackageData(dataByFile);
}

function readVersionFieldsAt(root, rev) {
  const dataByFile = {};
  for (const file of VERSION_FILES) {
    const shown = git(root, ['show', `${rev}:${file}`]);
    if (shown.status !== 0) return null;
    dataByFile[file] = JSON.parse(shown.stdout);
  }
  return fieldsFromPackageData(dataByFile);
}

function singleVersion(fields) {
  const versions = fields.map(field => field.version);
  if (versions.some(version => !parseReleaseVersion(version))) return null;
  return new Set(versions).size === 1 ? versions[0] : null;
}

function resolveBase(root) {
  const master = git(root, ['rev-parse', '--verify', '--quiet', 'origin/master']);
  const masterRev = master.status === 0 ? master.stdout.trim() : null;
  if (masterRev) {
    const base = git(root, ['merge-base', 'HEAD', masterRev]);
    const rev = base.stdout?.trim();
    if (base.status === 0 && rev) return { rev, masterRev };
  }
  const parent = git(root, ['rev-parse', '--verify', '--quiet', 'HEAD^1']);
  const rev = parent.stdout?.trim();
  if (parent.status === 0 && rev) return { rev: 'HEAD^1', masterRev };
  return null;
}

function changedPaths(root, rev) {
  const diff = git(root, ['diff', '--name-only', '--diff-filter=ACDMRT', rev]);
  if (diff.status !== 0) return null;
  return diff.stdout.split(/\r?\n/).map(path => path.trim().replaceAll('\\', '/')).filter(Boolean);
}

export function versionErrors({ fields, baselineFields = null, masterFields = null, changedPaths: paths = null }) {
  const errors = [];
  const head = singleVersion(fields);
  if (!head) {
    const detail = fields.map(field => `${field.label}=${field.version ?? 'missing'}`).join(', ');
    errors.push(`版本号必须在 package.json、desktop/package.json 和两份 lockfile（含 packages[""]）里相同，并且是 x.y.z。当前：${detail}。修正：撤销这次版本修改；要升版本时，四份清单一起改到同一个、比基线和主干都更高的 x.y.z。`);
  }
  const baseline = baselineFields ? singleVersion(baselineFields) : null;
  const master = masterFields ? singleVersion(masterFields) : null;
  if (baselineFields && !baseline) errors.push('基线提交的四份版本号不一致。修正：先让基线的 package.json、desktop/package.json 和两份 lockfile 对齐，再改版本。');
  if (baseline && master) {
    const lowered = fields.filter((field, index) => field.version !== baselineFields[index]?.version
      && compareReleaseVersions(field.version, master) < 0);
    if (lowered.length) errors.push(`${lowered.map(field => `${field.label} 改成了 ${field.version}`).join('；')}，低于主干 ${master}。修正：撤销版本修改。不要在功能分支里写成比主干更低的版本。`);
  }
  if (!baseline || !head || compareReleaseVersions(head, baseline) === 0) return errors;
  if (compareReleaseVersions(head, baseline) < 0) errors.push(`版本号不能比基线低。基线是 ${baseline}，当前是 ${head}。修正：撤销版本修改，保持 ${baseline}。`);
  if (paths == null) {
    errors.push('版本号相对基线有变化，但列不出改动文件。修正：在有完整 git 基线的目录里重跑 node scripts/check-package-versions.mjs。');
    return errors;
  }
  const extra = paths.filter(path => !VERSION_FILES.includes(path));
  if (extra.length) errors.push(`版本号变更不能夹带其它文件：${extra.join(', ')}。修正：把版本修改从功能改动里拿出去，单独提交这四份清单：${VERSION_FILES.join(', ')}。`);
  const missing = VERSION_FILES.filter(path => !paths.includes(path));
  if (missing.length) errors.push(`版本号变更必须同时修改 ${missing.join(', ')}。修正：四份清单一起改。`);
  return errors;
}

export function checkPackageVersions(root) {
  const fields = readVersionFields(root);
  const base = resolveBase(root);
  if (!base) return versionErrors({ fields });
  const baselineFields = readVersionFieldsAt(root, base.rev);
  const masterFields = base.masterRev ? readVersionFieldsAt(root, base.masterRev) : null;
  return versionErrors({ fields, baselineFields, masterFields, changedPaths: changedPaths(root, base.rev) });
}

function parseRoot(argv) {
  const index = argv.indexOf('--root');
  if (index === -1) return process.cwd();
  const root = argv[index + 1];
  if (!root) throw new Error('Usage: check-package-versions.mjs [--root <dir>]');
  return root;
}

export function main(argv = process.argv.slice(2)) {
  try {
    const errors = checkPackageVersions(parseRoot(argv));
    if (errors.length) {
      for (const error of errors) console.error(error);
      return 1;
    }
    const version = singleVersion(readVersionFields(parseRoot(argv)));
    console.log(`package versions ${version}`);
    return 0;
  } catch (error) {
    console.error(`无法核对版本号：${error.message}。修正：恢复 package.json、desktop/package.json 和两份 lockfile 的 x.y.z 版本字段。`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = main();
