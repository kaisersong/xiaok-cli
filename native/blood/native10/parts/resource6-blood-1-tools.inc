namespace fastcli

extern service Resource6 {
    fn route(host: [u8]) -> i32 = "xk_resource_route"
    fn skill(op: i32, global: i32, approved: i32, name: [u8], kind: [u8], args: [u8], mut out: [u8]) -> i32 = "xk_resource_skill"
    fn http(op: i32, approved: i32, address: [u8], body: [u8], mut out: [u8]) -> i32 = "xk_resource_http"
    fn symbols(text: [u8], mut out: [u8]) -> i32 = "xk_resource_symbols"
}

priv fn res6_error(msg: str) -> ToolResult { ToolResult { text: msg.clone() } }
priv fn res6_ok(msg: str) -> ToolResult {
    if msg.len()>65536 || !safe_text(msg,true) { return res6_error("工具结果过长或包含控制字符。") }
    ToolResult { ok:true, text:msg.clone() }
}
priv fn res6_read(name: str) -> bool {
    name=="lsp" || name=="skill" || name=="skillFetchAssets" || name=="validate_skill" || name=="kim_model_status"
}
priv fn res6_nonempty(n: std.json.DocNode, k: str, max: u64) -> bool {
    let arg=field(n,k)
    !arg.trim().is_empty() && arg.len()<=max && safe_text(arg,false)
}
priv fn res6_simple(s: str) -> bool {
    if s.is_empty() || s.len()>96 || s.starts_with(".") || s.ends_with(".") { return false }
    for c in s.chars() {
        if !(c>=48 && c<=57 || c>=65 && c<=90 || c>=97 && c<=122 || c==95 || c==45 || c==46) { return false }
    }
    true
}
priv fn res6_array(n: std.json.DocNode, k: str, cap: u64) -> bool {
    let a=n.get(k) ?? return false
    a.is_array() && a.len()>0 && a.len()<=cap
}
priv fn resource6_valid(c: Call) -> bool {
    if c.id.trim().is_empty() || c.id.len()>256 || !safe_text(c.id,false) || c.arguments.len()>131072 { return false }
    let doc=strict(c.arguments) ?? return false
    let n=doc.root()
    if !n.is_object() { return false }
    let scope=tool_value(n,"scope","project")
    if scope!="global" && scope!="project" { return false }
    let max=tool_number(n,"max_chars",12000)
    if max==0 || max>65536 { return false }
    match c.name {
        "skill" => only(n,["name","names"]) && ((res6_simple(field(n,"name")) && n.len()==1) || (res6_array(n,"names",16) && n.len()==1)),
        "skillFetchAssets" => {
            let kind=field(n,"kind")
            only(n,["skillName","kind","paths"]) && res6_simple(field(n,"skillName")) &&
                (kind=="references" || kind=="scripts" || kind=="assets") && (n.get("paths").is_none() || res6_array(n,"paths",128))
        },
        "validate_skill" => only(n,["path"]) && res6_nonempty(n,"path",4095),
        "install_skill" => only(n,["source","scope"]) && res6_nonempty(n,"source",4095),
        "uninstall_skill" => only(n,["name","scope"]) && res6_simple(field(n,"name")),
        "lsp" => {
            let op=field(n,"operation")
            only(n,["operation","file_path","line","character"]) && res6_nonempty(n,"file_path",4095) &&
                (op=="documentSymbol" || op=="goToDefinition" || op=="findReferences" || op=="hover") &&
                tool_number(n,"line",1)>0 && tool_number(n,"character",1)>0
        },
        "render_ui" => only(n,["sections","data","title","output_path","task_id"]) && res6_array(n,"sections",30),
        "web_fetch" => only(n,["url","max_chars"]) && res6_nonempty(n,"url",8192) && field(n,"url").starts_with("https://"),
        "web_search" => only(n,["query","count","max_chars"]) && res6_nonempty(n,"query",2048) &&
            tool_number(n,"count",5)>0 && tool_number(n,"count",5)<=10,
        "kim_model_status" => n.len()==0,
        "kim_judge_messages" => only(n,["windows"]) && res6_array(n,"windows",8),
        _ => false,
    }
}

