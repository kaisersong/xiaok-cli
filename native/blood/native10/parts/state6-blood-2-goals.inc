
priv fn state6_goal(session:Session,text:str,requestSource:str,direct:bool,restricted:bool) -> bool
    needs {State6,std.sys.Env,std.sys.FsSys} {
    if requestSource!="user" || !(session.requestSource is .User) || !session_id_ok(session.id) ||
        !direct || restricted { return false }
    let sid=session.id
    defer State6.end()
    if text.trim().is_empty() || !safe_text(text,true) || text.len()>8192 { return false }
    let data = read6(sid,true) ?? return false
    let g = Goal6 { session:sid.clone(),text:text.clone() }
    for i in 0..data.goals.len() {
        if data.goals[i].session == sid {
            data.goals[i] = g
            return save6(data,requestSource)==1
        }
    }
    data.goals.push(g)
    save6(data,requestSource)==1
}

priv fn state6_turn(session:Session,requestSource:str,restricted:bool) -> bool
    needs {State6,std.sys.Env,std.sys.FsSys} {
    if requestSource!="user" || !(session.requestSource is .User) || !session_id_ok(session.id) || restricted { return false }
    let sid=session.id
    defer State6.end()
    let data = read6(sid,false) ?? return false
    for i in 0..data.goals.len() {
        if data.goals[i].session==sid {
            if data.goals[i].turn>=1000000000 { return false }
            data.goals[i].turn += 1
            return save6(data,requestSource)==1
        }
    }
    true
}

priv fn notes6(mut data:Store6,n:std.json.DocNode,read:bool,id:str,now:u64) -> Option<str> {
    if !read {
        let note = Note6 { id:id.clone(),content:field(n,"content"),tags:strings6(n,"tags"),createdMs:now }
        data.notes.push(note.clone())
        return .Some(std.json.encode(note))
    }
    let query = std.text.ascii_lower_str(field(n,"query"))
    let limit = tool_number(n,"limit",10)
    if limit>20 { limit=20 }
    let matches:Vec<Note6> = []
    for i in 0..data.notes.len() {
        let note = data.notes[data.notes.len()-1-i]
        if query.is_empty() || std.text.ascii_lower_str(note.content).contains(query) ||
            std.text.ascii_lower_str(std.text.join(note.tags," ")).contains(query) {
            matches.push(note.clone())
            if matches.len()>=limit { break }
        }
    }
    .Some(std.json.encode(matches))
}

priv fn jobs6(mut data:Store6,c:Call,n:std.json.DocNode,sid:str,id:str,now:u64,binding:str,requestSource:str) -> Option<str> needs {State6,std.sys.Env} {
    if requestSource!="agent" && !(requestSource=="user" && one6(["reminder_create","reminder_cancel"],c.name)) { return .None }
    let kind = if c.name.starts_with("task_") {"task"} else {"reminder"}
    if c.name.ends_with("_create") {
        let j = parse6(n,sid,kind,id,now,c.arguments) ?? return .None
        j.source=requestSource.clone()
        if kind=="task" && (binding.is_empty() || j.prompt.trim().is_empty()) { return .None }
        let permission = job_seal7(j,binding)
        if !permission.is_empty() {
            j.availability = "session_or_daemon"
            data.taskRoutes.push(TaskRoute6 {id:id.clone(),binding:permission})
        } else if requestSource=="user" { return .None }
        else if kind=="task" {
            data.taskRoutes.push(TaskRoute6 {id:id.clone(),binding:binding.clone()})
        }
        data.jobs.push(j.clone())
        return .Some(std.json.encode(j))
    }
    let cancel = c.name.ends_with("_cancel")
    let matches:Vec<Job6> = []
    for i in 0..data.jobs.len() {
        let j = data.jobs[i].clone()
        if j.session!=sid || !job_owner7(j) || j.kind!=kind || (requestSource=="agent" && j.source!="agent") { continue }
        if !cancel {
            matches.push(j)
        } else if j.reminderId==field(n,"${kind}_id") && j.status=="pending" {
            j.status = "cancelled"
            data.jobs[i] = j.clone()
            if kind=="task" { return .Some("{\"cancelledCount\":1}") }
            return .Some(std.json.encode(j))
        }
    }
    if cancel { return .None }
    .Some(std.json.encode(matches))
}

