namespace fastcli

extern service ProjectTools {
    fn read(path: [u8], mut data: [u8], mut version: [u8]) -> i32 = "xk_tool_read"
    fn candidates(path:[u8], pattern:[u8], glob:[u8], kind:[u8], mut data:[u8]) -> i32 = "xk_candidates8"
    fn walk(path: [u8], recursive: i32, mut data: [u8]) -> i32 = "xk_tool_walk"
    fn matches(glob: i32, pattern: [u8], text: [u8]) -> i32 = "xk_tool_match"
    fn commit(path: [u8], version: [u8], old: [u8], content: [u8], grant: i32) -> i32 = "xk_tool_commit"
    fn bash(path: [u8], cmd: [u8], arg: [u8], version: [u8], ms: u64, grant: i32, mut data: [u8], mut child: [u8]) -> i32 = "xk_tool_bash"
}

priv struct ToolGrant {
    requestSource: str = ""
    approved: Option<Call> = .None
    manual: bool = false
    interactive: bool = false
    auto: bool = false
    revision: str = ""
    receiptRoot: str = ""
}

priv struct ToolResult {
    ok: bool = false
    uncertain: bool = false
    text: str = "工具请求被拒绝，未获得本轮授权或参数、目标不符合项目限制。"
    child: i32 = 0
}

priv fn tool_spec(name: str, description: str, props: str, required: Vec<str>) -> str {
    let desc = std.json.encode(description)
    let keys = std.json.encode(required)
    "{\"type\":\"function\",\"function\":{\"name\":\"$name\",\"description\":$desc,\"parameters\":{\"type\":\"object\",\"additionalProperties\":false,\"properties\":{$props},\"required\":$keys}}}"
}

priv fn tool_schema(write: bool, bash: bool) -> str {
    let scope = "只能访问当前项目中本人拥有的普通目录和 UTF-8 文本（最多 1 MiB），严禁越界、链接、隐藏或敏感路径。"
    let string = "{\"type\":\"string\"}"
    let count = "{\"type\":\"integer\",\"minimum\":1}"
    let index = "{\"type\":\"integer\",\"minimum\":0}"
    let cap = "\"max_chars\":{\"type\":\"integer\",\"minimum\":1,\"maximum\":65536}"
    let file = "\"file_path\":$string"
    let path = "\"path\":$string"
    let search = "\"pattern\":$string,$path,\"offset\":$index,\"head_limit\":$count,$cap"
    let specs: Vec<str> = [
        tool_spec("read", "按行号读取文本，offset 从 1 开始。$scope",
            "$file,\"offset\":$count,\"limit\":$count,$cap", ["file_path"]),
        tool_spec("ls", "列出指定目录的直接子项，默认当前目录。$scope", path, []),
        tool_spec("glob", "按目录相对路径匹配至多两个 *、? 和开头的 **/，offset 从 0 开始。$scope",
            "$search,\"type\":{\"enum\":[\"file\",\"directory\",\"all\"],\"type\":\"string\"}", ["pattern"]),
        tool_spec("grep", "在文件或目录搜索简化正则，最多 128 字节，分支支持行首、行尾、转义标点和词间的 .*，可单独用一组字面选择，展开后最多 8 支、128 字节。type 为扩展名，context 最多 32 行。$scope",
            "$search,\"glob\":$string,\"context\":$index,\"type\":$string,\"output_mode\":{\"enum\":[\"lines\",\"content\",\"files\",\"count\"],\"type\":\"string\"}", ["pattern"])
    ]
    if write {
        specs.push(tool_spec("write", "经本次交互授权，在已有目录创建或覆盖文本文件。$scope",
            "$file,\"content\":$string", ["file_path", "content"]))
        specs.push(tool_spec("edit", "经本次交互授权，替换唯一非空匹配的原文。$scope",
            "$file,\"old_string\":$string,\"new_string\":$string", ["file_path","old_string","new_string"]))
    }
    if bash {
        specs.push(tool_spec("bash", "每次需交互批准。只能使用 pwd、echo 文本、printf 文本、cat/head/tail 文件、wc [-l 或 -c] 文件、sleep 0 至 5 整秒。文件相对 workdir，严禁管道、重定向、命令替换或脚本。$scope",
            "\"command\":$string,\"workdir\":$string,\"timeout_ms\":{\"type\":\"integer\",\"minimum\":10,\"maximum\":10000},$cap", ["command"]))
    }
    let joined = std.text.join(specs, ",")
    "[$joined]"
}

priv fn tool_number(n: std.json.DocNode, name: str, fallback: u64) -> u64 {
    let value = n.get(name) ?? return fallback
    value.as_u64() ?? 0
}

