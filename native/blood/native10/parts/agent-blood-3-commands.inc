
pub fn run_agent_cli() -> u8
    needs { Links7, Crew6, Shell6, State6, Resource6, Network, HostIO, ProjectTools, SessionIO, std.sys.Stdio, std.sys.FsSys, std.sys.Env, std.sys.Clock, std.sys.Random }
    fails { std.sys.IoError } {
    let args = std.os.args()
    if std.os.windows() && !args.is_empty() {
        if args==["plugin","list"] { std.sys.Stdio.write_out("[]\n")?; return 0 }
        if one6(["plugin","lsp","daemon","--blood-worker"],args[0]) {
            std.sys.Stdio.eprintln("Windows 精简版未启用此可选功能。使用 /tools all 查看可用工具。")
            return 2
        }
    }
    if !args.is_empty() && args[0]=="models" { return models9(args)? }
    if !args.is_empty() && (args[0]=="plugin" || args[0]=="lsp") { return plugin_cli7(args)? }
    if !args.is_empty() && args[0]=="daemon" { return daemon7(args)? }
    if !args.is_empty() && args[0]=="review" {
        if args.len()>2 { std.sys.Stdio.eprintln("用法 xiaok review [--staged | --patch | --unstaged]"); return 2 }
        if HostIO.setup(0)!=1 { return 1 }
        defer HostIO.restore()
        return review8(if args.len()==2 { args[1].clone() } else { "" },"user",false)?
    }
    if args == ["--blood-worker"] { return worker6()? }
    if args == ["--help"] || args == ["-h"] || args == ["chat","--help"] || args == ["chat","-h"] {
        std.sys.Stdio.write_out(agent_help())?
        return 0
    }
    if args == ["--version"] || args == ["-V"] || args == ["version"] {
        std.sys.Stdio.write_out("2.1.0\n")?
        return 0
    }
    let .Some(a) = agent_options(args) else {
        std.sys.Stdio.eprintln(agent_help())
        return 2
    }
    agent_chat(mut a)?
}
