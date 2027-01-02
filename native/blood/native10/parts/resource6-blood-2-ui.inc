
priv fn res6_strings(values: std.json.DocNode, count: u64, size: u64, scalar: bool) -> bool {
    if !values.is_array() || values.len()>count { return false }
    let it=values.elems()
    loop {
        let .Some(v)=it.next(values) else { break }
        if scalar && (v.is_bool() || v.is_null() || v.is_number()) { continue }
        let s=v.as_str() ?? return false
        if s.len()>size || !safe_text(s,true) { return false }
    }
    true
}

priv struct Res6UI {
    components: Vec<str> = []
    children: Vec<str> = []
    metrics: Vec<str> = []
    tables: Vec<str> = []
}
priv fn res6_section(s: std.json.DocNode, mut ui: Res6UI) -> bool {
    let kind=tool_value(s,"kind",field(s,"type"))
    if kind.is_empty() || tool_value(s,"type",kind)!=kind { return false }
    let id="c${ui.children.len()+1}"
    let body="{\"id\":\"$id\",\"component\":"
    match kind {
        "heading" | "text" => {
            if kind=="heading" && !only(s,["kind","type","text","level"]) { return false }
            if kind=="text" && !only(s,["kind","type","content","text"]) { return false }
            let key=if s.get("content").is_some() { "content" } else { "text" }
            let item=s.get(key) ?? return false
            let text=item.as_str() ?? return false
            let lvl=tool_number(s,"level",2)
            if !safe_text(text,true) || text.len()>10000 || lvl==0 || lvl>3 { return false }
            let variant=if kind=="heading" { "h$lvl" } else { "body" }
            body.push("\"Text\",\"text\":${item.encode()},\"variant\":\"$variant\"")
        },
        "metric" => {
            let value=s.get("value") ?? return false
            if !only(s,["kind","type","label","value","change"]) || !res6_nonempty(s,"label",10000) ||
                (!value.is_number() && !res6_nonempty(s,"value",50)) ||
                (s.get("change").is_some() && !res6_nonempty(s,"change",50)) { return false }
            ui.metrics.push("\"$id\":{\"value\":${value.encode()}}")
            let label=std.json.encode(field(s,"label"))
            body.push("\"MetricCard\",\"label\":$label,\"value\":{\"@path\":\"/metrics/$id/value\"}")
            if s.get("change") is .Some(change) { body.push(",\"change\":${change.encode()}") }
        },
        "table" => {
            let cols=s.get("columns") ?? return false
            let rows=s.get("rows") ?? return false
            if !only(s,["kind","type","columns","rows"]) || !res6_strings(cols,10,1000,false) ||
                !rows.is_array() || rows.len()>200 { return false }
            let iter=rows.elems()
            loop {
                let .Some(row)=iter.next(rows) else { break }
                if !res6_strings(row,10,1000,true) { return false }
            }
            ui.tables.push("\"$id\":{\"rows\":${rows.encode()}}")
            body.push("\"Table\",\"columns\":${cols.encode()},\"rows\":{\"@path\":\"/tables/$id/rows\"}")
        },
        "list" => {
            let items=s.get("items") ?? return false
            if !only(s,["kind","type","items"]) || !res6_strings(items,200,10000,false) { return false }
            body.push("\"List\",\"items\":${items.encode()}")
        },
        "chart" => {
            let points=s.get("points") ?? return false
            let chart=field(s,"chartType")
            if !only(s,["kind","type","title","chartType","points"]) || (chart!="bar" && chart!="line") ||
                !res6_nonempty(s,"title",1000) || !res6_array(s,"points",100) { return false }
            let it=points.elems()
            loop {
                let .Some(p)=it.next(points) else { break }
                let value=p.get("value") ?? return false
                let x=value.as_f64() ?? return false
                if !only(p,["label","value"]) || !res6_nonempty(p,"label",200) ||
                    x < -1000000000000000.0 || x>1000000000000000.0 { return false }
            }
            let title=std.json.encode(field(s,"title"))
            body.push("\"Chart\",\"title\":$title,\"chartType\":\"$chart\",\"points\":${points.encode()}")
        },
        "divider" => {
            if !only(s,["kind","type"]) { return false }
            body.push("\"Divider\"")
        },
        _ => return false,
    }
    body.push("}")
    if body.len()>100000 { return false }
    ui.components.push(body)
    ui.children.push(id)
    true
}
priv fn res6_render(n: std.json.DocNode, auth: i32) -> ToolResult needs { ProjectTools, std.sys.Random } {
    if !res6_nonempty(n,"title",10000) || auth!=1 { return ToolResult {} }
    if n.get("data") is .Some(data) {
        if !data.is_object() { return ToolResult {} }
    }
    let sections=n.get("sections") ?? return ToolResult {}
    let iter=sections.elems()
    let ui=Res6UI {}
    loop {
        let .Some(s)=iter.next(sections) else { break }
        if !res6_section(s,mut ui) { return res6_error("A2UI 组件字段无效或超限。") }
    }
    let uuid=std.Uuid.v4() ?? return ToolResult {}
    let task=tool_value(n,"task_id","local")
    if task.len()>200 { return ToolResult {} }
    let part=if res6_simple(task) { task.clone() } else { "local" }
    let surface="a2ui-$part-${uuid.text()}"
    let path=tool_value(n,"output_path","$surface.a2ui.json")
    if !path.ends_with(".a2ui.json") || !safe_text(path,false) { return ToolResult {} }
    if ui.children.len()>20 {
        let groups: Vec<str>=[]
        let chunk: Vec<str>=[]
        for i in 0..ui.children.len() {
            chunk.push(ui.children[i].clone())
            if chunk.len()==20 || i+1==ui.children.len() {
                let id="c${ui.components.len()+1}"
                ui.components.push("{\"id\":\"$id\",\"component\":\"Column\",\"children\":${std.json.encode(chunk)}}")
                groups.push(id)
                chunk.clear()
            }
        }
        ui.children=groups.clone()
    }
    let root="{\"component\":\"Column\",\"id\":\"root\",\"children\":${std.json.encode(ui.children)}}"
    let payload="[{\"version\":\"1.0\",\"createSurface\":{\"surfaceId\":\"$surface\",\"catalogId\":\"xiaok-safe/1.0\"}},"
    let content=std.text.join(ui.components,",")
    payload.push("{\"version\":\"1.0\",\"updateComponents\":{\"surfaceId\":\"$surface\",\"components\":[$root,$content]}},")
    let model: Vec<str>=[]
    if !ui.tables.is_empty() { model.push("\"tables\":{${std.text.join(ui.tables,",")}}") }
    if !ui.metrics.is_empty() { model.push("\"metrics\":{${std.text.join(ui.metrics,",")}}") }
    let values=std.text.join(model,",")
    payload.push("{\"version\":\"1.0\",\"updateDataModel\":{\"surfaceId\":\"$surface\",\"path\":\"/\",\"value\":{$values}}}]")
    if strict(payload).is_none() { return ToolResult {} }
    let file=tool_file(path) ?? return ToolResult {}
    if file.exists { return res6_error("输出路径已存在，请选择新文件。") }
    let status=ProjectTools.commit(path,file.revision,"",payload,auth)
    if status!=1 { return ToolResult { uncertain:status<0 } }
    let title=std.json.encode(field(n,"title"))
    let filename=std.json.encode(std.path.file_name(path) ?? "artifact.a2ui.json")
    let p=std.json.encode(path)
    let mime="application/vnd.xiaok.a2ui+json"
    let ack="{\"ok\":true,\"surfaceId\":\"$surface\",\"title\":$title,\"artifactId\":\"artifact_$surface\",\"artifactPath\":$p,\"output_path\":$p,\"mimeType\":\"$mime\",\"componentCount\":${ui.components.len()+1},\"payloadSize\":\"${payload.len()} B\","
    ack.push("\"artifacts\":[{\"artifactId\":\"artifact_$surface\",\"type\":\"artifact\",\"title\":$title,\"key\":$p,\"filename\":$filename,\"mime_type\":\"$mime\",\"size\":${payload.len()},\"display\":\"inline\"}]}")
    res6_ok(ack)
}


