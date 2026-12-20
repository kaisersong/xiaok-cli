// xiaok-cli 行为 Eval 基准 —— P0 自动化子集运行器（纯 Node ESM，零外部依赖）
// 落仓位置：xiaok-cli/scripts/evals/behavior-baseline/run-p0-eval.mjs
//
// 用法（在 xiaok-cli 仓库根目录）：
//   node scripts/evals/behavior-baseline/run-p0-eval.mjs --mode pr|daily|targeted [--evals E01,E02,E04,E05] [--max-retries 2] [--out <目录或 .json 文件>] [--repo-root <路径>] [--runner box|ci-hosted|kmm|cloud-mac|local] [--dry-run]
//
// 覆盖范围：
//   E01/E02/E04 只跑渲染层组件回归；签名包 500ms 窗口级实测与授权前帧序列、打包态确认交付由 kmm 发版验收承担。
//   E05 只在 macOS 上运行；其他平台诚实记 not_run。
import { existsSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, gitInfo, runEval, buildReport, writeOutputs, stripAnsi } from './eval-runner-lib.mjs';

const REPO = 'kaisersong/xiaok-cli';
const here = dirname(fileURLToPath(import.meta.url));

const HELP = [
  'usage: node scripts/evals/behavior-baseline/run-p0-eval.mjs --mode pr|daily|targeted',
  '       [--evals E01,E02,E04,E05] [--max-retries 0..2] [--out <dir|file.json>]',
  '       [--repo-root <path>] [--runner box|ci-hosted|kmm|cloud-mac|local] [--dry-run]',
].join('\n');

function vitest(files, extra = []) {
  return (ctx) => ({ cmd: process.execPath, args: ['node_modules/vitest/vitest.mjs', 'run', ...extra, ...files], cwd: join(ctx.root, 'desktop') });
}

function desktopDepsMissing(ctx) {
  if (!existsSync(join(ctx.root, 'desktop', 'node_modules', 'vitest', 'vitest.mjs'))) {
    return { reason: 'desktop/node_modules/vitest 不存在，请先在 desktop 执行依赖安装（npm ci）', category: 'env_runner' };
  }
  return null;
}

function missingFiles(ctx, files) {
  const miss = files.filter(f => !existsSync(join(ctx.root, 'desktop', f)));
  return miss.length ? { reason: '测试文件不存在：' + miss.join(', '), category: 'env_runner' } : null;
}

// vitest 退出码为 0 但全部用例 skipped 时，不能算通过
function vitestClassify(r) {
  const out = stripAnsi(r.output);
  if (r.exitCode !== 0) return { outcome: 'fail' };
  const m = out.match(/Tests\s+(?:(\d+) failed\s*\|\s*)?(?:(\d+) passed)?\s*\|?\s*(?:(\d+) skipped)?/);
  const passed = m && m[2] ? Number(m[2]) : null;
  if (/No test files found/.test(out)) return { outcome: 'not_run', reason: 'vitest 未找到测试文件', category: 'env_runner' };
  if (passed === 0) return { outcome: 'not_run', reason: '没有用例实际执行（全部 skipped）', category: 'env_runner' };
  return { outcome: 'pass' };
}

const ONCE = { pr: 1, daily: 1, targeted: 1 };
const FIVE = { pr: 1, daily: 5, targeted: 5 };

