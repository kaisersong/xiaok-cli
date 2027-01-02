
priv struct Hits {
    out: str = ""
    count: u64 = 0
    skip: u64
    limit: u64
    cap: u64
    bytes: u64 = 0
    lines: u64 = 0
}

priv fn page_full(h: Hits) -> bool {
    h.count >= h.skip + h.limit || h.out.len() >= h.cap*4 || h.out.len() >= 65536
}

priv fn emit_hit(mut h: Hits, s: str) {
    if page_full(h) { return }
    h.count += 1
    if h.count <= h.skip { return }
    if !h.out.is_empty() { h.out.push("\n") }
    h.out.push(s)
}

// Expand a single literal choice once, after authorization. Feed exactly
// the same checked alternatives to candidate selection and line matching.
priv fn expand_choices9(raw: str) -> Option<str> needs { ProjectTools } {
    if raw.len()>128 { return .None }
    let open = raw.find("(") ?? return .None
    let close = raw.find(")") ?? return .None
    if open>=close { return .None }
    let left:u64=0
    let bars:u64=0
    for i in 0..raw.len() {
        let c=raw.byte(i)
        // Do not reinterpret escapes, wildcards, extra groups or inner anchors.
        if c<32 || c==127 || c==92 || c==46 { return .None }
        if (c==40 && i!=open) || (c==41 && i!=close) { return .None }
        if open<i && i<close && (c==94 || c==36) { return .None }
        if c==124 {
            bars+=1
            if bars>=8 { return .None }
            if i<open { left=i+1 }
        }
    }
    let right=std.bytes.find_byte(raw,close+1,raw.len(),124)
    let out=raw[0..left].clone()
    let start=open+1
    while true {
        let end=std.bytes.find_byte(raw,start,close,124)
        if end-start<2 || (start==open+1 && end==close) { return .None }
        if start!=open+1 { out.push("|") }
        out.push(raw[left..open])
        out.push(raw[start..end])
        out.push(raw[close+1..right])
        if out.len()>128 { return .None }
        if end==close { break }
        start=end+1
    }
    out.push(raw[right..raw.len()])
    if out.len()>128 || ProjectTools.matches(0,out,"")<0 { return .None }
    .Some(out)
}

priv fn grep_file(path: str, direct: bool, n: std.json.DocNode, pattern: str, mut h: Hits) -> bool needs { ProjectTools } {
    let .Some(file) = tool_file(path,true) else { return !direct }
    if !file.exists { return !direct }
    h.bytes += file.text.len()
    if h.bytes > 134_217_728 { return false }
    if direct {
        let mask=field(n,"glob")
        let kind=field(n,"type")
        if !mask.is_empty() && ProjectTools.matches(2,mask,path)!=1 { return true }
        if !kind.is_empty() && !path.ends_with(".$kind") { return true }
    }
    let mode = tool_value(n, "output_mode", "lines")
    let context = tool_number(n, "context", 0)
    let count: u64 = 0
    let next: u64 = 0
    // Enforce line bounds before allocating a vector of per-line strings.
    let pos: u64 = 0
    let start8=h.lines
    while pos < file.text.len() {
        h.lines += 1
        let end = std.bytes.find_byte(file.text, pos, file.text.len(), 10)
        if h.lines-start8 > 16384 || h.lines>3_000_000 || end - pos > 8192 { return false }
        pos = end+1
    }
    let lines = file.text.lines()
    for i in 0..lines.len() {
        let hit = ProjectTools.matches(0, pattern, lines[i])
        if hit < 0 { return false }
        if hit == 0 { continue }
        count += 1
        if mode == "files" { emit_hit(mut h, path); break }
        if mode == "count" { continue }
        let start = if i > context { i-context } else { 0 }
        if start < next { start = next }
        let end = i + context + 1
        if end > lines.len() { end = lines.len() }
        for j in start..end {
            emit_hit(mut h, "$path:${j+1}:${lines[j]}")
            if page_full(h) { return true }
        }
        next = end
    }
    if mode == "count" && count > 0 { emit_hit(mut h, "$path:$count") }
    true
}

