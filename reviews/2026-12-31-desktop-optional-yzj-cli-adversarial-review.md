# 对抗性评审：Desktop 取消预打包 yzj-cli

日期：2026-12-31  
对象：`reviews/2026-12-31-desktop-optional-yzj-cli-design.md`

## 结论

有条件通过。方案能解除发版阻塞，但必须同时改 afterPack、node-child smoke、工作流契约测试和启动告警；只删 Prepare 步骤不够。

## 必须堵住的漏洞

1. **只删 workflow prepare，打包仍会失败。**  
   `after-pack.cjs:30` 调用 `verifyPackagedYzjCli`，缺二进制抛错（`verify-packaged-yzj-cli.cjs:30`）。`verify-packaged-node-children.cjs:43-47` 同样要求打包二进制 `--version`。Windows smoke 即使跳过 prepare，也会在 pack 阶段失败。本次必须改这两处门禁。

2. **契约测试会把 prepare 步骤加回去。**  
   `tests/workflows/desktop-yzj-package-prerequisites.test.mjs` 目前断言 prepare 必须存在。不改这个测试，CI 会红，或后人按测试把阻塞步骤恢复。

3. **启动静默不能变成功能假成功。**  
   `configureBundledYzjCli` 失败返回 `null` 可以。`xiaok yzj-cli`、Desktop 连接器、assistant 读取仍须走现有 unavailable / failed，不能假装已连接。

4. **PATH 播种不能覆盖已有用户副本，也不能跟随托管目录内的符号链接。**  
   现有测试要求托管路径拒绝 symlink。PATH 查找可用 `stat` 跟随用户自己的安装，但写入用户副本后仍按普通文件校验。不得把 PATH 上的二进制写回安装包。

5. **`getYzjCliLaunchArgs` 仍 `resolve('@yunzhijia/cli/package.json')`。**  
   若 npm 包在但 installer 路径解析失败，显式 `xiaok yzj-cli` 会失败。缺 installer 时应直接启动已找到的二进制，而不是让启动期崩溃。普通 `--version` 不走这条路径。

6. **不要误删无关打包资源。**  
   `electron-builder.json` 里 kswarm / intent-broker / plugins / continuity / 签名配置保持不动。`data/yzj-cli` runner 与 skill 可保留。`@yunzhijia/cli` 依赖可保留，但打包不得再要求其 `bin/` 下有原生文件。

7. **Keychain 与版本号。**  
   禁止改 `src/utils/system-credentials.ts` 的 service 名，禁止改 `2.0.0`。

8. **测试不得自证。**  
   工作流测试必须读真实 yml。启动噪音测试必须跑真实 CLI 入口（`dist/index.js` 或等价生产入口），断言 stderr。打包契约测试必须读真实 `after-pack.cjs` / `electron-builder.json`，不能只测一份复制逻辑。

## 残留风险

- 海外用户本机安装 yzj-cli 仍可能遇到云之家 CDN 403；这是方案 A 接受的产品边界，需在文案中说明本机安装，而不是承诺安装包内可用。
- 本环境缺少 sibling repos，完整 `pack:dir` 可能无法在此 VM 跑完；至少要跑 afterPack 相关单测与打包前脚本，并在 PR 标明未跑项。
