# 本机构建 2.1.0

构建主机为 macOS Apple Silicon，安装 Apple 命令行开发工具、CMake 和 Ninja。编译依赖与最终程序分开。Windows 交叉编译使用 Blood 0.0.30 的目标 IR 和 llvm-mingw，命令行逻辑与 Agent 使用 Blood，Windows 文件、终端、隔离和传输由原生桥接层实现。两个系统都不需要运行 Node 来启动或调用模型。测试驱动依赖 Python 3.14，Python 项目工具可选。

```sh
native9/bootstrap.sh
native10/deps.sh
native10/build.sh --check
native10/build.sh --test
native10/build.sh macos-arm64
native10/build.sh windows-arm64
native10/build.sh windows-x64
native10/package.sh
python3 native10/wasi-kit.py
XK10_READOBJ="$PWD/bin/toolchains/win10/llvm/bin/llvm-readobj" python3 -B native10/tests/test_package.py
```

可给 bootstrap.sh 一个官方压缩包路径，给 deps.sh 一个包含 llvm.tar.xz、curl.tar.xz、libgit2.tar.gz 的绝对目录。通过 XK10_DEPS 指定尚不存在的私有输出路径，后续构建、打包沿用同一值。离线生成可选工具包用 wasi-kit.py --offline 指定包含三个未改名 ZIP 的原始下载目录。来源、版本和 SHA-256 固定在各脚本。编译原生二进制时不执行测试驱动。

源文件在 native9/src 与 native10。构建先复制第九阶段的公共实现，再以 native10/common 中的同名文件覆盖。Windows 仅链接 native10/windows 和公共的 net.c。构建清单从既有公开 ABI 生成。Windows 仅导入系统 DLL。原有 xiaok 入口、实验版安装和配置均不替换。成品位于 bin，随包附带使用说明与授权文件。

可移植回归指定 XK10_EXE 为待测文件的绝对路径，运行 native10/tests/test_portable.py 和 test_console.py。Windows 的测试控制台驱动由 tests/console.c 用对应目标的 clang -municode 编译，XK10_CONSOLE 指向该驱动。XK10_TOOLCHAIN 指向可选 Windows 工具包根目录。tests/git_fixture.py 在隔离目录生成测试用 Git 数据。真实模型对照另需完整的实验仓库、固定的项目检出和用户明确选择的测试服务，不在默认构建中联网调用模型。

测试驱动与应用分开。test_native.py 只有在 Windows 和显式的 XK10_TEST_NATIVE=explicit-isolated-test 条件同时成立时才运行。不要在日常用户目录或共用机器上直接开启。工具根按 native10/QUICKSTART.md 的布局分别准备，原生 Python 使用 XK10_TOOLCHAIN，Go 使用 XK10_TEST_GO，XK10_TEST_RECORD 必须指向这次验收新建的私有记录文件。测试结束核对进程和每份随机隔离配置的目录、映射、存储。测试使用的 Python、编译器和控制台记录器都不进入用户 CLI 包。

check_approval_display.py 只测试直连验收脚本能否完整读取批准界面的 JSON。需要对应的测试控制台和本机回环。普通测试仍用 140 列，直连录取参数时测试控制台用 8192 列。全部合成提案一律拒绝。运行真实模型、创建原生隔离配置及对照原安装不属于此测试。
