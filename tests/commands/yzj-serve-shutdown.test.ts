import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// 简化 Phase 1：`xiaok yzjchannel` 命令（src/commands/yzj.ts）与 src/channels/ 已裁撤。
// 原文件验证 yzj serve 退出时落盘最后一笔写入；命令删除后改为守住「不再注册」。
// 文件名保留，因为 .github/workflows/terminal-ui.yml 显式引用该路径（本 PR 不改 workflow）。
const root = process.cwd();

describe('yzj channel command removed (simplification Phase 1)', () => {
  it('no longer ships src/commands/yzj.ts or src/channels/', () => {
    expect(existsSync(join(root, 'src/commands/yzj.ts'))).toBe(false);
    expect(existsSync(join(root, 'src/channels'))).toBe(false);
  });

  it('does not register the yzjchannel command in the CLI entry', () => {
    const main = readFileSync(join(root, 'src/main.ts'), 'utf8');
    expect(main).not.toContain('registerYZJCommands');
    expect(main).not.toContain("commands/yzj.js");
  });
});