priv fn res6_transfer(op: i32, grant: i32, address: str, body: str) -> Option<str> needs { Resource6 } {
    let data=std.bytes.Bytes.zeroed(1048576)
    let dst=data.slice_mut(0,1048576)
    let count=Resource6.http(op,grant,address,body,mut dst)
    if count<=0 { return .None }
    data.truncate(count.to_u64())
    let raw=data.to_str() ?? return .None
    .Some(raw.replace("\r\n","\n").replace("\r","\n"))
}
priv fn res6_storage(op: i32, global: i32, grant: i32, name: str, kind: str, arg: str) -> Option<str> needs { Resource6 } {
    if !res6_simple(name) { return .None }
    if global==2 {
        if op==0 { return res6_builtin(name) }
        if op==1 { return res6_builtin_assets(name,kind,arg) }
        return .None
    }
    let data=std.bytes.Bytes.zeroed(65536)
    let dst=data.slice_mut(0,65536)
    let count=Resource6.skill(op,global,grant,name,kind,arg,mut dst)
    if count<0 { return .None }
    data.truncate(count.to_u64())
    let text=data.to_str() ?? return .None
    if !safe_text(text,true) { return .None }
    .Some(text.clone())
}

priv fn res6_lsp(n: std.json.DocNode) -> ToolResult needs { ProjectTools, Resource6 } {
    let file=tool_file(field(n,"file_path")) ?? return ToolResult {}
    if !file.exists { return res6_error("文件不存在。") }
    if field(n,"operation")!="documentSymbol" {
        return res6_error("没有可用的原生 LSP 服务器。仅 documentSymbol 支持语法降级。")
    }
    let data=std.bytes.Bytes.zeroed(65000)
    let dst=data.slice_mut(0,65000)
    let count=Resource6.symbols(file.text,mut dst)
    if count<0 { return res6_error("符号提取失败。") }
    data.truncate(count.to_u64())
    let text=data.to_str() ?? return ToolResult {}
    res6_ok("语法近似结果（未连接 LSP 服务器）\n$text")
}

priv struct Res6Doc {
    name: str = ""
    description: str = ""
    content: str = ""
}
priv fn res6_unquote(s: str) -> str {
    if s.len()>=2 && ((s.starts_with("\"") && s.ends_with("\"")) || (s.starts_with("'") && s.ends_with("'"))) {
        return s[1..s.len()-1].clone()
    }
    s.clone()
}
priv fn res6_doc(raw: str) -> Option<Res6Doc> {
    if raw.len()>65536 || !safe_text(raw,true) || !raw.starts_with("---\n") { return .None }
    let end=raw.find_from("\n---\n",4) ?? return .None
    if end>8192 { return .None }
    let metadata=raw[4..end].clone()
    let doc=Res6Doc { content:raw[end+5..raw.len()].trim().clone() }
    for line in metadata.lines() {
        if line.starts_with("name:") {
            if !doc.name.is_empty() { return .None }
            doc.name=res6_unquote(line[5..line.len()].trim())
        } else if line.starts_with("description:") {
            if !doc.description.is_empty() { return .None }
            doc.description=res6_unquote(line[12..line.len()].trim())
        }
    }
    if !res6_simple(doc.name) || doc.description.is_empty() || doc.description.len()>4096 || doc.content.is_empty() { return .None }
    .Some(doc)
}

priv fn res6_manifest(name: str, global: i32, kind: str) -> Option<str> needs { Resource6 } {
    let raw=res6_storage(1,global,0,name,kind,"") ?? return .None
    let entries: Vec<str>=[]
    for line in raw.lines() {
        if line.is_empty() { continue }
        let pos=line.find("\t") ?? return .None
        let size=std.num.parse_u64(line[0..pos]) ?? return .None
        let path=std.json.encode(line[pos+1..line.len()].clone())
        entries.push("{\"relativePath\":$path,\"size\":$size}")
    }
    entries.sort()
    .Some("[${std.text.join(entries,",")}]")
}

priv fn res6_loaded(name: str) -> Option<str> needs { Resource6 } {
    let scope: i32=0
    let raw=res6_storage(0,0,0,name,"","")
    if raw.is_none() { scope=1; raw=res6_storage(0,1,0,name,"","") }
    if raw.is_none() { scope=2; raw=res6_storage(0,2,0,name,"","") }
    let source=if scope==0 { "project" } else if scope==1 { "global" } else { "builtin" }
    let data=raw ?? return .None
    let skill=res6_doc(data) ?? return .None
    if skill.name!=name { return .None }
    let refs=res6_manifest(name,scope,"references") ?? return .None
    let assets=res6_manifest(name,scope,"assets") ?? return .None
    let scripts=res6_manifest(name,scope,"scripts") ?? return .None
    let desc=std.json.encode(skill.description)
    let text=std.json.encode(skill.content)
    .Some("{\"type\":\"skill\",\"name\":\"$name\",\"description\":$desc,\"source\":\"$source\",\"content\":$text,\"referencesManifest\":$refs,\"scriptsManifest\":$scripts,\"assetsManifest\":$assets}")
}

