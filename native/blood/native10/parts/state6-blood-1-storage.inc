namespace fastcli

extern service State6 {
    fn tomorrow(now:u64,hour:u64,minute:u64) -> u64 = "xk_tomorrow7"
    fn begin(base:[u8], key:[u8], create:i32) -> i32 = "xk_s6_begin"
    fn load(mut buf:[u8]) -> i32 = "xk_s6_load"
    fn save(base:[u8],data:[u8],source:i32) -> i32 = "xk_s6_save"
    fn end() = "xk_s6_end"
    fn identity(base:[u8], mut data:[u8]) -> i32 = "xk_identity7"
    fn lease(base:[u8],key:[u8],op:i32) -> i32 = "xk_lease7"
    fn drop_owner() = "xk_drop7"
    fn wait_owner(ms:i32) -> i32 = "xk_wait7"
    fn detach(model:[u8],tailnet:i32,ms:u64) -> i32 = "xk_detach7"
    fn handshake() -> i32 = "xk_handshake7"
}

@derive(std.Json)
priv struct Due6 {
    id:str
    kind:str
    content:str
    prompt:str
    original:str
}

@derive(std.Json)
priv struct Job6 {
    reminderId:str
    createdMs:u64
    taskType:str
    timezone:str
    session:str
    source:str
    kind:str
    content:str
    prompt:str
    scheduleAt:str
    dueMs:u64
    intervalMs:u64
    maxOccurrences:u64
    original:str
    count:u64 = 0
    claim:str = ""
    status:str = "pending"
    availability:str = "online_session_only"
}

@derive(std.Json)
priv struct Team6 {
    session:str
    teamId:str
    name:str
    owner:str
    members:Vec<str>
    messages:Vec<Mail6> = []
}

@derive(std.Json)
priv struct Mail6 {
    messageId:str
    teamId:str
    sender:str
    recipient:str
    body:str
    sentMs:u64
    delivery:str = "local_inbox_only"
}

@derive(std.Json)
priv struct Goal6 {
    session:str
    text:str
    status:str = "active"
    request:str = ""
    reason:str = ""
    fingerprint:str = ""
    count:u64 = 0
    turn:u64 = 0
    lastTurn:u64 = 0
    accepted:bool = false
}

@derive(std.Json)
priv struct Plan6 {
    session:str
    intentId:str
    stageId:str
    activeStepId:str
    steps:Vec<str>
    index:u64 = 0
    status:str = "running"
    accepted:bool = false
    records:Vec<str> = []
}

@derive(std.Json)
priv struct Note6 {
    id:str
    content:str
    tags:Vec<str>
    createdMs:u64
}

@derive(std.Json)
priv struct TaskRoute6 {
    id:str
    binding:str
}

@derive(std.Json)
priv struct Store6 {
    version:u64 = 1
    jobs:Vec<Job6> = []
    teams:Vec<Team6> = []
    goals:Vec<Goal6> = []
    plans:Vec<Plan6> = []
    notes:Vec<Note6> = []
    taskRoutes:Vec<TaskRoute6> = []
    inbox:Vec<Notice7> = []
}

priv fn base6() -> str needs {std.sys.Env} {
    let base = config_dir10() ?? ""
    if !base.is_empty() { return base }
    let home = profile_home10() ?? return ""
    std.path.join(home,".xiaok")
}

priv fn read6(sid:str, create:bool) -> Option<Store6> needs {State6,std.sys.Env,std.sys.FsSys} {
    if !session_id_ok(sid) { return .None }
    project_store7(create)
}

priv fn project_store7(create:bool) -> Option<Store6> needs {State6,std.sys.Env,std.sys.FsSys} {
    let cwd = std.sys.cwd() ?? return .None
    let key = std.enc.hex_str(std.crypto.sha256(cwd))
    let count = State6.begin(base6(),key,if create {1} else {0})
    if count < 0 { return .None }
    if count == 0 { return .Some(Store6 {}) }
    let bytes = std.bytes.Bytes.zeroed(count.to_u64())
    let view = bytes.slice_mut(0,count.to_u64())
    if State6.load(mut view)!=count { return .None }
    let raw = bytes.to_str() ?? return .None
    let doc = strict(raw) ?? return .None
    if tool_number(doc.root(),"version",0) != 1 { return .None }
    let data = std.json.decode<Store6>(raw) ?? return .None
    let encoded = std.json.encode(data)
    if encoded != raw {
        // Old state did not carry model authorization. Keep its records readable,
        // but require a new approved task to send an old prompt to a model.
        let prefix = raw[0..raw.len()-1]
        if !data.inbox.is_empty() { return .None }
        let no_routes = data.taskRoutes.is_empty() && ("$prefix,\"taskRoutes\":[],\"inbox\":[]}"==encoded ||
            raw.ends_with(",\"inbox\":[]}") && raw.replace(",\"inbox\":[]}",",\"taskRoutes\":[],\"inbox\":[]}") == encoded)
        if "$prefix,\"inbox\":[]}"!=encoded && !no_routes { return .None }
    }
    .Some(data)
}