priv fn teams6(mut data:Store6,name:str,n:std.json.DocNode,sid:str,id:str,now:u64) -> Option<str> {
    if name=="team_create" {
        let team = Team6 { session:sid.clone(),teamId:id.clone(),name:field(n,"name"),
            owner:field(n,"owner"), members:strings6(n,"members") }
        if team.members.contains(team.owner) { return .None }
        data.teams.push(team.clone())
        return .Some(std.json.encode(team))
    }
    for i in 0..data.teams.len() {
        let team = data.teams[i].clone()
        if team.session!=sid || team.teamId!=field(n,"team_id") { continue }
        if name=="team_list_messages" { return .Some(std.json.encode(team.messages)) }
        if name=="team_delete" {
            let _ = data.teams.remove(i) ?? return .None
            return .Some(std.json.encode(team.teamId))
        }
        let from = field(n,"from")
        let to = field(n,"to")
        if name!="team_message" || from!=team.owner || !team.members.contains(to) { return .None }
        let mail = Mail6 { messageId:id.clone(),teamId:team.teamId,sender:from,recipient:to,body:field(n,"body"),sentMs:now }
        data.teams[i].messages.push(mail.clone())
        return .Some(std.json.encode(mail))
    }
    .None
}

priv fn goals6(mut data:Store6,name:str,n:std.json.DocNode,sid:str) -> Option<str> {
    for i in 0..data.goals.len() {
        let g = data.goals[i].clone()
        if g.session!=sid { continue }
        if name=="goal_get" { return .Some(std.json.encode(g)) }
        if g.status!="active" || g.accepted { return .None }
        if name=="goal_request_complete" {
            g.request = "complete_pending_review"
            g.reason = field(n,"summary")
        } else if name=="goal_request_blocked" {
            if g.turn<=g.lastTurn || g.turn>=1000000000 || g.count>=1000000000 { return .None }
            let fingerprint = field(n,"fingerprint")
            if g.lastTurn+1!=g.turn || g.fingerprint!=fingerprint { g.count=0 }
            g.lastTurn = g.turn
            g.fingerprint = fingerprint
            g.count += 1
            g.reason = field(n,"reason")
            g.request = if g.count>=3 {"blocked_pending_review"} else {"blocked_evidence_only"}
        } else { return .None }
        data.goals[i]=g.clone()
        return .Some(std.json.encode(g))
    }
    if name=="goal_get" { return .Some("null") }
    .None
}