const DEFS = {
  E01: {
    id: 'E01', title: '打开已有会话，首屏在门禁时间内出现（组件级回归）', priority: 'P0', repeat: ONCE,
    files: ['tests/renderer/chat-shell-open-first-paint.test.tsx'],
    scopeNote: '仅组件级回归；500ms 门禁须在 kmm 签名包上以窗口级抓帧判定（冷启动首开、兄弟会话点回各连续 5 次，帧间隔 ≤150ms）',
  },
  E02: {
    id: 'E02', title: 'Main 授权前不得绘制缓存正文（组件级回归）', priority: 'P0', repeat: ONCE,
    files: ['tests/renderer/chatshell-pr283-block-gates.test.tsx', 'tests/renderer/chat-shell-open-first-paint.test.tsx'],
    scopeNote: '仅组件级回归；签名包上授权前帧序列检查由 kmm 发版验收承担',
  },
  E04: {
    id: 'E04', title: '「确认交付」走最终交付物审批（组件级回归）', priority: 'P0', repeat: ONCE,
    files: ['tests/renderer/project-intervention-actions.test.tsx'],
    scopeNote: '仅组件级回归；签名包上连续 3 个独立项目的「确认交付」实测由 kmm 发版验收承担',
  },
  E05: {
    id: 'E05', title: 'macOS Node 24 上 kswarm 业务退休与服务关闭', priority: 'P0', repeat: FIVE,
    files: ['tests/main/kswarm-owned-preparation-service.test.ts', 'tests/main/kswarm-uninstalled-candidate.test.ts'],
    extra: ['--maxWorkers=1', '--minWorkers=1'],
    macosOnly: true,
    scopeNote: '与 CI 步骤「Uninstalled candidate and owned preparation boundaries (macOS)」命令一致；daily/targeted 连续 5 次，普通 PR 1 次',
  },
};

for (const d of Object.values(DEFS)) {
  d.command = vitest(d.files, d.extra || []);
  d.classify = (r) => {
    const out = stripAnsi(r.output);
    if (d.id === 'E05' && /kswarm_business_retirement_failed|kswarm_service_close_unconfirmed/.test(out) && r.exitCode === 0) {
      return { outcome: 'fail', reason: '退出码为 0 但日志出现 kswarm_business_retirement_failed / kswarm_service_close_unconfirmed', category: 'code_regression' };
    }
    return vitestClassify(r);
  };
  d.precheck = (ctx) => {
    if (d.macosOnly && process.platform !== 'darwin') {
      return { reason: 'E05 为 macOS 专属项，当前平台 ' + process.platform + ' 不能给出 macOS 结论；以 CI macos-15（Node 24）结果为准', category: 'env_runner' };
    }
    return desktopDepsMissing(ctx) || missingFiles(ctx, d.files);
  };
}

async function main() {
  let opts;
  try { opts = parseArgs(process.argv.slice(2), { evals: ['E01', 'E02', 'E04', 'E05'] }); }
  catch (e) { console.error(String(e.message)); console.error(HELP); process.exit(2); }
  if (opts.help) { console.log(HELP); return; }
  const unknown = opts.evals.filter(id => !DEFS[id]);
  if (unknown.length) { console.error('本运行器不支持：' + unknown.join(',') + '（支持 E01,E02,E04,E05）'); process.exit(2); }

  const root = resolve(opts.repoRoot || join(here, '..', '..', '..'));
  if (!existsSync(join(root, 'desktop', 'package.json'))) { console.error('不是 xiaok-cli 仓库根目录：' + root + '（可用 --repo-root 指定）'); process.exit(2); }
  const git = gitInfo(root);
  const stamp = new Date(Date.now() + 8 * 3600 * 1000).toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 13);
  const defaultDir = join(root, '.eval-reports', 'behavior-baseline', git.commit.slice(0, 8), opts.mode + '-' + stamp);
  const outBase = opts.out ? (opts.out.endsWith('.json') ? dirname(resolve(opts.out)) : resolve(opts.out)) : defaultDir;
  const evidenceDir = join(outBase, 'evidence');
  const { mkdirSync } = await import('node:fs');
  mkdirSync(evidenceDir, { recursive: true });
  const ctx = { root, opts, git, evidenceDir };

  const items = [];
  for (const id of opts.evals) items.push(await runEval(DEFS[id], ctx));
  const report = buildReport({ repo: REPO, ctx, items });
  const { jsonPath, mdPath } = writeOutputs(report, opts.out, defaultDir);
  console.log(JSON.stringify({ report: jsonPath, summary: mdPath, gate_decision: report.summary.gate_decision, counts: report.summary }));
  process.exitCode = report.summary.gate_decision === 'allow_cto_review' ? 0 : 1;
}

main().catch(e => { console.error(e && e.stack || e); process.exit(2); });
