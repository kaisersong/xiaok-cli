// 两仓端到端行为 Eval 基准 —— 共用运行逻辑（纯 Node ESM，零外部依赖）
// 落仓位置：<repo>/scripts/evals/behavior-baseline/eval-runner-lib.mjs
// 报告格式：eval-report.v1（见 eval-report.v1.schema.json）
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';

export const SCHEMA_VERSION = 'eval-report.v1';

export function beijingIso(date = new Date()) {
  const shifted = new Date(date.getTime() + 8 * 3600 * 1000);
  return shifted.toISOString().replace(/\.\d{3}Z$/, '+08:00');
}

export function parseArgs(argv, defaults) {
  const opts = { mode: 'pr', evals: null, maxRetries: 2, out: null, repoRoot: null, runner: null, dryRun: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => { const v = argv[++i]; if (v === undefined) throw new Error('missing_value_for_' + a); return v; };
    if (a === '--mode') opts.mode = next();
    else if (a.startsWith('--mode=')) opts.mode = a.slice(7);
    else if (a === '--evals') opts.evals = next();
    else if (a.startsWith('--evals=')) opts.evals = a.slice(8);
    else if (a === '--max-retries') opts.maxRetries = Number(next());
    else if (a.startsWith('--max-retries=')) opts.maxRetries = Number(a.slice(14));
    else if (a === '--out') opts.out = next();
    else if (a.startsWith('--out=')) opts.out = a.slice(6);
    else if (a === '--repo-root') opts.repoRoot = next();
    else if (a === '--runner') opts.runner = next();
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--help' || a === '-h') opts.help = true;
    else throw new Error('unknown_argument: ' + a);
  }
  if (!['pr', 'daily', 'targeted'].includes(opts.mode)) throw new Error('invalid_mode: ' + opts.mode + ' (expected pr|daily|targeted)');
  if (!Number.isInteger(opts.maxRetries) || opts.maxRetries < 0 || opts.maxRetries > 2) throw new Error('invalid_max_retries: must be integer 0..2');
  opts.evals = opts.evals ? opts.evals.split(',').map(s => s.trim().toUpperCase()).filter(Boolean) : defaults.evals.slice();
  return opts;
}

export function gitInfo(root) {
  const run = (args) => { try { return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; } };
  const commit = run(['rev-parse', 'HEAD']);
  const branch = run(['rev-parse', '--abbrev-ref', 'HEAD']);
  const status = run(['status', '--porcelain']);
  return { commit: commit && /^[0-9a-f]{40}$/.test(commit) ? commit : 'unknown', branch, dirty: status === null ? null : status.length > 0 };
}

