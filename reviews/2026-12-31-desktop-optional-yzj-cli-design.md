# Desktop v2.0.0 取消预打包 yzj-cli 二进制（方案 A）

日期：2026-12-31  
基线：`master` `ae104273`（v2.0.0）  
决策：创始人已确认方案 A。Desktop 安装包构建期不再下载、拷贝或校验 `@yunzhijia/cli` 原生二进制；用户本机按需安装。CLI / Desktop 启动在未安装时保持静默降级。

## 现状（已核实）

1. `Desktop Release` run `52981684136` 的 `build-mac` / `build-windows` 均在 `Prepare Yunzhijia` 失败。日志原文：`yzj_package_prepare_unconfirmed`，cause 为 `missing packaged yzj-cli binary`。见 `desktop/scripts/prepare-packaged-yzj-cli.cjs:73` 与 `desktop/scripts/verify-packaged-yzj-cli.cjs:30`。
2. `windows-kimi-packaged-smoke` 在 `desktop-cross-platform.yml:276-281` 同样先跑 `prepare-packaged-yzj-cli.cjs`。
3. `src/main.ts:30` 与 `desktop/electron/main.ts:758` 启动时调用 `configureBundledYzjCli()`。二进制缺失时 `src/runtime/bundled-yzj-cli.ts:127` 向 stderr 打印 `[xiaok] 云之家 CLI 不可用...`。
4. `ensureBundledYzjCli()` 只从 `@yunzhijia/cli` 包内 `bin/yzj-cli[.exe]` 播种，不查找用户 PATH。
5. afterPack 链 `desktop/scripts/after-pack.cjs:30` 调用 `verifyPackagedYzjCli`，缺二进制即失败。`verify-packaged-node-children.cjs:43-47` 还要求 node-child 内打包二进制可执行 `--version`。
6. 版本号已是 `2.0.0`。Keychain service 名在 `src/utils/system-credentials.ts:8` 与 `:17`，本次不改。

现有实现没有解决问题：构建仍强依赖云之家 CDN 下载，启动仍对普通命令打印噪音。

## 目标

- macOS / Windows Desktop 打包与 packaged smoke 不再访问 `www.yunzhijia.com`，也不再要求安装包内存在 `yzj-cli` 二进制。
- 运行时仍允许用户本机安装后使用：已有用户副本、npm 包内二进制（若存在）、PATH 上的 `yzj-cli`。
- `xiaok --version` / `--help` / `chat` 以及 Desktop 启动，在未安装时不向 stderr 打印 `云之家 CLI 不可用`。
- 用户显式执行 `xiaok yzj-cli` 或打开云之家连接器时，仍走现有失败态，不假装已安装。
- 保留版本 `2.0.0`、签名/公证流程、以及与云之家无关的 extraResources。
- 不改 `com.xiaok.credentials.v1` / `com.xiaok.credentials.master.v2`。

## 方案

### 构建与打包

- 从 `desktop-release.yml`、`desktop-cross-platform.yml` 删除 `Prepare Yunzhijia` / prepare 测试步骤。
- 删除构建期下载脚本 `prepare-packaged-yzj-cli.cjs` 及其测试。
- afterPack 不再把打包二进制当作门禁。`verify-packaged-yzj-cli.cjs` 若保留，只允许在二进制存在时做可选校验；缺省必须通过。
- `verify-packaged-node-children.cjs` 在打包二进制缺失时跳过 yzj `--version` smoke，其它 Node child 门禁不变。
- 保留 `@yunzhijia/cli` npm 依赖、`data/yzj-cli` runner、`data/skills/yzj-cli` extraResources，以便用户稍后安装后仍能走现有 runner / skill。不把 npm 包本身从 Desktop 依赖中移除，避免误伤 runner 的 `install.js`。
- 不改 signing、notarize、sibling extraResources。

### 运行时

`ensureBundledYzjCli` 查找顺序：

1. 已有用户副本 `~/.xiaok/tools/yzj-cli/<platform>-<arch>/`
2. Windows `.old` 恢复
3. 可选：`@yunzhijia/cli` 包内二进制（开发机或 CLI 安装脚本成功时）
4. PATH 上的用户自装 `yzj-cli` / `yzj-cli.exe`（Windows 另认 `yzj-cli.cmd`），播种到用户副本
5. 否则抛出缺失错误，由调用方处理

`configureBundledYzjCli` 缺失时返回 `null`，默认不 `console.warn`。`src/main.ts` / Desktop main 继续调用它，以便已安装时注入 PATH。

`getYzjCliLaunchArgs` 在 npm 包或 installer 缺失时，允许直接启动已找到的二进制，不因 resolve `@yunzhijia/cli` 失败而让普通启动崩溃。

### 文案

连接器 unavailable 文案改为提示本机安装云之家 CLI，不再要求重装完整 Desktop 安装包。README 同步改为 Desktop 不预打包二进制。

## 非目标

- 不在本次实现 Desktop 内一键下载 yzj-cli（那是后续按需安装体验）。
- 不删除 `xiaok yzj-cli` 命令、连接器、assistant 读取路径。
- 不改 Keychain、版本号、其它企业 CLI（钉钉/飞书/企微）按需安装流程。

## 验收

- 工作流与 afterPack 在无 yzj 二进制时不再失败。
- 普通 CLI 命令 stderr 不含 `云之家 CLI 不可用`。
- 用户副本或 PATH 存在时仍可配置启动。
- 相关单测、desktop typecheck、CLI/Desktop build 通过。