priv fn res6_assets(n: std.json.DocNode) -> ToolResult needs { Resource6 } {
    let name=field(n,"skillName")
    let kind=field(n,"kind")
    let global: i32=0
    if res6_storage(0,0,0,name,"","").is_none() { global=1 }
    if global==1 && res6_storage(0,1,0,name,"","").is_none() { global=2 }
    let data=res6_storage(0,global,0,name,"","") ?? return ToolResult {}
    let doc=res6_doc(data) ?? return ToolResult {}
    if doc.name!=name { return ToolResult {} }
    let list=res6_manifest(name,global,kind) ?? return ToolResult {}
    let .Some(paths)=n.get("paths") else {
        return res6_ok("{\"skillName\":\"$name\",\"kind\":\"$kind\",\"manifest\":$list}")
    }
    let manifest=strict(list) ?? return ToolResult {}
    let files: Vec<str>=[]
    let total: u64=0
    let iter=paths.elems()
    loop {
        let .Some(v)=iter.next(paths) else { break }
        let path=v.as_str() ?? return ToolResult {}
        if path.is_empty() || path.len()>4095 || !safe_text(path,false) { return ToolResult {} }
        let entries=manifest.root()
        let mi=entries.elems()
        let size: u64=1048577
        loop {
            let .Some(m)=mi.next(entries) else { break }
            if field(m,"relativePath")==path { size=tool_number(m,"size",1048577);break }
        }
        if size>1048576 { return ToolResult {} }
        let p=std.json.encode(path)
        let value="{\"relativePath\":$p,\"size\":$size,"
        if size+total>60000 {
            value.push("\"truncated\":true}")
        } else {
            let content=res6_storage(1,global,0,name,kind,path) ?? return ToolResult {}
            if content.len()!=size { return ToolResult {} }
            value.push("\"content\":${std.json.encode(content)}}")
        }
        total+=value.len()
        if total>65000 { return res6_error("资源清单过长，请减少请求路径。") }
        files.push(value)
    }
    let joined=std.text.join(files,",")
    res6_ok("{\"skillName\":\"$name\",\"kind\":\"$kind\",\"files\":[$joined]}")
}

priv fn res6_skill_report(doc: Res6Doc, raw: str, path: str) -> ToolResult needs { Resource6 } {
    let errors: Vec<str>=[]
    let warnings: Vec<str>=[]
    let end=raw.find_from("\n---\n",4) ?? return ToolResult {}
    let meta=raw[0..end].clone()
    let low=std.text.ascii_lower_str(doc.content)
    if doc.name.starts_with("-") || doc.name.ends_with("-") || doc.name.contains("--") ||
        doc.name.contains(".") || doc.name.contains("_") || std.text.ascii_lower_str(doc.name)!=doc.name {
        errors.push("invalid_name")
    }
    if res6_builtin(doc.name).is_some() || res6_storage(0,0,0,doc.name,"","").is_some() ||
        res6_storage(0,1,0,doc.name,"","").is_some() { errors.push("name_conflict") }
    if meta.contains("\nstrict: true") && !meta.contains("\nsuccess-checks:") { errors.push("strict_skill_missing_success_checks") }
    if !meta.contains("\nwhen-to-use:") { warnings.push("missing_when_to_use") }
    if !meta.contains("\ntask-goals:") { warnings.push("missing_task_goals") }
    if !meta.contains("\nexamples:") { warnings.push("missing_examples") }
    if !low.contains("# goal") && !low.contains("# 目标") { warnings.push("missing_goal_section") }
    if !low.contains("# success criteria") && !low.contains("# 成功标准") { warnings.push("missing_success_criteria") }
    if !low.contains("# non-goal") && !low.contains("# 非目标") && !low.contains("# 不做什么") { warnings.push("missing_non_goals") }
    if low.contains("scripts/") && !meta.contains("\nrequired-scripts:") { warnings.push("body_mentions_scripts_without_contract") }
    if low.contains("references/") && !meta.contains("\nrequired-references:") { warnings.push("body_mentions_references_without_contract") }
    let issues: Vec<str>=[]
    for code in errors { issues.push("{\"severity\":\"error\",\"code\":\"$code\"}") }
    for code in warnings { issues.push("{\"severity\":\"warning\",\"code\":\"$code\"}") }
    let body=std.text.join(issues,",")
    res6_ok("{\"valid\":${errors.is_empty()},\"skillName\":\"${doc.name}\",\"path\":${std.json.encode(path)},\"issues\":[$body],\"summary\":{\"errors\":${errors.len()},\"warnings\":${warnings.len()}}}")
}