priv fn save6(data:Store6, source:str) -> i32 needs {State6,std.sys.Env} {
    let src:i32 = match source {
        "agent" => 1,
        "user" => 2,
        "scheduler" => 3,
        _ => return 0,
    }
    State6.save(base6(),std.json.encode(data),src)
}

priv fn now6() -> u64 needs {std.sys.Clock} {
    (std.sys.Clock.wall().ns / 1000000).to_u64()
}

priv fn date6(ms:u64) -> str {
    std.time.format_rfc3339(std.time.Timestamp { ns:ms.to_i64()*1000000 })
}

priv fn strings6(n:std.json.DocNode,k:str) -> Vec<str> {
    let a = n.get(k) ?? return []
    let text = std.text.from_utf8_slice(a.raw_bytes()) ?? return []
    std.json.decode<Vec<str>>(text) ?? []
}

priv fn shape6(n:std.json.DocNode,keys:Vec<str>,required:Vec<str>) -> bool {
    if !only(n,keys) { return false }
    for k in required {
        if n.get(k).is_none() { return false }
    }
    for k in keys {
        let .Some(v) = n.get(k) else { continue }
        if k == "interval_ms" || k == "max_occurrences" || k == "limit" {
            let value = v.as_u64() ?? return false
            if value == 0 || value > 31536000000 { return false }
        } else if k == "members" || k == "tags" || k == "explicit_constraints" ||
            k == "delegation_boundary" || (k == "summary" && required.contains("summary") && required.contains("intent_id")) {
            if !v.is_array() || v.len()>32 || (required.contains(k) && v.len()==0) { return false }
            let values = strings6(n,k)
            if values.len() != v.len() { return false }
            let seen = Set.new<str>()
            for x in values {
                if x.trim().is_empty() || x.len()>1024 || !safe_text(x,false) || seen.contains(x) { return false }
                seen.insert(x.clone())
            }
        } else {
            let s = v.as_str() ?? return false
            if (s.trim().is_empty() && k!="query") || s.len()>8192 || !safe_text(s,true) { return false }
        }
    }
    true
}

