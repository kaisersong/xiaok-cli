# 小 K 精简编程版 2.1.0

这是可单独解压的原生程序。解压后在项目目录调用它，保留原来的 xiaok。没有安装脚本，不会更改 PATH。主程序不需要 Node、Python、Git Bash、WSL 或额外插件。便携包未经正式签名和公证。

## Windows

选择与处理器匹配的 x64 或 ARM64 压缩包。解压到自己的本机目录。下面示例假定解压后程序是 `$HOME\XiaokBlood\xiaok.exe`。用 Windows Terminal 或 PowerShell 切换到自己有权限的项目目录。

```powershell
$k = Join-Path $HOME 'XiaokBlood\xiaok.exe'
& $k --version
& $k models list
& $k
& $k -c
```

Windows 使用 `%USERPROFILE%\.xiaok\config.json`，也可以把当前窗口的 `XIAOK_CONFIG_DIR` 指向含配置的绝对目录。已有凭据按 Windows 本机路径与槽位校验。支持 v1 文件型凭据仓库，不能直接使用另一台 Mac 的钥匙串。建议使用本机 NTFS 目录，UNC、网络盘、链接、目录联接、共享写权限和不安全的凭据目录会被拒绝。程序不替用户修改 ACL。

### 可选的 Windows 项目测试

- 普通对话和内置工具不创建 AppContainer。Python 标准库和纯 Python 测试优先选用独立的 Python WASI 压缩包，按包内说明设置 `XIAOK_BUILD_TOOLS`。同一目录两种 Python 都有时优先用 WASI。核验失败立即停止。
- 仅对自己信任的本机编译器和项目使用原生入口。将解压的工具链放在项目及 .xiaok 目录之外，例如 `$HOME\XiaokBuildTools\go\bin\go.exe` 或 `$HOME\XiaokBuildTools\python\python.exe`。一次只允许本次提出的完整命令。拒绝或退出程序后不会记住授权。
- 原生测试将在 Windows 当前账户下创建临时 AppContainer。它允许子进程和 Windows 授予 `registryRead` 的注册表读取，禁止网络，工具副本只读，写入项目临时副本和缓存，结束后清理。系统强制杀进程、断电等异常可能留下临时项。遇到清理失败，先核实上次执行结果和提示的临时项，避免重复运行。
- 默认关闭。在当前 PowerShell 中显式启动后，检查每条命令前的提示。按 1 只批准本次，5 或 Esc 拒绝。`--auto`、`--yolo` 和之前的授权均不能免去这一步。

```powershell
$env:XIAOK_BUILD_TOOLS = Join-Path $HOME 'XiaokBuildTools'
& $k --windows-native-build
```

**复现 x64 原生测试**

在用户专用的空目录里准备你需要的工具。可用 PowerShell 的 `Get-FileHash -Algorithm SHA256` 核对下载文件。以下仅列本次实测版本，请同时对照官方下载页上的校验值。工具由使用者提供，CLI 不下载、不安装，也不修改系统 PATH。