priv fn tool_value(n: std.json.DocNode, name: str, fallback: str) -> str {
    let value = n.get(name) ?? return fallback.clone()
    value.as_str() ?? ""
}

priv struct ToolCommand {
    verb: str
    arg: str = ""
    file: bool = false
}

priv fn tool_command(command: str) -> Option<ToolCommand> {
    for mark in ["\n","\r","\t","&","|",";","$$","<",">","\\","(",")","{","}","[","]","*","?","~","!","%","\x60"] {
        if command.contains(mark) { return .None }
    }
    if command == "pwd" { return .Some(ToolCommand { verb: "pwd" }) }
    let space = command.find(" ") ?? return .None
    let verb = command[0..space].clone()
    let arg = command[space+1..command.len()].clone()
    if verb == "wc" && (arg.starts_with("-l ") || arg.starts_with("-c ")) {
        verb = if arg.starts_with("-l ") { "wc -l" } else { "wc -c" }
        arg = arg[3..arg.len()].clone()
    }
    if arg.len() >= 2 && (arg.byte(0) == 34 || arg.byte(0) == 39) && arg.byte(0) == arg.byte(arg.len()-1) {
        arg = arg[1..arg.len()-1].clone()
    }
    if arg.contains("\"") || arg.contains("'") { return .None }
    let file = match verb {
        "printf" | "echo" => false,
        "sleep" => {
            if arg.len() != 1 || arg.byte(0) < 48 || arg.byte(0) > 53 { return .None }
            false
        },
        "cat" | "head" | "tail" | "wc" | "wc -l" | "wc -c" => {
            if arg.is_empty() || arg.starts_with("-") || arg.starts_with("/") || arg.starts_with(" ") { return .None }
            for part in arg.split("/") {
                if part.starts_with(".") || part.is_empty() { return .None }
            }
            true
        },
        _ => return .None,
    }
    .Some(ToolCommand { verb, arg, file })
}

priv fn tool_arguments(name: str, n: std.json.DocNode) -> bool {
    let keys: Vec<str> = match name {
        "read" => ["file_path","offset","limit","max_chars"],
        "ls" => ["path"],
        "glob" => ["pattern","path","type","offset","head_limit","max_chars"],
        "grep" => ["pattern","path","glob","type","context","offset","head_limit","output_mode","max_chars"],
        "write" => ["file_path","content"],
        "edit" => ["file_path","old_string","new_string"],
        "bash" => ["command","workdir","timeout_ms","max_chars"],
        _ => return false,
    }
    if !only(n, keys) { return false }
    for key in keys {
        let .Some(v) = n.get(key) else { continue }
        match key {
            "offset" | "limit" | "head_limit" | "max_chars" | "timeout_ms" | "context" => {
                let num = v.as_u64() ?? return false
                if num == 0 && key != "context" && !(key == "offset" && name != "read") { return false }
                if num > 1_048_576 || (key == "max_chars" && num > 65536) ||
                    (key == "head_limit" && num > 512) || (key == "context" && num > 32) ||
                    (key == "timeout_ms" && (num < 10 || num > 10_000)) { return false }
            },
            _ => {
                let s = v.as_str() ?? return false
                let long = key == "content" || key == "old_string" || key == "new_string"
                if !safe_text(s, long) || (!long && (s.trim().is_empty() || s.len() > 1024)) ||
                    ((key == "pattern" || key == "glob") && s.len() > 128) { return false }
            },
        }
    }
    let kinds: Vec<str> = ["file","directory","all"]
    let modes: Vec<str> = ["lines","content","files","count"]
    match name {
        "read" => !field(n, "file_path").is_empty(),
        "write" => !field(n, "file_path").is_empty() && n.get("content") is .Some(_),
        "edit" => !field(n, "file_path").is_empty() && !field(n, "old_string").is_empty() && n.get("new_string") is .Some(_),
        "glob" => !field(n,"pattern").is_empty() && kinds.contains(tool_value(n,"type","file")),
        "grep" => !field(n,"pattern").is_empty() && modes.contains(tool_value(n,"output_mode","lines")),
        "bash" => tool_command(field(n, "command")).is_some(),
        "ls" => true,
        _ => false,
    }
}

priv fn tool_valid(c: Call) -> bool {
    if c.id.trim().is_empty() || c.id.len() > 256 || !safe_text(c.id, false) ||
        c.arguments.len() > 1_048_576 { return false }
    let doc = strict(c.arguments) ?? return false
    tool_arguments(c.name, doc.root())
}