priv fn state6_valid(c:Call) -> bool {
    if c.arguments.len() > 32768 { return false }
    let doc = strict(c.arguments) ?? return false
    let n = doc.root()
    match c.name {
        "goal_get" => shape6(n,[],[]),
        "goal_request_blocked" => shape6(n,["reason", "fingerprint"],["reason", "fingerprint"]),
        "goal_request_complete" => shape6(n,["summary"],["summary"]),
        "intent_create" => shape6(n,["instance_id", "session_id", "raw_intent", "normalized_intent", "intent_type", "deliverable", "explicit_constraints", "delegation_boundary", "risk_tier", "template_id", "continuation_mode"],["instance_id", "session_id", "raw_intent", "normalized_intent", "intent_type", "deliverable", "risk_tier", "template_id"]) &&
            one6(["generate", "revise", "summarize", "analyze"],field(n,"intent_type")) &&
            one6(["low", "medium", "high"],field(n,"risk_tier")) &&
            one6(["new_intent", "continue_active", "clarify", ""],field(n,"continuation_mode")),
        "intent_salvage" => shape6(n,["instance_id", "session_id", "intent_id", "summary", "reason"],["instance_id", "session_id", "intent_id", "summary"]),
        "intent_stage_artifact" => shape6(n,["instance_id", "session_id", "intent_id", "stage_id", "label", "kind", "storage", "path", "inline_value", "summary", "structural_validation", "semantic_validation"],["instance_id", "session_id", "intent_id", "stage_id", "label", "kind", "storage", "structural_validation", "semantic_validation"]) &&
            one6(["inline", "file_ref"],field(n,"storage")) &&
            one6(["pending", "passed", "failed"],field(n,"structural_validation")) &&
            one6(["pending", "passed", "failed"],field(n,"semantic_validation")),
        "intent_step_update" => shape6(n,["instance_id", "session_id", "intent_id", "active_step_id", "step_status", "breadcrumb", "blocked_reason", "receipt_note"],["instance_id", "session_id", "intent_id", "active_step_id", "step_status", "breadcrumb"]) &&
            one6(["running", "blocked", "completed", "failed"],field(n,"step_status")),
        "notebook_read" => shape6(n,["query", "limit"],[]),
        "notebook_write" => shape6(n,["content", "tags"],["content"]),
        "reminder_cancel" => shape6(n,["reminder_id"],["reminder_id"]),
        "reminder_create" => shape6(n,["request", "content", "schedule_at", "timezone"],[]),
        "reminder_list" => shape6(n,[],[]),
        "task_cancel" => shape6(n,["task_id"],["task_id"]),
        "task_create" => shape6(n,["content", "schedule_at", "interval_ms", "max_occurrences", "execution_prompt", "timezone"],["content", "schedule_at"]),
        "task_list" => shape6(n,[],[]),
        "team_create" => shape6(n,["name", "owner", "members"],["name", "owner", "members"]),
        "team_delete" => shape6(n,["team_id"],["team_id"]),
        "team_list_messages" => shape6(n,["team_id"],["team_id"]),
        "team_message" => shape6(n,["team_id", "from", "to", "body"],["team_id", "from", "to", "body"]),
        _ => false,
    }
}

priv fn one6(values:Vec<str>, value:str) -> bool { values.contains(value) }

priv fn parse6(n:std.json.DocNode, sid:str, kind:str, id:str, now:u64, raw:str) -> Option<Job6> needs {State6} {
    let when = field(n,"schedule_at")
    let tz = field(n,"timezone")
    let text = field(n,"content")
    let request = field(n,"request")
    if now>9000000000000 { return .None }
    let ms:u64 = 0
    if !request.is_empty() {
        if !text.is_empty() || !when.is_empty() || kind!="reminder" { return .None }
        for unit in ["秒","分钟","小时","天"] {
            let parts = request.split("$unit后提醒我")
            if parts.len() != 2 { continue }
            let num = std.num.parse_u64(parts[0].trim()) ?? return .None
            if num==0 || num>36500 { return .None }
            let factor:u64 = match unit { "秒" => 1000, "分钟" => 60000, "小时" => 3600000, _ => 86400000 }
            ms = now + factor*num
            text = parts[1].trim()
            break
        }
        if ms==0 {
            let parts=request.split("提醒我")
            if parts.len()!=2 || !tz.is_empty() { return .None }
            ms=tomorrow7(parts[0],now)
            text=parts[1].trim()
        }
    } else {
        if when.is_empty() { return .None }
        if when.len() == 19 || when.len() == 16 {
            if when.len() == 16 { when = "$when:00" }
            if tz=="UTC" { when = "${when}Z" }
            else if tz=="Asia/Shanghai" { when = "$when+08:00" }
            else { return .None }
        }
        let time = std.time.parse_rfc3339(when) ?? return .None
        if time.ns<=0 { return .None }
        ms = (time.ns / 1000000).to_u64()
    }
    let interval = tool_number(n,"interval_ms",0)
    let limit = tool_number(n,"max_occurrences",0)
    if ms<=now || ms>9000000000000 || text.is_empty() || limit>10000 ||
        (interval>0 && interval<1000) || (interval==0 && limit>1) { return .None }
    .Some(Job6 { session:sid.clone(), source:"agent", reminderId:id.clone(), kind:kind.clone(),
        taskType:if kind=="task" {"scheduled_task"} else {"reminder"}, createdMs:now,
        timezone:if tz.is_empty() {"UTC"} else {tz.clone()},
        content:text.clone(), prompt:tool_value(n,"execution_prompt",text), scheduleAt:date6(ms),
        dueMs:ms, intervalMs:interval, maxOccurrences:limit, original:raw.clone() })
}

