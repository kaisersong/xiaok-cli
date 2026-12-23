export const MIN_NODE_VERSION = '22.22.1';
export const MIN_FIXED_NODE_26_VERSION = '26.15.1';

export function isNodeVersionAtLeast(version: string, minimum: string): boolean {
  const actual = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(version);
  const required = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(minimum);
  if (!actual || !required) return true;

  for (let index = 1; index <= 3; index++) {
    const actualPart = Number(actual[index]);
    const requiredPart = Number(required[index]);
    if (!Number.isSafeInteger(actualPart) || !Number.isSafeInteger(requiredPart)) return true;
  }
  for (let index = 1; index <= 3; index++) {
    const actualPart = Number(actual[index]);
    const requiredPart = Number(required[index]);
    if (actualPart > requiredPart) return true;
    if (actualPart < requiredPart) return false;
  }
  return true;
}

function parseNodeVersion(version: string): [number, number, number] | null {
  const match = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match) return null;
  const parts = match.slice(1).map(Number);
  if (parts.some(part => !Number.isSafeInteger(part))) return null;
  return parts as [number, number, number];
}

export function isAffectedNode26(version: string): boolean {
  const parsed = parseNodeVersion(version);
  if (!parsed) return false;
  const [major] = parsed;
  return major === 26 && !isNodeVersionAtLeast(version, MIN_FIXED_NODE_26_VERSION);
}

export function shouldBlockChatOnOldNode(input: {
  platform: string;
  version: string;
  print: boolean;
  json: boolean;
}): boolean {
  if (isAffectedNode26(input.version)) return true;
  return input.platform === 'linux' && !input.print && !input.json
    && !isNodeVersionAtLeast(input.version, MIN_NODE_VERSION);
}

export function oldNodeMessage(version: string): string {
  if (isAffectedNode26(version)) {
    return 'xiaok 不能运行在受 CVE-2026-143945 影响的 Node 26.0.0–26.15.0 上，你现在用的是 ' + version
      + '。请升级到 Node 26.15.1+，或改用 Node 22.22.1+（22.x）/ Node 24.x / Node 25.x 后重新运行。';
  }
  return 'xiaok 需要 Node 22.22.1+（22.x）或 Node 24+，你现在用的是 ' + version
    + '。请升级 Node 后重新运行，可用 nvm 或官网安装包升级。';
}
