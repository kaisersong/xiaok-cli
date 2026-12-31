import {resolveNodeChildRuntime,nodeChildArgs} from './node-child-runtime.js';
import { constants, copyFileSync, chmodSync, lstatSync, statSync, linkSync, mkdirSync, rmSync, existsSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { delimiter, dirname, join, resolve } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getConfigDir } from '../utils/config.js';

interface YzjCliOptions {
  configDir?: string;
  packageRoot?: string;
  platform?: NodeJS.Platform;
  arch?: string;
  pathEnv?: NodeJS.ProcessEnv;
}

export interface BundledYzjCli {
  binaryPath: string;
  binDir: string;
}

function resolvePackageRoot(packageRoot?: string): string | undefined {
  if (packageRoot) return packageRoot;
  try {
    return dirname(createRequire(import.meta.url).resolve('@yunzhijia/cli/package.json'));
  } catch {
    return undefined;
  }
}

function resolveInstaller(packageRoot?: string): string | undefined {
  const root = resolvePackageRoot(packageRoot);
  if (!root) return undefined;
  const installer = join(root, 'scripts', 'install.js');
  return existsSync(installer) ? installer : undefined;
}

export function getYzjCliLaunchArgs(cli: BundledYzjCli, packageRoot?: string): string[] {
  const resources = (process as NodeJS.Process & { resourcesPath?: string }).resourcesPath;
  const here = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    ...(resources ? [join(resources, 'yzj-cli', 'runner.cjs')] : []),
    ...['../..', '../../..', '../../../../..'].map(up => resolve(here, up, 'data', 'yzj-cli', 'runner.cjs')),
  ];
  const runner = candidates.find(candidate => existsSync(candidate));
  if (!runner) throw new Error('云之家 CLI runner 缺失，请重新安装 xiaok');
  const installer = resolveInstaller(packageRoot);
  if (!installer) throw new Error('云之家 CLI installer 缺失');
  return [runner, cli.binaryPath, installer];
}