// 环境故障特征：磁盘/inode 耗尽、依赖缺失、进程被杀等，记 not_run + env_runner
export const ENV_FAILURE_PATTERN = /ENOSPC[^\n]*|Cannot find module '[^']+'|Cannot find package '[^']+'|vitest: not found|npm ERR! code E(NOSPC|NOTFOUND|AI_AGAIN)/;

export function stripAnsi(text) {
  return String(text ?? '').replace(/\u001b\[[0-9;?]*[A-Za-z]/g, '');
}

function summarizeFailure(output, exitCode, signal) {
  const lines = stripAnsi(output).split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const interesting = lines.filter(l => /(FAIL|✗|×|not ok|AssertionError|Error:|timed out|expected|kswarm_\w+|ENOTEMPTY|EPERM)/.test(l));
  const picked = (interesting.length ? interesting : lines.slice(-8)).slice(0, 6);
  const head = signal ? 'signal ' + signal : 'exit ' + exitCode;
  return (head + ' | ' + picked.join(' | ')).slice(0, 1200);
}

export function runCommand(cmd, args, { cwd, env, timeoutMs = 20 * 60 * 1000 }) {
  const started = Date.now();
  const res = spawnSync(cmd, args, {
    cwd, env: { ...process.env, ...(env || {}), FORCE_COLOR: '0', NO_COLOR: '1' },
    encoding: 'utf8', timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024, shell: false,
  });
  const duration = Date.now() - started;
  const output = (res.stdout || '') + '\n' + (res.stderr || '');
  return { exitCode: res.status, signal: res.signal || null, durationMs: duration, output, error: res.error || null, command: [cmd, ...args].join(' ') };
}

/**
 * 运行一个 eval。
 * def: { id, title, priority, repeat: {pr,daily,targeted}, scopeNote,
 *        precheck(ctx) -> null | {reason, category},
 *        command(ctx) -> {cmd,args,cwd,env},
 *        classify(result) -> {outcome:'pass'|'fail'|'not_run', reason?, category?} }
 */
export async function runEval(def, ctx) {
  const planned = def.repeat[ctx.opts.mode] ?? 1;
  const item = {
    eval_id: def.id, title: def.title, priority: def.priority, status: 'not_run', planned_runs: planned,
    attempts: [], category: null, reason: null, scope_note: def.scopeNote || null, evidence_paths: [],
  };
  const pre = def.precheck ? def.precheck(ctx) : null;
  if (pre) {
    item.status = 'not_run'; item.reason = pre.reason; item.category = pre.category || 'env_runner';
    return item;
  }
  if (ctx.opts.dryRun) {
    const c = def.command(ctx);
    item.reason = 'dry_run：未执行。命令：' + [c.cmd, ...c.args].join(' ') + '（cwd=' + c.cwd + '），计划连续运行 ' + planned + ' 次';
    return item;
  }
  let seq = 0;
  let anyRetry = false;
  let finalFail = null;
  for (let runIndex = 1; runIndex <= planned; runIndex++) {
    let passed = false;
    for (let retry = 0; retry <= ctx.opts.maxRetries; retry++) {
      const c = def.command(ctx);
      const r = runCommand(c.cmd, c.args, { cwd: c.cwd, env: c.env });
      seq++;
      const logName = def.id + '-run' + runIndex + (retry ? '-retry' + retry : '') + '.log';
      const logPath = join(ctx.evidenceDir, logName);
      writeFileSync(logPath, '$ ' + r.command + '\n# cwd=' + c.cwd + '\n\n' + stripAnsi(r.output));
      item.evidence_paths.push(logPath);
      let verdict;
      if (r.error) verdict = { outcome: 'not_run', reason: '无法启动命令：' + r.error.message, category: 'env_runner' };
      else verdict = def.classify ? def.classify(r) : (r.exitCode === 0 ? { outcome: 'pass' } : { outcome: 'fail' });
      if (verdict.outcome !== 'pass') {
        const envHit = stripAnsi(r.output).match(ENV_FAILURE_PATTERN);
        if (envHit) verdict = { outcome: 'not_run', reason: '运行环境故障（' + envHit[0] + '），测试未真正执行，不计入代码回归', category: 'env_runner' };
      }
      item.attempts.push({
        attempt: seq, run_index: runIndex, kind: retry ? 'retry' : 'initial', command: r.command,
        exit_code: r.exitCode, signal: r.signal, duration_ms: r.durationMs, outcome: verdict.outcome,
        error_summary: verdict.outcome === 'pass' ? null : (verdict.reason || summarizeFailure(r.output, r.exitCode, r.signal)),
        log_path: logPath,
      });
      if (retry > 0) anyRetry = true;
      if (verdict.outcome === 'pass') { passed = true; break; }
      if (verdict.outcome === 'not_run') { finalFail = { status: 'not_run', reason: verdict.reason, category: verdict.category || 'env_runner' }; break; }
    }
    if (finalFail) break;
    if (!passed) { finalFail = { status: 'fail', reason: '第 ' + runIndex + ' 次连续运行在首次 + ' + ctx.opts.maxRetries + ' 次复跑后仍失败', category: 'code_regression' }; break; }
  }
  if (finalFail) {
    item.status = finalFail.status; item.reason = finalFail.reason; item.category = finalFail.category;
    if (item.status === 'fail' && item.attempts.some(a => a.outcome === 'pass')) item.category = 'flaky';
  } else if (anyRetry) {
    item.status = 'flaky_pass'; item.category = 'flaky';
    item.reason = '首次失败、复跑后通过；按 CTO 要求如实记录，不算全绿';
  } else {
    item.status = 'pass';
  }
  return item;
}

export function buildReport({ repo, ctx, items }) {
  const count = (s) => items.filter(i => i.status === s).length;
  const p0 = items.filter(i => i.priority === 'P0');
  const allPass = items.length > 0 && items.every(i => i.status === 'pass');
  return {
    schema_version: SCHEMA_VERSION,
    repo,
    commit: ctx.git.commit,
    branch: ctx.git.branch,
    dirty: ctx.git.dirty,
    mode: ctx.opts.mode,
    platform: process.platform + '-' + process.arch,
    runner: ctx.opts.runner || (process.env.GITHUB_ACTIONS === 'true' ? 'ci-hosted' : 'local'),
    node: process.versions.node,
    generated_at: beijingIso(),
    max_retries: ctx.opts.maxRetries,
    summary: {
      total: items.length, pass: count('pass'), fail: count('fail'), not_run: count('not_run'), flaky_pass: count('flaky_pass'),
      p0_total: p0.length, p0_pass: p0.filter(i => i.status === 'pass').length, p0_not_pass: p0.filter(i => i.status !== 'pass').length,
      gate_decision: allPass ? 'allow_cto_review' : 'block',
    },
    items,
  };
}

export function renderMarkdown(report) {
  const s = report.summary;
  const lines = [];
  lines.push('## Eval 基准报告（' + report.repo + '）');
  lines.push('');
  lines.push('- 提交：' + report.commit + (report.branch ? '（分支 ' + report.branch + '）' : '') + (report.dirty ? '，工作区有未提交改动' : ''));
  lines.push('- 模式：' + report.mode + '；平台：' + report.platform + '；Node ' + report.node + '；生成时间：' + report.generated_at + '（东八区）');
  lines.push('- 结果：共 ' + s.total + ' 条，pass ' + s.pass + '，fail ' + s.fail + '，not_run ' + s.not_run + '，flaky_pass ' + s.flaky_pass + '；P0 通过 ' + s.p0_pass + '/' + s.p0_total);
  lines.push('- 门禁结论：' + (s.gate_decision === 'allow_cto_review' ? '可提请 CTO 审合' : '阻断（存在非 pass 项）'));
  lines.push('');
  lines.push('| 编号 | 优先级 | 状态 | 计划连跑 | 尝试次数 | 归因 | 说明 |');
  lines.push('|---|---|---|---|---|---|---|');
  for (const i of report.items) {
    const note = [i.reason, i.scope_note].filter(Boolean).join('；').replace(/\|/g, '/').replace(/\r?\n/g, ' ');
    lines.push('| ' + i.eval_id + ' | ' + i.priority + ' | ' + i.status + ' | ' + i.planned_runs + ' | ' + i.attempts.length + ' | ' + (i.category || '-') + ' | ' + note + ' |');
  }
  const retried = report.items.filter(i => i.attempts.some(a => a.kind === 'retry'));
  if (retried.length) {
    lines.push('');
    lines.push('### 复跑历史（如实记录，不静默洗白）');
    for (const i of retried) {
      lines.push('- ' + i.eval_id + '：' + i.attempts.map(a => '#' + a.attempt + '(第' + a.run_index + '次/' + a.kind + ')=' + a.outcome + '/exit ' + a.exit_code).join('，'));
    }
  }
  lines.push('');
  lines.push('说明：not_run、skipped、cancelled 与 flaky_pass 均不算通过；修改既有断言的 PR 须附 master 同输入运行日志。');
  return lines.join('\n') + '\n';
}

export function writeOutputs(report, outOpt, defaultDir) {
  let jsonPath;
  if (!outOpt) { mkdirSync(defaultDir, { recursive: true }); jsonPath = join(defaultDir, 'eval-report.v1.json'); }
  else if (outOpt.endsWith('.json')) jsonPath = resolve(outOpt);
  else { mkdirSync(resolve(outOpt), { recursive: true }); jsonPath = join(resolve(outOpt), 'eval-report.v1.json'); }
  mkdirSync(dirname(jsonPath), { recursive: true });
  writeFileSync(jsonPath, JSON.stringify(report, null, 2) + '\n');
  const mdPath = join(dirname(jsonPath), 'eval-report.v1.summary.md');
  writeFileSync(mdPath, renderMarkdown(report));
  return { jsonPath, mdPath };
}

export { existsSync };