priv fn res6_unescape(s: str) -> str {
    s.replace("&amp;","&").replace("&lt;","<").replace("&gt;",">").replace("&quot;","\"")
        .replace("&apos;","'").replace("&#39;","'").replace("&nbsp;"," ")
}
priv fn res6_plain(s: str) -> str {
    let out=""
    let low=std.text.ascii_lower_str(s)
    let pos: u64=0
    while pos<s.len() {
        let start=s.find_from("<",pos) ?? s.len()
        if start>pos {
            out.push(s[pos..start].clone())
            if out.len()>65536 { break }
        }
        if start==s.len() { break }
        let close=s.find_from(">",start+1) ?? return out
        pos=close+1
        let tag=low[start+1..close].trim()
        for skip in ["script","style"] {
            if tag==skip || tag.starts_with("$skip ") || tag.starts_with("$skip\n") {
                let end=low.find_from("</$skip>",pos) ?? return out
                pos=end+skip.len()+3
            }
        }
        if !out.is_empty() && !out.ends_with(" ") { out.push(" ") }
    }
    res6_unescape(out.trim())
}
priv fn res6_tag(s: str, tag: str) -> str {
    let from=s.find("<$tag>") ?? return ""
    let start=from+tag.len()+2
    let end=s.find_from("</$tag>",start) ?? return ""
    let text=s[start..end].trim()
    if text.starts_with("<![CDATA[") && text.ends_with("]]>") && text.len()>=12 {
        return res6_plain(text[9..text.len()-3])
    }
    res6_plain(text)
}
priv fn res6_web(c: Call,n: std.json.DocNode,auth: i32) -> ToolResult needs { Resource6 } {
    let cap=tool_number(n,"max_chars",12000)
    if c.name=="web_fetch" {
        let url=field(n,"url")
        let response=res6_transfer(2,auth,url,"") ?? return res6_error("网页读取失败。仅支持 HTTPS 公网直连，不跟随重定向。")
        let head=std.text.ascii_lower_str(response.trim())
        let text=if head.starts_with("<") { res6_plain(response) } else { response.trim().clone() }
        if text.is_empty() { return res6_error("页面未返回可读文本。") }
        return tool_output(text,cap)
    }
    let query=field(n,"query")
    let xml=res6_transfer(3,auth,query,"") ?? return res6_error("Bing RSS 搜索连接失败。")
    if !xml.contains("<rss") { return res6_error("Bing 未返回 RSS 格式结果。") }
    let count=tool_number(n,"count",5)
    let results=""
    let pos: u64=0
    let hits: u64=0
    while hits<count && results.len()<65536 {
        let start=xml.find_from("<item>",pos) ?? break
        let end=xml.find_from("</item>",start) ?? break
        pos=end+7
        let item=xml[start..end].clone()
        let url=res6_tag(item,"link")
        let title=res6_tag(item,"title")
        if title.is_empty() || (!url.starts_with("https://") && !url.starts_with("http://")) { continue }
        hits+=1
        let snippet=res6_tag(item,"description")
        results.push("$hits. $title\n$url\n$snippet\n")
    }
    if hits==0 { return res6_ok("未找到匹配项。") }
    tool_output(results,cap)
}


// K-IM uses its own loopback-only service. Never forward employee messages
// through the Agent model's transport or use an address from a tool request.