function prepareLauncher(cli: BundledYzjCli, packageRoot?: string): string {
  const windows = cli.binaryPath.endsWith('.exe');
  const runtime=resolveNodeChildRuntime();
  const args = [runtime.command, ...nodeChildArgs(runtime,getYzjCliLaunchArgs(cli, packageRoot))];
  if (args.some(arg => /[\r\n\0]/.test(arg))) throw new Error('云之家 CLI launcher 路径无效');
  const command = windows
    ? args.map(arg => `"${arg.replace(/%/g, '%%')}"`).join(' ')
    : args.map(arg => `'${arg.replace(/'/g, `'"'"'`)}'`).join(' ');
  const environment=runtime.argsPrefix.length
    ? (windows?'set NODE_OPTIONS=\r\nset NODE_PATH=\r\nset ELECTRON_RUN_AS_NODE=\r\nset XIAOK_NODE_CMD=\r\nfor /f "tokens=1 delims==" %%K in (\'set LD_ 2^>nul\') do set "%%K="\r\nfor /f "tokens=1 delims==" %%K in (\'set DYLD_ 2^>nul\') do set "%%K="\r\n':'unset NODE_OPTIONS NODE_PATH ELECTRON_RUN_AS_NODE XIAOK_NODE_CMD\nfor key in $(env | sed -n "s/^\\(LD_[A-Za-z0-9_]*\\|DYLD_[A-Za-z0-9_]*\\)=.*/\\1/p"); do unset "$key"; done\n')
    : (runtime.env.ELECTRON_RUN_AS_NODE==='1'?(windows?'set ELECTRON_RUN_AS_NODE=1\r\n':'export ELECTRON_RUN_AS_NODE=1\n'):'');
  const content = windows
    ? `@echo off\r\nsetlocal DisableDelayedExpansion\r\n${environment}${command} %*\r\nexit /b %errorlevel%\r\n`
    : `#!/bin/sh\n${environment}exec ${command} "$@"\n`;
  const id = createHash('sha256').update(content).digest('hex').slice(0, 16);
  const directory = join(cli.binDir, 'launchers', id);
  const launcher = join(directory, windows ? 'yzj-cli.cmd' : 'yzj-cli');
  if (!regularFile(launcher)) {
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    const staged = join(directory, `.launcher-${randomUUID()}`);
    try {
      writeFileSync(staged, content, { flag: 'wx', mode: 0o755 });
      try { linkSync(staged, launcher); }
      catch (error) { if ((error as NodeJS.ErrnoException).code !== 'EEXIST' || !regularFile(launcher)) throw error; }
    } finally { rmSync(staged, { force: true }); }
  }
  return directory;
}

function regularFile(path: string): boolean {
  try {
    const info = lstatSync(path);
    if (info.isSymbolicLink()) throw new Error(`yzj-cli: 拒绝符号链接 ${path}`);
    if (!info.isFile()) throw new Error(`yzj-cli: 不是普通文件 ${path}`);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
}

function usablePathFile(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

function findPathBinary(platform: NodeJS.Platform, env: NodeJS.ProcessEnv, managedBinDir: string): string | undefined {
  const names = platform === 'win32' ? ['yzj-cli.exe'] : ['yzj-cli'];
  const key = platform === 'win32' ? Object.keys(env).find(entry => entry.toLowerCase() === 'path') ?? 'PATH' : 'PATH';
  const value = env[key];
  if (!value) return undefined;
  const normalize = (entry: string) => platform === 'win32' ? entry.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase() : entry;
  for (const directory of value.split(platform === 'win32' ? ';' : delimiter)) {
    if (!directory || normalize(directory) === normalize(managedBinDir)) continue;
    for (const name of names) {
      const candidate = join(directory, name);
      if (usablePathFile(candidate)) return candidate;
    }
  }
  return undefined;
}

function seedBinary(source: string, binaryPath: string, binDir: string, platform: NodeJS.Platform): BundledYzjCli {
  mkdirSync(binDir, { recursive: true, mode: 0o700 });
  const staged = join(binDir, `.seed-${randomUUID()}`);
  try {
    copyFileSync(source, staged, constants.COPYFILE_EXCL);
    if (platform !== 'win32') chmodSync(staged, 0o755);
    try {
      // Both paths are in the same directory/volume. Hard-link publication is
      // atomic and exclusive on POSIX and NTFS; unsupported filesystems fail safely.
      linkSync(staged, binaryPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST' || !regularFile(binaryPath)) throw error;
    }
  } finally {
    rmSync(staged, { force: true });
  }
  return { binaryPath, binDir };
}

/** Seed once from an optional package binary or a user-installed PATH copy. */
export function ensureBundledYzjCli(options: YzjCliOptions = {}): BundledYzjCli {
  const platform = options.platform ?? process.platform;
  const binDir = resolve(options.configDir ?? getConfigDir(), 'tools', 'yzj-cli', `${platform}-${options.arch ?? process.arch}`);
  const binaryPath = join(binDir, platform === 'win32' ? 'yzj-cli.exe' : 'yzj-cli');
  if (regularFile(binaryPath)) return { binaryPath, binDir };

  // On Windows a self-update can leave only .old after an interrupted rename.
  // Retain that recovery source, and never replace an existing user binary.
  const old = binaryPath + '.old';
  if (platform === 'win32' && regularFile(old)) return seedBinary(old, binaryPath, binDir, platform);

  const packageRoot = resolvePackageRoot(options.packageRoot);
  const packaged = packageRoot ? join(packageRoot, 'bin', platform === 'win32' ? 'yzj-cli.exe' : 'yzj-cli') : undefined;
  if (packaged && regularFile(packaged)) return seedBinary(packaged, binaryPath, binDir, platform);

  const pathBinary = findPathBinary(platform, options.pathEnv ?? process.env, binDir);
  if (pathBinary) return seedBinary(pathBinary, binaryPath, binDir, platform);

  throw new Error('云之家 CLI 未安装。请在本机安装 yzj-cli 后重试。');
}

/** Process-local PATH only: no shell startup files, registry, credentials or permissions. */
export function configureBundledYzjCli(options: YzjCliOptions & {
  env?: NodeJS.ProcessEnv;
  warn?: (message: string) => void;
} = {}): BundledYzjCli | null {
  try {
    const seeded = ensureBundledYzjCli({ ...options, pathEnv: options.pathEnv ?? options.env ?? process.env });
    let cli = seeded;
    try {
      cli = { ...seeded, binDir: prepareLauncher(seeded, options.packageRoot) };
    } catch {
      // Optional local installs can run without the managed runner/installer.
    }
    const env = options.env ?? process.env;
    const windows = (options.platform ?? process.platform) === 'win32';
    const key = windows ? Object.keys(env).find(key => key.toLowerCase() === 'path') ?? 'PATH' : 'PATH';
    const delimiterChar = windows ? ';' : ':';
    const normalize = (value: string) => windows ? value.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase() : value;
    const previous = env[key];
    const entries = previous === undefined ? [] : previous.split(delimiterChar);
    env[key] = [cli.binDir, ...entries.filter(entry => normalize(entry) !== normalize(cli.binDir))].join(delimiterChar);
    if (windows) for (const other of Object.keys(env)) if (other !== key && other.toLowerCase() === 'path') delete env[other];
    return cli;
  } catch {
    return null;
  }
}
