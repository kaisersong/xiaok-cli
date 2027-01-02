#!/usr/bin/env node
// 发布门禁：核对 `npm run pack:cli` 打出的 .tgz 里的 dist/ 与「当前提交从源码重建」的结果一致。
// 原因：pack:cli 不会先 build，仓库里已跟踪的 dist/ 可能是旧的（见台账：发布门禁以最终安装包为准）。
// 用法：node scripts/verify-pack-dist.mjs --tgz <xiaokcode-x.y.z.tgz> [--repo <dir>] [--ref <git ref，默认 HEAD>]
// 不改动 --repo 的工作区：用 git archive 导出到临时目录后在那里 build。退出码非 0 表示不得发布。
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(name); return i < 0 ? fallback : args[i + 1]; };
const tgz = opt('--tgz');
const repo = resolve(opt('--repo', process.cwd()));
const ref = opt('--ref', 'HEAD');
if (!tgz || !existsSync(tgz)) { console.error('用法：--tgz <path> [--repo <dir>] [--ref <ref>]；tgz 不存在'); process.exit(2); }

// 重建时会变、或由打包步骤另行放入，不参与逐文件比较。
const IGNORE_DIFF = [/^build-info\.(js|d\.ts)$/];
const ALLOWED_TGZ_ONLY = [/^runtime\/verification\/native\/win32-[^/]+\//];
// 必须不再出现 / 必须存在的关键内容（授权修复的代表性证据）。
const FORBIDDEN = [{ file: 'commands/chat.js', text: 'onPromptOverride: async () => true', why: '云之家工具确认自动批准（P0-1）' }];
const REQUIRED_FILES = [
  {file:'runtime/native/win32-x64/windows_owner_security.node',why:'Windows活动存储ACL和进程身份原生模块'},
  {file:'runtime/native/win32-x64/windows_owner_security.json',why:'Windows原生模块来源与产物哈希'},
  { file: 'commands/project-rule-adoption.js', why: '项目放行规则需本机采纳（P0-3）' },
];
const REQUIRED_STRINGS = [
  { file: 'ai/permissions/workspace.js', text: 'realpathSync', why: '路径检查解析真实路径（P0-4）' },
];

const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex');
function walk(root, dir = root, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(root, full, out); else out.push(relative(root, full).split('\\').join('/'));
  }
  return out;
}
const run = (cmd, argv, cwd) => execFileSync(cmd, argv, { cwd, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 });

const scratch = mkdtempSync(join(tmpdir(), 'verify-pack-dist-'));
const failures = [];
try {
  const src = join(scratch, 'src'); const pkg = join(scratch, 'pkg');
  mkdirSync(src, { recursive: true }); mkdirSync(pkg, { recursive: true });
  // Resolve once and pass the commit/archive as data, without shell expansion.
  const sha1 = run('git', ['rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`], repo).toString().trim();
  const archive = run('git', ['archive', '--format=tar', sha1], repo);
  execFileSync('tar', ['-x', '-C', src], { input: archive, stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 1 << 28 });
  run('tar', ['-xzf', resolve(tgz), '-C', pkg], repo);
  const nm = join(repo, 'node_modules');
  if (!existsSync(nm)) throw new Error(`${nm} 不存在，先在 --repo 里 npm ci`);
  symlinkSync(nm, join(src, 'node_modules'));
  run('npm', ['run', 'build'], src);

  const rebuilt = join(src, 'dist'); const packed = join(pkg, 'package', 'dist');
  const a = new Set(walk(rebuilt)); const b = new Set(walk(packed));
  for (const f of a) {
    if (IGNORE_DIFF.some(re => re.test(f))) continue;
    if (!b.has(f)) failures.push(`包内缺少：dist/${f}`);
    else if (sha(join(rebuilt, f)) !== sha(join(packed, f))) failures.push(`内容不同：dist/${f}`);
  }
  for (const f of b) if (!a.has(f) && !ALLOWED_TGZ_ONLY.some(re => re.test(f))) failures.push(`包内多出（重建结果没有）：dist/${f}`);
  for (const r of REQUIRED_FILES) if (!b.has(r.file)) failures.push(`缺少关键文件 dist/${r.file}（${r.why}）`);
  for (const r of REQUIRED_STRINGS) if (!b.has(r.file) || !readFileSync(join(packed, r.file), 'utf8').includes(r.text)) failures.push(`dist/${r.file} 缺少「${r.text}」（${r.why}）`);
  for (const r of FORBIDDEN) if (b.has(r.file) && readFileSync(join(packed, r.file), 'utf8').includes(r.text)) failures.push(`dist/${r.file} 仍含「${r.text}」（${r.why}）`);
  const want = JSON.parse(readFileSync(join(src, 'package.json'), 'utf8')).version;
  const manifest = JSON.parse(readFileSync(join(pkg, 'package', 'package.json'), 'utf8'));
  const got = manifest.version;
  const blood = join(src, 'native', 'blood');
  const payload = join(blood, 'payload');
  if (existsSync(join(payload, 'artifacts.json'))) {
    if (manifest.bin?.xiaok !== 'native/entry.exe' || manifest.bin?.['xiaok-classic'] !== 'dist/index.js'
        || manifest.scripts?.preinstall !== 'node native/select.cjs') failures.push('缺少原生入口、兼容入口或安装脚本');
    const expected = new Map(walk(payload).map(f => [f, join(payload, f)]));
    expected.set('entry.exe', join(blood, 'compat.cjs'));
    expected.set('select.cjs', join(blood, 'select.cjs'));
    const installed = join(pkg, 'package', 'native');
    const present = new Set(existsSync(installed) ? walk(installed) : []);
    for (const [file, source] of expected) {
      if (!present.has(file) || sha(source) !== sha(join(installed, file))) failures.push(`缺失或内容不同：native/${file}`);
    }
    for (const file of present) if (!expected.has(file)) failures.push(`包内多出：native/${file}`);
    console.log(`原生入口和资源 ${present.size}/${expected.size} 个，逐文件核对`);
  }
  if (want !== got) failures.push(`版本不一致：源码 ${want}，包内 ${got}`);
  console.log(`检查对象：${tgz}\n对照提交：${sha1}\n重建文件 ${a.size} 个，包内 dist 文件 ${b.size} 个，版本 ${got}`);
} catch (error) {
  failures.push(`脚本执行失败：${error instanceof Error ? error.message : String(error)}`);
} finally { rmSync(scratch, { recursive: true, force: true }); }

if (failures.length) { console.error(`\n不通过（${failures.length} 项）：`); for (const f of failures.slice(0, 60)) console.error(` - ${f}`); if (failures.length > 60) console.error(` … 另有 ${failures.length - 60} 项`); process.exit(1); }
console.log('通过：包内 dist/ 与重建结果一致（build-info 与 win32 absence 文件除外），关键修复在。');
