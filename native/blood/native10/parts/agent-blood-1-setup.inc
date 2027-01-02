namespace fastcli

priv fn agent_binding(t: Target) -> str {
    let binding: Vec<str> = [t.protocol9.clone(), t.provider.clone(), t.url.clone()]
    std.json.encode(binding)
}

priv fn job_binding6(t: Target) -> str {
    let route: Vec<str> = [agent_binding(t),t.model.clone()]
    std.enc.hex_str(std.crypto.sha256(std.json.encode(route)))
}

priv fn job_route_current6(opts: Options, target: Target) -> bool needs { HostIO, std.sys.Env } {
    let current = default_target(opts) ?? return false
    job_binding6(current) == job_binding6(target)
}

priv fn agent_help() -> str {
    if std.os.windows() { return windows_help10() }
    "xiaok [chat] [-p TEXT] [--full] [-m MODEL] [--json | --stream] [--auto | --plan | --yolo] [--dry-run] [--max-turns N]\n      [-c | --resume ID | --fork-session ID] [--timeout-ms MS]\nxiaok models list [--json]   xiaok models check [-m ID] [--interactive] [--json]\nxiaok sessions list [-m MODEL]\nxiaok sessions import FILE.json [-m MODEL]   只读导入 2.0.0 对话供查看，不发给模型\nxiaok sessions view ID [-m MODEL]\nxiaok plugin install NAME|DIR [--force] [--sha256 HASH] [--probe] [--bundled | --runtime DIR]   仅在当前项目登记\nxiaok plugin list|search|show|probe|disable|enable|uninstall\n搜索和安装支持 --registry official 或 --registry /path/registry-v2.json（离线安装需 --trust-registry）。不执行安装脚本。\nxiaok plugin call MCP_NAME JSON   /plugins   /插件名:命令 [参数]\nxiaok lsp OP FILE [LINE CHARACTER]\nxiaok daemon start|restart|update|serve [-m MODEL]   允许已审批的新任务离线执行\nxiaok daemon status|stop|inbox [--resume ID]\n直连本机  --port PORT --model NAME\n仅受信 100.64.0.0/10 地址可显式指定 --allow-tailnet-http（HTTP 明文，跳过凭据引用，不发送密钥）。\nxiaok review [--staged | --patch | --unstaged]   本地查看 Git 修改，不发给模型\n/version 版本   /models 模型列表   /context 查看项目说明   /compact [undo] 临时折叠历史\n/diff [--staged]   /review   !命令 本地执行   /statusline [on|off] 本窗口用量\nEnter 发送   Ctrl+J / Shift+Enter 换行   Tab 补全命令   Esc 取消本轮   ↑↓ 历史   Ctrl+R 反向搜索\nCtrl+U/K/W 剪切   Ctrl+Y 粘回   Ctrl+Z 撤销   Ctrl+Shift+Z 重做   Ctrl+L 清屏   Ctrl+O 会话记录   Shift+Tab 切换权限\n/clear 新会话   /model [ID] 切换模型并开始新会话   /mode [interactive|auto|plan|yolo]   /exit 退出\n默认精简工具，按需搜索扩展。构建与测试只在本次批准的临时副本中运行，单文件 Python 测试只读原项目。\n--full 使用 2.0.0 的 46 项工具与完整提示。\n/reminder 30分钟后提醒我喝水 | list | cancel <id>   /inbox 后台通知\n/goal TEXT 设定目标   /tools 查看初始工具   /tools all 内置目录\n--fake-ip-host DOMAIN 允许指定 HTTPS 域名使用本机代理映射的 198.18/15 地址   敏感操作按策略审批，Shell 在隔离环境执行\n"
}

priv fn session_problem() -> u8 needs { SessionIO, std.sys.Stdio } {
    let why = session_error()
    std.sys.Stdio.eprintln("无法打开原生会话（$why）。请核对项目、模型、文件权限或其他正在使用的窗口。")
    2
}

priv fn restore_inputs(s: Session, tty: bool) -> Vec<str>
    needs { std.sys.Stdio } fails { std.sys.IoError } {
    let history: Vec<str> = []
    if tty && !s.archive.is_empty() { display_archive7(s.archive)? }
    let doc = strict(s.messages) ?? return history
    let array = doc.root()
    let it = array.elems()
    let uncertain = false
    loop {
        let .Some(item) = it.next(array) else { break }
        let role = field(item,"role")
        let text = field(item,"content")
        if role == "tool" && text == UNCERTAIN { uncertain = true }
        if role == "user" && edit_safe(text) { history.push(text.clone()) }
        if tty && (role == "user" || role == "assistant") && !text.is_empty() && safe_text(text,true) {
            let prefix = if role == "user" { "❯ " } else { "" }
            std.sys.Stdio.write_out("$prefix$text\n")?
        }
    }
    if uncertain { std.sys.Stdio.eprintln("上次中断时有工具执行结果未知，请先核对。不会自动重试。") }
    history
}