priv fn res6_skills(c: Call, n: std.json.DocNode, auth: i32) -> ToolResult needs { Resource6, ProjectTools } {
    let name=field(n,"name")
    let global: i32=if field(n,"scope")=="global" { 1 } else { 0 }
    if c.name=="skillFetchAssets" { return res6_assets(n) }
    if c.name=="skill" {
        if n.get("names") is .Some(names) {
            let items: Vec<str>=[]
            let it=names.elems()
            let total: u64=0
            loop {
                let .Some(v)=it.next(names) else { break }
                let s=v.as_str() ?? return ToolResult {}
                let loaded=res6_loaded(s) ?? return res6_error("未找到可读取的技能。")
                total+=loaded.len()
                if total>65000 { return res6_error("技能正文过长，请分批加载。") }
                items.push(loaded)
            }
            let joined=std.text.join(items,",")
            return res6_ok("[$joined]")
        }
        let loaded=res6_loaded(name) ?? return res6_error("未找到可读取的技能。")
        return res6_ok(loaded)
    }
    if c.name=="uninstall_skill" {
        if res6_storage(3,global,auth,name,"","").is_none() {
            return res6_error("不能移除该项。仅本入口安装的技能可移至备份目录。")
        }
        return res6_ok("已卸载 $name，原文件保留在 blood-skill-backups。")
    }
    let validate=c.name=="validate_skill"
    let path=field(n,if validate { "path" } else { "source" })
    let raw=""
    if !validate && path.starts_with("https://") {
        raw=res6_transfer(2,auth,path,"") ?? return res6_error("远程技能下载失败。")
    } else {
        if path.starts_with("./") { path=path[2..path.len()].clone() }
        if !path.ends_with(".md") { return res6_error("请选择项目内的单个 Markdown 文件。") }
        let file=tool_file(path) ?? return ToolResult {}
        if !file.exists { return ToolResult {} }
        raw=file.text.clone()
    }
    let parsed=res6_doc(raw)
    if validate {
        let .Some(doc)=parsed else {
            return res6_ok("{\"valid\":false,\"issues\":[\"缺少有效的 name、description、正文或不支持的格式\"]}")
        }
        return res6_skill_report(doc,raw,path)
    }
    let doc=parsed ?? return res6_error("技能名、描述或正文无效。")
    if res6_storage(2,global,auth,doc.name,"",raw).is_none() {
        return res6_error("技能未安装，请核对目录权限、范围和同名项。")
    }
    res6_ok("已安装 ${doc.name}。未执行技能脚本。")
}


priv fn resource6_run(c: Call, mut grant: ToolGrant) -> ToolResult
    needs { Resource6, ProjectTools, HostIO, std.sys.Env, std.sys.Clock, std.sys.Random } {
    let approved=grant.approved.clone()
    grant.approved=.None
    let .Some(allowed)=approved else { return ToolResult {} }
    if grant.requestSource!="agent" || c.id!=allowed.id || c.name!=allowed.name ||
        c.arguments!=allowed.arguments || !resource6_valid(c) { return ToolResult {} }
    let auth: i32=if grant.manual && grant.interactive && !grant.auto { 1 } else { 0 }
    if !res6_read(c.name) && auth==0 { return ToolResult {} }
    let doc=strict(c.arguments) ?? return ToolResult {}
    let n=doc.root()
    match c.name {
        "lsp" => res6_lsp(n),
        "skill" | "skillFetchAssets" | "install_skill" | "uninstall_skill" | "validate_skill" => res6_skills(c,n,auth),
        "render_ui" => res6_render(n,auth),
        "web_fetch" | "web_search" => res6_web(c,n,auth),
        "kim_model_status" | "kim_judge_messages" => res6_kim(c,n,auth),
        _ => ToolResult {},
    }
}