priv fn clipped(text: str, cap: u64) -> str {
    if text.len() <= cap { return text.clone() }
    let end: u64 = 0
    let chars: u64 = 0
    while end < text.len() && chars < cap {
        end += 1
        while !text.is_char_boundary(end) { end += 1 }
        chars += 1
    }
    if end > 65536 { end = text.floor_char_boundary(65536) }
    text[0..end].clone()
}

priv fn tool_output(text: str, cap: u64) -> ToolResult {
    if !safe_text(text, true) { return ToolResult {} }
    ToolResult { ok: true, text: clipped(text, cap) }
}

priv struct ToolFile {
    text: str
    revision: str
    exists: bool
    crlf: bool = false
    mixed: bool = false
}

priv fn terminated(b: std.bytes.Bytes) -> str {
    let n = std.bytes.find_byte(b, 0, b.len(), 0)
    let s = b.to_str() ?? return ""
    s[0..n].clone()
}

priv fn tool_file(path: str, source8:bool=false) -> Option<ToolFile> needs { ProjectTools } {
    let data = std.bytes.Bytes.zeroed(1_048_576)
    let version = std.bytes.Bytes.zeroed(192)
    let dst = data.slice_mut(0, 1_048_576)
    let rev = version.slice_mut(0, 192)
    let n = ProjectTools.read(path, mut dst, mut rev)
    if n < 0 && n != -2 { return .None }
    data.truncate(if n < 0 { 0 } else { n.to_u64() })
    let text = data.to_str() ?? return .None
    let crlf=source8 && text.contains("\r\n")
    let mixed=false
    if crlf {
        mixed=text.replace("\r\n","").contains("\n")
        text=text.replace("\r\n","\n")
    }
    if !safe_text(text, true) { return .None }
    .Some(ToolFile { text, revision: terminated(version), exists: n >= 0, crlf, mixed })
}

priv fn tool_revision(c: Call) -> str needs { ProjectTools } {
    if (c.name != "write" && c.name != "edit") || !tool_valid(c) { return "" }
    let doc = strict(c.arguments) ?? return ""
    let file = tool_file(field(doc.root(), "file_path"),true) ?? return ""
    if file.mixed || (!file.exists && c.name == "edit") { return "" }
    file.revision
}

priv fn tool_commit(c: Call, n: std.json.DocNode, version: str, auth: i32, root:str) -> ToolResult needs { ProjectTools } {
    if version.is_empty() { return ToolResult {} }
    let path = field(n, "file_path")
    let file = tool_file(path,true) ?? return ToolResult {}
    if file.mixed || version != file.revision { return ToolResult { text: "目标自审批后已发生变化，拒绝写入。" } }
    let text = field(n, "content")
    if c.name == "edit" {
        let old = field(n, "old_string")
        let at = file.text.find(old) ?? return ToolResult { text: "找不到指定的原文。" }
        let pos = at + 1
        while !file.text.is_char_boundary(pos) { pos += 1 }
        let next = file.text.find_from(old, pos) ?? file.text.len()
        if next < file.text.len() { return ToolResult { text: "原文出现多次，请指定唯一原文。" } }
        text = file.text.replace(old, field(n, "new_string"))
    }
    if text.len() > 1_048_576 { return ToolResult {} }
    let status=if file.crlf {
        let original=file.text.replace("\n","\r\n")
        let changed=text.replace("\n","\r\n")
        if changed.len()>1_048_576 { return ToolResult {} }
        ProjectTools.commit(path,version,original,changed,auth)
    } else { ProjectTools.commit(path,version,file.text,text,auth) }
    if status != 1 { return ToolResult { uncertain: status < 0 } }
    if !root.is_empty() {
        let summary = file_receipt7(root,path,c,file.text,text)
        return ToolResult {ok:true,text:summary}
    }
    ToolResult { ok: true, text: "已写入 $path（${text.len()} 字节）。" }
}

priv fn tool_read(n: std.json.DocNode, cap: u64) -> ToolResult needs { ProjectTools } {
    let file = tool_file(field(n, "file_path"),true) ?? return ToolResult {}
    if !file.exists { return ToolResult { text: "文件不存在。" } }
    let start = tool_number(n,"offset",1)
    let count = tool_number(n,"limit",1_048_576)
    let result = ""
    let number: u64 = 0
    let pos: u64 = 0
    while pos <= file.text.len() {
        number += 1
        if number >= start + count || result.len() >= cap*4 || result.len() >= 65536 { break }
        let end = std.bytes.find_byte(file.text, pos, file.text.len(), 10)
        if number >= start {
            if !result.is_empty() { result.push("\n") }
            result.push("$number\t")
            result.push(file.text[pos..end])
        }
        pos = end+1
    }
    tool_output(result, cap)
}
