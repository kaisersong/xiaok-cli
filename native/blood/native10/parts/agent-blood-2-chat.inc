
priv fn agent_chat(mut a: AgentOptions)
    -> u8 needs { Links7, Crew6, Shell6, State6, Resource6, ProjectTools, HostIO, Network, SessionIO, std.sys.Stdio, std.sys.FsSys,
                  std.sys.Env, std.sys.Clock, std.sys.Random } fails { std.sys.IoError } {
    for host in a.routes {
        if Resource6.route(host)!=1 { std.sys.Stdio.eprintln("需要明确的完整域名。");return 2 }
    }
    let crew: Vec<Member6> = []
    defer Crew6.close_all()
    defer disconnect7()
    let single = !a.common.prompt.is_empty()
    if single && a.common.prompt.trim().starts_with("!") {
        std.sys.Stdio.eprintln("本地命令请直接键入交互终端。")
        return 2
    }
    let tty = !single && !a.list && !a.view && a.import_path.is_empty() && std.sys.Stdio.is_tty(0) && std.sys.Stdio.is_tty(1)
    if a.native_build10 && !tty {
        std.sys.Stdio.eprintln("--windows-native-build 只能在本机交互终端逐条确认。")
        return 2
    }
    // 2 opts this console in to native build proposals, never to execution.
    if HostIO.setup(if a.native_build10 { 2 } else if tty { 1 } else { 0 }) != 1 { return 1 }
    defer HostIO.restore()
    defer net_close()
    defer session_close()
    let token = std.bytes.Bytes.new()
    defer token.truncate_zeroize(0)
    let issue = Selection9.Invalid
    let selected10=selected_target9(a.common,mut issue)
    let unlocked10=false
    if selected10.is_none() && tty && !a.view && !a.common.tailnet &&
       ((issue is .PrivateHttp) || (issue is .ReferencedHttp)) {
        let guarded=a.common.clone()
        guarded.tailnet=true
        let .Some(shown)=default_target(guarded) else {
            std.sys.Stdio.eprintln("配置已变化，请核对后重新启动。")
            return 2
        }
        if !locked10(a,shown)? { return if HostIO.signal()==0 { 0 } else { 130 } }
        selected10=rechecked10(guarded,shown)
        if selected10.is_none() {
            std.sys.Stdio.eprintln("配置已变化，请核对后重新启动。")
            return 2
        }
        a.common.tailnet=true
        unlocked10=true
    }
    let .Some(target) = selected10 else {
        std.sys.Stdio.eprintln(selection_error9(issue))
        return 2
    }
    if target.plan9 && a.mode=="interactive" { a.mode="plan" }
    let provider = agent_binding(target)
    if a.list {
        let .Some(list) = session_list(provider,target.model) else { return session_problem() }
        std.sys.Stdio.write_out("${std.json.encode_pretty(list)}\n")?
        return 0
    }
    let .Some(session) = session_open(provider,target.model,a.resume,a.continuing,a.fork_id)
        else { return session_problem() }
    if !a.import_path.is_empty() { return import7(mut session,a.import_path)? }
    if a.view { let _ = restore_inputs(session,true)?; return 0 }
    let e = editor(tty)
    if tty {
        let cwd = std.sys.cwd() ?? ""
        let label = std.path.file_name(cwd) ?? ""
        let project = if safe_text(label,false) { label } else { "" }
        std.sys.Stdio.write_out("小 K · ${target.model}   $project   /help   Ctrl+C 取消\n")?
        if a.common.tailnet { std.sys.Stdio.write_out("使用指定的内网 HTTP 模型，工具结果将发往该地址。\n")? }
    }
    let history = restore_inputs(session,tty)?
    if tty && (a.continuing || !a.resume.is_empty()) { show_inbox7(session.id)? }
    if single {
        let _ = state6_turn(session,"user",a.dry || a.mode=="plan")
        return agent_turn(a,mut target,mut token,mut session,mut crew,a.common.prompt,mut e,history)?
    }
    let esc8=std.sys.Env.var("XIAOK_NO_ESC_INTERRUPT")!=.Some("1")
    loop {
        let direct=false
        let line: Option<str> = if tty {
            if e.closed { break }
            e.index = history.len()
            if e.queued { edit_draw(e.queue8)? } else { edit_draw(e.line)? }
            let stop = false
            if e.queued { std.sys.Stdio.write_out("\n")? }
            else {
                loop {
                    let k = keys(mut e,history,false,true)?
                    if k is .Close { stop = true; break }
                    if k is .Submit { break }
                    if k is .Pages {
                        HostIO.busy(3)
                        transcript8(session)?
                        HostIO.busy(0)
                        edit_draw(e.line)?
                        continue
                    }
                    if k is .Cycle {
                        a.mode=if a.mode=="interactive" { "auto" } else if a.mode=="auto" { "plan" } else { "interactive" }
                        if a.mode=="plan" { queued_tick6(mut crew,a,target,token) }
                        std.sys.Stdio.write_out("\r\x1b[2K权限模式 ${a.mode}\n")?
                        edit_draw(e.line)?
                        continue
                    }
                    if k is .Idle {
                        queued_tick6(mut crew,a,target,token)
                        if state6_due(session.id,a.common,target,!unlocked10 && !a.dry && a.mode!="plan") is .Some(due) {
                            let label = safe_result(due.content)
                            std.sys.Stdio.write_out("\r\x1b[2K到期 · $label\n")?
                            let ok = due.kind == "reminder"
                            if !unlocked10 && due.kind == "task" && task_policy6(due.original) &&
                                job_route_current6(a.common,target) && unlock9(mut target,false,mut token) {
                                let one = std.json.encode(Message {role:"user",content:due.prompt.clone()})
                                let model = std.json.encode(target.model)
                                let body = "{\"model\":$model,\"stream\":true,\"messages\":[$one]}"
                                let silent = editor(false)
                                HostIO.busy(1)
                                ok = try {
                                    let reply = request9(target,token,body,a.common.timeout_ms,false,mut silent,[],a.common.tailnet)?
                                    if reply.calls.is_empty() && !reply.text.is_empty() && safe_text(reply.text,true) {
                                        std.sys.Stdio.write_out("${reply.text}\n")?
                                        true
                                    } else { false }
                                } catch { _ => { std.sys.Stdio.eprintln("定时任务没有取得可用结果。");false } }
                                HostIO.busy(0)
                            }
                            if !state6_ack(session.id,due.id,ok) { std.sys.Stdio.eprintln("到期任务未能记录结果。") }
                            edit_draw(e.line)?
                        }
                    }
                }
            }
            if stop { break }
            let text = if e.queued {
                e.queued=false
                e.queue8.text.clone()
            } else {
                direct=!e.line.indirect
                let typed=e.line.text.clone()
                let held=e.held8.clone()
                e=editor(true)
                e.line=held
                typed
            }
            e.esc8=esc8
            .Some(text)
        } else {
            try { pipe_line()? } catch {
                std.Malformed { .. } => { std.sys.Stdio.eprintln("无效的标准输入。"); return 2 },
            }
        }
        let .Some(text) = line else { break }
        let cmd = text.trim()
        if cmd.is_empty() { continue }
        if cmd.starts_with("!") {
            if !direct || cmd.contains("\n") || cmd.contains("\t") {
                std.sys.Stdio.eprintln("本地命令请直接键入交互终端。")
                if !tty { return 2 }
                continue
            }
            direct_shell8(cmd[1..cmd.len()].trim(),direct,a,"user")?
            continue
        }
        if cmd == "/quit" || cmd == "/exit" || cmd == "exit" { break }
        if tty && one6(["/review","/review --staged","/review --patch","/diff","/diff --staged","/diff --cached"],cmd) {
            let option=if cmd=="/review" { "" } else if cmd=="/review --patch" { "--patch" }
                else if cmd=="/diff" { "--unstaged" } else { "--staged" }
            let _=review8(option,"user",a.dry || a.mode=="plan")?
            continue
        }
        if cmd=="/version" { std.sys.Stdio.write_out("xiaok 2.1.0\n")?; continue }
        if cmd=="/models" {
            HostIO.busy(3)
            let choice=list_models8(target,direct)?
            HostIO.busy(0)
            let .Some(id)=choice else { continue }
            cmd="/model $id"
        }
        if tty && cmd=="/context" { context8(session.view8,a,target)?; continue }
        if tty && cmd=="/context clear" {
            session.view8.document=""
            session.view8.revision=""
            std.sys.Stdio.write_out("已取消待引用的项目说明。\n")?
            continue
        }
        if tty && cmd.starts_with("/context add ") {
            attach8(mut session.view8,cmd[13..cmd.len()].trim(),direct)?
            continue
        }
        if tty && cmd=="/compact" {
            let result=arm_fold8(mut session)
            std.sys.Stdio.write_out("$result\n")?
            continue
        }
        if tty && cmd=="/compact undo" {
            session.view8.skip=0
            session.view8.folded=0
            session.view8.summary=""
            std.sys.Stdio.write_out("已恢复完整历史。\n")?
            continue
        }
        if tty && (cmd=="/statusline" || cmd=="/statusline on" || cmd=="/statusline off") {
            if cmd=="/statusline off" {
                session.view8.line=false
                std.sys.Stdio.write_out("已关闭用量显示。\n")?
            } else {
                if cmd=="/statusline on" { session.view8.line=true }
                std.sys.Stdio.write_out("${status8(session.view8,a,target)}\n")?
            }
            continue
        }
        if cmd == "/help" { std.sys.Stdio.write_out(agent_help())?; continue }
        if cmd == "/session" { std.sys.Stdio.write_out("${session.id}\n")?; continue }
        if cmd=="/tools" || cmd=="/tools all" {
            std.sys.Stdio.write_out(tools_view8(a.full,cmd=="/tools all",a.mode=="plan"))?
            continue
        }
        if cmd.starts_with("/goal ") && tty {
            if state6_goal(session,cmd[6..cmd.len()].trim(),"user",direct,a.dry || a.mode=="plan") { std.sys.Stdio.write_out("已设定当前目标。\n")? }
            else if !direct { std.sys.Stdio.eprintln("设定目标请直接键入 /goal 和目标内容。") }
            else { std.sys.Stdio.eprintln("无法设定目标，请检查模式和项目权限。") }
            continue
        }
        if cmd == "/mode" || cmd.starts_with("/mode ") {
            if cmd != "/mode" {
                if !direct {
                    std.sys.Stdio.eprintln("更改权限模式请直接键入 /mode 和模式名。")
                    continue
                }
                let value=cmd[6..cmd.len()].trim()
                let selected=if value=="default" { "interactive" } else { value.clone() }
                if !tty || (selected != "auto" && selected != "plan" && selected != "interactive" && selected != "yolo") {
                    std.sys.Stdio.eprintln("交互终端支持 interactive、plan、auto 和 yolo。"); continue
                }
                a.mode = selected.clone()
                if a.mode=="plan" { queued_tick6(mut crew,a,target,token) }
            }
            std.sys.Stdio.write_out("权限模式 ${a.mode}\n")?
            continue
        }
        if cmd == "/model" { std.sys.Stdio.write_out("${target.model}\n")?; continue }
        if cmd == "/clear" || cmd == "/new" || cmd.starts_with("/model ") {
            if cmd.starts_with("/model ") {
                if tty && !direct {
                    std.sys.Stdio.eprintln("切换模型请直接键入 /models 或 /model ID。")
                    continue
                }
                let requested=cmd[7..cmd.len()].trim()
                let .Some(selected) = resolve_model(target,requested) else {
                    std.sys.Stdio.eprintln("请使用当前服务商的模型 ID。")
                    continue
                }
                if unlocked10 && selected!=target.model {
                    std.sys.Stdio.eprintln("当前授权仅适用于本次选定的模型。请用 -m 重新启动。")
                    continue
                }
                if !model_current8(a.common,mut target,token,requested,selected) {
                    std.sys.Stdio.eprintln("模型配置已变化。请核对配置后重新打开。")
                    continue
                }
                if selected==target.model {
                    std.sys.Stdio.write_out("当前模型 ${target.model}\n")?
                    continue
                }
                target.model = selected
                a.common.model = requested.clone()
            }
            disconnect7()
            Crew6.close_all()
            crew.clear()
            let _ = Shell6.approval(-2,"","")
            session_close()
            let .Some(next) = session_open(provider,target.model,"",false,"") else { return session_problem() }
            session = next
            history.clear()
            if tty { std.sys.Stdio.write_out("新会话 · ${target.model}\n")? }
            continue
        }
        if tty && (cmd=="/reminder" || cmd.starts_with("/reminder ")) {
            let request=cmd[9..cmd.len()].trim()
            let output=direct_reminder7(request,session,target,a.dry || a.mode=="plan","user",direct)
            std.sys.Stdio.write_out("$output\n")?
            continue
        }
        if tty && one6(["/reminders","/remind","/reminder-cancel"],cmd.split(" ")[0]) {
            std.sys.Stdio.write_out("提醒命令已合并，请使用 /reminder。\n$HELP_REMINDER7\n")?
            continue
        }
        if cmd=="/inbox" && tty {
            let entries=inbox7(session.id,false) ?? []
            if entries.is_empty() { std.sys.Stdio.write_out("当前会话暂无后台通知。\n")? }
            for item in entries {
                std.sys.Stdio.write_out("${date6(item.atMs)} · ${safe_result(item.text)}\n")?
            }
            continue
        }
        if cmd=="/plugins" || cmd=="/plugin" {
            let db=registry7() ?? Registry7 {}
            std.sys.Stdio.write_out("${summary7(db,"")}\n")?
            continue
        }
        if tty && cmd.starts_with("/") && cmd.contains(":") {
            if !direct {
                std.sys.Stdio.eprintln("调用插件请直接键入插件指令。")
                continue
            }
            if command7(cmd) is .Some(instructions) {
                let _ = state6_turn(session,"user",a.dry || a.mode=="plan")
                let _ = agent_turn(a,mut target,mut token,mut session,mut crew,instructions,mut e,history)?
                continue
            }
        }
        if cmd.starts_with("/") {
            std.sys.Stdio.eprintln("不支持此命令。输入 /help 查看可用操作。")
            if !tty { return 2 }
            continue
        }
        if tty && history.len() < 256 { history.push(text.clone()) }
        e.index = history.len()
        let _ = state6_turn(session,"user",a.dry || a.mode=="plan")
        let code = agent_turn(a,mut target,mut token,mut session,mut crew,text,mut e,history)?
        if code != 0 && !tty { return code }
        if HostIO.signal() != 0 { break }
    }
    if tty && session.messages != "[]" {
        std.sys.Stdio.write_out("继续上次工作  xiaok -c  或  xiaok --resume ${session.id}\n")?
    }
    if HostIO.signal() == 0 { 0 } else { 130 }
}