priv fn plan6(mut data:Store6,c:Call,n:std.json.DocNode,sid:str,id:str) -> Option<str> needs {ProjectTools} {
    let target = field(n,"session_id")
    if field(n,"instance_id")!="native" || (target!="current" && target!=sid) { return .None }
    if c.name=="intent_create" {
        let kind = field(n,"intent_type")
        let mode = field(n,"continuation_mode")
        if field(n,"template_id")!="${kind}_v1" { return .None }
        if mode=="continue_active" || mode=="clarify" {
            // A follow-up cannot switch an existing owner, risk tier or delivery contract.
            for offset in 0..data.plans.len() {
                let i = data.plans.len()-1-offset
                let active = data.plans[i].clone()
                if active.session!=sid { continue }
                if active.records.is_empty() || active.activeStepId.is_empty() || active.status=="failed" { return .None }
                let old = strict(active.records[0]) ?? return .None
                for k in ["template_id","risk_tier","deliverable"] {
                    if field(old.root(),k)!=field(n,k) { return .None }
                }
                for k in ["delegation_boundary","explicit_constraints"] {
                    if strings6(old.root(),k)!=strings6(n,k) { return .None }
                }
                active.records.push(c.arguments.clone())
                data.plans[i] = active.clone()
                active.records = [c.arguments.clone()]
                return .Some(std.json.encode(active))
            }
            return .None
        }
        let steps:Vec<str> = match kind {
            "generate" => ["collect","normalize","compose","validate"],
            "revise" => ["inspect_current","identify_delta","rewrite","validate"],
            "summarize" => ["collect","extract","structure","finalize"],
            "analyze" => ["collect","compare","conclude","validate"],
            _ => return .None,
        }
        let stage = "$id:stage:1"
        let p = Plan6 { session:sid.clone(),intentId:id.clone(),stageId:stage.clone(),
            activeStepId:"$stage:step:${steps[0]}",steps:steps,records:[c.arguments.clone()] }
        data.plans.push(p.clone())
        return .Some(std.json.encode(p))
    }
    for i in 0..data.plans.len() {
        let p = data.plans[data.plans.len()-1-i].clone()
        if p.session!=sid { continue }
        if p.intentId!=field(n,"intent_id") { return .None }
        if c.name=="intent_step_update" {
            if p.activeStepId!=field(n,"active_step_id") || p.index>=p.steps.len() || p.status=="failed" { return .None }
            p.status = field(n,"step_status")
            if p.status=="blocked" && field(n,"blocked_reason").is_empty() { return .None }
            if p.status=="completed" {
                p.index += 1
                if p.index<p.steps.len() {
                    p.activeStepId = "${p.stageId}:step:${p.steps[p.index]}"
                    p.status = "running"
                } else {
                    p.activeStepId = ""
                    p.status = "pending_review"
                }
            }
        } else if c.name=="intent_stage_artifact" {
            if field(n,"stage_id")!=p.stageId { return .None }
            let path = field(n,"path")
            let value = field(n,"inline_value")
            if field(n,"storage")=="file_ref" {
                if path.is_empty() || !value.is_empty() { return .None }
                let file = tool_file(path) ?? return .None
                if !file.exists { return .None }
            } else if !path.is_empty() || value.is_empty() { return .None }
        } else if c.name!="intent_salvage" { return .None }
        p.records.push(c.arguments.clone())
        let at = data.plans.len()-1-i
        data.plans[at] = p.clone()
        p.records = [c.arguments.clone()]
        return .Some(std.json.encode(p))
    }
    .None
}

priv fn state6_run(c:Call,mut grant:ToolGrant,sid:str,binding:str) -> ToolResult
    needs {State6,ProjectTools,HostIO,std.sys.FsSys,std.sys.Env,std.sys.Clock,std.sys.Random} {
    let exact = grant.approved.clone()
    grant.approved = .None
    let allowed = exact ?? return ToolResult {}
    if grant.requestSource!="agent" || c.id!=allowed.id || c.id.is_empty() ||
        c.name!=allowed.name || c.arguments!=allowed.arguments || !state6_valid(c) { return ToolResult {} }
    let read = one6(["notebook_read","task_list","reminder_list","goal_get","team_list_messages"],c.name)
    if !read && (!grant.manual || !grant.interactive || grant.auto) { return ToolResult {} }
    let doc = strict(c.arguments) ?? return ToolResult {}
    let n = doc.root()
    let now = now6()
    let id = ""
    if !read {
        let uuid = std.Uuid.v4() ?? return ToolResult {}
        id = uuid.text()
    }
    defer State6.end()
    let data = read6(sid,!read) ?? return ToolResult {text:"私有状态目录不可用、繁忙或数据异常。"}
    let out = if c.name.starts_with("notebook_") { notes6(mut data,n,read,id,now) }
        else if c.name.starts_with("task_") || c.name.starts_with("reminder_") { jobs6(mut data,c,n,sid,id,now,binding,grant.requestSource) }
        else if c.name.starts_with("team_") { teams6(mut data,c.name,n,sid,id,now) }
        else if c.name.starts_with("goal_") { goals6(mut data,c.name,n,sid) }
        else { plan6(mut data,c,n,sid,id) }
    let text = out ?? return ToolResult {text:"缺少当前会话的授权目标，或参数、时间、操作顺序不符合限制。"}
    if text.len()>65536 || !safe_text(text,true) { return ToolResult {text:"结果过大或不安全。"} }
    if !read {
        let saved = save6(data,grant.requestSource)
        if saved!=1 { return ToolResult {text:"状态写入未确认，请先检查记录。",uncertain:saved<0} }
    }
    ToolResult {ok:true,text:text}
}