priv fn search_project(name: str, n: std.json.DocNode, cap: u64) -> ToolResult needs { ProjectTools } {
    let path = tool_value(n, "path", ".")
    let pattern = field(n, "pattern")
    let listing = name == "ls"
    let grep = name == "grep"
    let mask = if grep { field(n, "glob") } else { pattern.clone() }
    let kind = if grep { field(n, "type") } else { tool_value(n, "type", "file") }
    if grep && ProjectTools.matches(0, pattern, "") < 0 {
        let .Some(expanded)=expand_choices9(pattern) else {
            return ToolResult {text:"不支持的搜索表达式。可用简化正则、开头的 (?i) 或最多 8 个用 | 分隔的分支。每支至少 2 字节字面量，可标行首行尾、转义标点，词间最多两处 .*。一组字面选择如 (read|write) 每项至少 2 字节，不能混用转义或通配。展开后最多 8 支、128 字节。"}
        }
        pattern=expanded
    }
    if !mask.is_empty() && ProjectTools.matches(1, mask, "") < 0 { return ToolResult {} }
    let h = Hits {
        skip: tool_number(n,"offset",0),
        limit: if listing { 4096 } else { tool_number(n,"head_limit",50) },
        cap: cap
    }
    let size:u64=if listing { 262144 } else { 2097152 }
    let data=std.bytes.Bytes.zeroed(size)
    let dst=data.slice_mut(0,size)
    let len=if grep { ProjectTools.candidates(path,pattern,mask,kind,mut dst) }
        else { ProjectTools.walk(path,if listing { 0 } else { 1 },mut dst) }
    if len<=-3 {
        let reason=match len {
            -4 => "预筛超过 10 秒", -5 => "内容超过 128 MiB", -6 => "操作已取消",
            -7 => "单文件超过 16384 行", -8 => "正则候选行超过 8192 字节",
            _ => "项目条目、目录深度或路径列表超过限制，或目录不可访问"
        }
        return ToolResult { text:"搜索中止（$reason），请缩小目录、文件或匹配范围。" }
    }
    if len < 0 {
        if !grep || !grep_file(path, true, n, pattern, mut h) { return ToolResult {} }
        return tool_output(h.out, cap)
    }
    data.truncate(len.to_u64())
    let text = data.to_str() ?? return ToolResult {}
    if !safe_text(text, true) { return ToolResult {} }
    let paths = text.lines()
    paths.sort()
    // Show source before compiled files in a repository-wide content search.
    // Keep the stable order of each group and paginate after this partition.
    let order:Vec<u64>=[]
    let generated:Vec<u64>=[]
    let prefer_source=grep && path=="." && mask.is_empty()
    for i in 0..paths.len() {
        if prefer_source && paths[i].starts_with("dist/") { generated.push(i) }
        else { order.push(i) }
    }
    for i in generated { order.push(i) }
    let files: u64 = 0
    for i in order {
        let entry=paths[i]
        let dir = entry.ends_with("/")
        if !listing && ((dir && (grep || kind == "file")) || (!dir && !grep && kind == "directory")) { continue }
        let target = if dir { entry[0..entry.len()-1].clone() } else { entry.clone() }
        if !mask.is_empty() && ProjectTools.matches(if grep { 2 } else { 1 }, mask, target) != 1 { continue }
        if grep && !kind.is_empty() && !entry.ends_with(".$kind") { continue }
        let full = if path == "." || listing { entry.clone() } else { std.path.join(path, entry) }
        if grep {
            files += 1
            if files > 32768 || !grep_file(full, false, n, pattern, mut h) {
                return ToolResult { text: "搜索超过限制，请缩小目录、文件或匹配范围。" }
            }
        } else {
            emit_hit(mut h, full)
        }
        if page_full(h) { break }
    }
    tool_output(h.out, cap)
}

priv fn tool_bash(n: std.json.DocNode, cap: u64, auth: i32) -> ToolResult needs { ProjectTools } {
    let data = std.bytes.Bytes.zeroed(65536)
    let child = std.bytes.Bytes.zeroed(16)
    let dst = data.slice_mut(0, 65536)
    let pid = child.slice_mut(0, 16)
    let cmd = tool_command(field(n, "command")) ?? return ToolResult {}
    let workdir = tool_value(n, "workdir", ".")
    let version = ""
    if cmd.file {
        let file = tool_file(std.path.join(workdir, cmd.arg)) ?? return ToolResult {}
        if !file.exists { return ToolResult {} }
        version = file.revision
    }
    let size = ProjectTools.bash(workdir, cmd.verb, cmd.arg, version,
        tool_number(n,"timeout_ms",5000), auth, mut dst, mut pid)
    let child_id = std.num.parse_u64(terminated(child)) ?? 0
    let id = child_id.to_i32()
    if size == -2 { return ToolResult { text: "命令执行超时，子进程已回收。", child: id } }
    if size < 0 { return ToolResult { child: id } }
    data.truncate(size.to_u64())
    let text = data.to_str() ?? return ToolResult { child: id }
    let result = tool_output(text, cap)
    result.child = id
    result
}

// Consume before any validation, including failures. Neither the model's JSON
// nor the request's name may grant privileges. The broker owns ToolGrant.
priv fn tool_run(c: Call, mut grant: ToolGrant) -> ToolResult needs { ProjectTools } {
    let exact = grant.approved.clone()
    grant.approved = .None
    let .Some(allowed) = exact else { return ToolResult {} }
    if grant.requestSource != "agent" || c.id != allowed.id || c.name != allowed.name ||
        c.arguments != allowed.arguments || !tool_valid(c) { return ToolResult {} }
    let doc = strict(c.arguments) ?? return ToolResult {}
    let n = doc.root()
    let cap = tool_number(n,"max_chars",12000)
    let authorized = grant.manual && grant.interactive && !grant.auto
    match c.name {
        "read" => tool_read(n, cap),
        "ls" | "glob" | "grep" => search_project(c.name, n, cap),
        "write" | "edit" => if authorized { tool_commit(c, n, grant.revision, 1, grant.receiptRoot) } else { ToolResult {} },
        "bash" => if authorized { tool_bash(n, cap, 1) } else { ToolResult {} },
        _ => ToolResult {},
    }
}