// The original approved input must still describe the stored scheduled action.
// This catches torn or inconsistent state, not malicious same-UID replacement.
priv fn confirmed6(j:Job6) -> bool needs {State6} {
    if !session_id_ok(j.reminderId) || (j.kind!="task" && j.kind!="reminder") ||
        j.count>=1000000000 || j.dueMs>9000000000000 || j.dueMs==0 { return false }
    let request = Call {name:"${j.kind}_create",arguments:j.original.clone()}
    if !state6_valid(request) { return false }
    let doc = strict(j.original) ?? return false
    let initial = parse6(doc.root(),j.session,j.kind,j.reminderId,j.createdMs,j.original) ?? return false
    if j.count==0 {
        if j.dueMs!=initial.dueMs || !j.claim.is_empty() { return false }
    } else if j.intervalMs==0 || (j.maxOccurrences>0 && j.count>=j.maxOccurrences) ||
        j.claim!="${j.reminderId}:${j.count-1}" { return false }
    initial.content==j.content && initial.prompt==j.prompt && initial.taskType==j.taskType &&
        initial.intervalMs==j.intervalMs && initial.maxOccurrences==j.maxOccurrences &&
        initial.timezone==j.timezone && j.scheduleAt==date6(j.dueMs)
}

// Save before presenting the prompt. A crash between claim and acknowledgement
// leaves a visible running entry, never a second unapproved execution.
priv fn task_policy6(original:str) -> bool needs {Shell6,HostIO,std.sys.Env,std.sys.FsSys} {
    verdict6(Call {name:"task_create",arguments:original.clone()})==2
}

priv fn state6_due(sid:str, opts:Options, target:Target, run_tasks:bool, background:bool=false) -> Option<Due6>
    needs {State6,Shell6,HostIO,std.sys.Env,std.sys.Clock,std.sys.FsSys} {
    defer State6.end()
    let data = read6(sid,false) ?? return .None
    let now = now6()
    for i in 0..data.jobs.len() {
        let j = data.jobs[i].clone()
        if !job_owner7(j) || j.session!=sid || j.status!="pending" || j.dueMs>now { continue }
        if !confirmed6(j) { continue }
        if !authorized_job7(j,data,target,background) { continue }
        if j.kind=="task" && (!run_tasks || j.prompt.trim().is_empty() || !task_policy6(j.original) ||
            !job_route_current6(opts,target)) { continue }
        if j.kind=="reminder" && verdict6(Call {name:"reminder_create", arguments:j.original.clone()})!=2 { continue }
        j.status = "running"
        j.claim = "${j.reminderId}:${j.count}"
        if background { j.claim="daemon:${j.claim}" }
        data.jobs[i] = j.clone()
        if save6(data,"scheduler")!=1 { return .None }
        return .Some(Due6 { id:j.claim,kind:j.kind,content:j.content,prompt:j.prompt,original:j.original })
    }
    .None
}

priv fn state6_ack(sid:str,id:str,ok:bool, notice:str="") -> bool needs {State6,std.sys.Env,std.sys.Clock,std.sys.FsSys} {
    defer State6.end()
    let data = read6(sid,false) ?? return false
    for i in 0..data.jobs.len() {
        let j = data.jobs[i].clone()
        if !job_owner7(j) || j.session!=sid || j.status!="running" || j.claim!=id { continue }
        if j.count>=1000000000 || j.intervalMs>31536000000 { return false }
        if !notice.is_empty() {
            if notice.len()>16384 || !safe_text(notice,true) { return false }
            if data.inbox.len()>=100 {
                let latest:Vec<Notice7> = []
                for pos in data.inbox.len()-99..data.inbox.len() { latest.push(data.inbox[pos].clone()) }
                data.inbox=latest
            }
            data.inbox.push(Notice7 {session:sid.clone(),kind:j.kind.clone(),id:id.clone(),atMs:now6(),
                label:j.content.clone(),text:notice.clone(),ok})
        }
        j.claim="${j.reminderId}:${j.count}"
        j.count += 1
        j.status = if ok {"fired"} else {"failed"}
        if ok && j.intervalMs>=1000 && (j.maxOccurrences==0 || j.count<j.maxOccurrences) {
            j.status = "pending"
            j.dueMs = now6()+j.intervalMs
            j.scheduleAt = date6(j.dueMs)
        }
        data.jobs[i] = j
        return save6(data,"scheduler")==1
    }
    false
}