| 工具 | 官方压缩包 | 本次文件 SHA-256 |
|---|---|---|
| Go | [go1.27.5.windows-amd64.zip](https://go.dev/dl/#go1.27.5) | `d32fac0b088b92c35df5c230fd5e8a71f3b68c5196c5c53dd349cbcb989e1847` |
| 嵌入式 Python | [python-3.14.7-embed-amd64.zip](https://www.python.org/downloads/release/python-3147/) | `d297e5ff019966817ad8502465176139f2d3d840fa4ed84b13bed399a6ab1f15` |

1. Go 压缩包中已有 `go` 目录，解压到工具根，避免多套一层目录。当前测试使用无需下载依赖的项目。
2. 将嵌入式 Python 单独解压到工具根的 `python` 子目录。按 [Python 的嵌入式路径说明](https://docs.python.org/3.14/using/windows.html#the-embeddable-package)，在这份专用的 `python314._pth` 末尾另起一行写 `..\project`。它对应隔离副本的项目根，使 unittest 可以导入测试对象。保留原有库路径，保持 import site 关闭，勿改系统 Python。
3. 在 CLI 中输入 `!go test ./...` 或 `!python3 -m unittest`。核对完整命令、隔离方式和摘要后再授权。要退出原生模式，关闭会话后不带该开关重新启动。

## macOS

使用 Apple Silicon 版，在自己的项目目录运行解压后的二进制文件。示例假定压缩包解到下载目录。

```sh
k="$HOME/Downloads/xiaok-blood-2.1.0-macos-arm64/xiaok"
"$k" --version
"$k" models list
"$k"
"$k" -c
```

读取 `~/.xiaok/config.json` 或 `XIAOK_CONFIG_DIR`。支持本机原有的文件型和钥匙串凭据，程序身份变化可能影响授权。单独运行 `models check -m ID --json` 不弹授权框。遇到锁定可选择其它已配置模型。项目测试的 Go、Bun 工具可用随包的 toolchains.sh 另行准备。Rust 项目使用可信的 Apple Silicon 工具链，放在 `$XIAOK_BUILD_TOOLS/rust`，保留 bin 和 lib。项目命令在隔离副本内离线运行。

## 开始编程

- 默认精简 9 个工具，覆盖项目搜索、浏览、读写、编辑、命令、询问和按需发现。新环境零插件。只读用 `--plan`。Windows 的 `--full` 初始提供 30 项工具，Mac 初始提供 46 项。Windows 版未开放 MCP、插件安装、LSP、后台服务、子代理、网页抓取或桌面控制。
- 从列表取模型 ID，加 `-m ID` 切换。可用 `-p "说明这个项目如何运行测试" --json` 单次提问。支持 v1 常用默认项、v2 常用的 first_party 与 custom，按配置选择 Chat Completions、Responses 或 Anthropic Messages。已有配置只读，命令不会替用户生成密钥。
- 清单内标明 HTTPS 限制的模型无法直接连接。局域网 HTTP 条目仅供识别，JSON 标为 `lan_http`。v2 中显式端口的免密 `localhost` 固定到 IPv4 回环。已保存密钥的回环 HTTP 条目会标明 `loopback_http_credential`，应使用 HTTPS 或切换模型。
- 仅对自己确认可信、免密的私网 HTTP 服务，在离线提示下手动输入 `/allow-tailnet-http`，核对服务地址后单独按 1。该会话的对话和工具输出将以明文发送，不传已存密钥，须重新输入问题。新进程如需使用这种服务，重新确认或显式传 `--allow-tailnet-http`，包括 `-c` 续聊。不要对含密钥的服务使用这个选项。
- 交互时输入自然语言即可。Enter 发送，Ctrl+J 换行，↑↓ 选历史，Esc 取消，Shift+Tab 切换模式。审批时看清目标和完整参数，1 仅允许本次，5 或 Esc 拒绝。默认拒绝。项目代码执行逐次审批，不支持任意系统 Shell。输入 `/help` 查看当前系统命令，`/tools` 查看工具，`/diff` 检查项目差异，`/exit` 退出。
- 通过 `-c` 继续当前项目、模型的上次原生会话，`sessions list` 列出会话，`--resume ID` 指定会话。原版 2.0.0 的导出 JSON 用 `sessions import FILE.json` 只读导入供查看。原生历史与同一配置目录下的旧会话分开。
- Windows 内置只读 Git 检查，无须另装 Git。主要支持普通项目根目录里的 status、diff 和 log。受保护文件、特殊工作树、过大的仓库和外部 Git 配置会限制可用范围。修改前请保留备份。
- 真正运行项目测试需要相应工具。可选 Python WASI 包和主程序分开，详见其 README。Windows 的其它本机工具需单独提供并满足 AppContainer 隔离条件。构建在受限的临时副本内运行，生成物不带回原项目。报错时不会自动转交系统 shell。
