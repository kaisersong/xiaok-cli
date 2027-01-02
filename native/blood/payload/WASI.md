# 可选的 Windows Python 项目工具

只有需要让小 K 运行 Python 项目测试时，才用到这个工具包。聊天、读写文件、Git、默认工具和启动本身都不需要它。按 CPU 架构选择，和主程序分开解压。在当前 PowerShell 中设置一个用户独占的本机目录，放在项目及 .xiaok 之外。

```powershell
$env:XIAOK_BUILD_TOOLS = Join-Path $env:USERPROFILE 'XiaokBuildTools'
# 将本压缩包解压到上面的目录，确认有这个文件
Test-Path (Join-Path $env:XIAOK_BUILD_TOOLS 'wasi\wasmtime.exe')
```

从项目目录启动 xiaok.exe，让它运行 `python3 -m unittest`。终端会显示具体命令和摘要，核对后按 1 仅批准本次。程序对运行时、Python 和标准库核验 SHA-256，在不联网的临时副本中运行。只给项目副本和运行时目录，不传配置、宿主环境或宿主 PATH。退出时清理运行产物。修改、删除任意一个工具文件或权限检查失败都会阻止执行。取消配置用 `Remove-Item Env:XIAOK_BUILD_TOOLS`。

含 [Wasmtime 52.0.1](https://github.com/bytecodealliance/wasmtime/releases/tag/v52.0.1) 和 [CPython WASI 3.15.3](https://github.com/brettcannon/cpython-wasi-build/releases/tag/v3.15.3)。标准库从发布包中按路径排序，将 .py 文件原样存入 python315.zip。授权文件见 licenses。适用于标准库和纯 Python 项目。依赖宿主 Python 环境、网络、系统子进程、第三方原生扩展或永久构建产物的项目超出范围。
