priv const RES6_KIM: str = "Songkai/K-IM-Deiction"
priv struct Res6KimConfig {
    enabled: bool = false
    base: str = "http://127.0.0.1:8765"
    stamp: str = ""
}
priv fn res6_kim_config() -> Option<Res6KimConfig> needs { HostIO, std.sys.Env } {
    let base=config_dir10() ?? ""
    if base.is_empty() {
        let home=profile_home10() ?? return .None
        base=std.path.join(home,".xiaok")
    }
    let raw=private_bytes(std.path.join(base,"config.json")) ?? return .None
    defer raw.truncate_zeroize(0)
    let parsed=std.json.Doc.parse_bytes_with(raw,std.json.ParseOptions { max_depth:64,surrogates:.Reject }) ?? return .None
    if !unique_keys(parsed.root()) || !parsed.root().is_object() { return .None }
    let config=Res6KimConfig {}
    if parsed.root().get("kimDecision") is .Some(k) {
        if !only(k,["baseUrl","enabled","attentionThreshold","revision"]) { return .None }
        if k.get("enabled") is .Some(v) { config.enabled=v.as_bool() ?? return .None }
        if k.get("attentionThreshold") is .Some(v) {
            let x=v.as_f64() ?? return .None
            if x<0.05 || x>0.99 { return .None }
        }
        if k.get("baseUrl") is .Some(v) {
            let address=v.as_str() ?? return .None
            if address.len()>200 || !safe_text(address,false) { return .None }
            config.base=address.clone()
        }
        config.stamp=k.encode()
    }
    .Some(config)
}

priv struct Res6Message {
    sender: str
    text: str
    id: str
    time: f64 = -1.0
}
priv fn res6_message(m: std.json.DocNode) -> Option<Res6Message> {
    if !only(m,["sender","text","sentAt","id"]) { return .None }
    let sender=m.get("sender") ?? return .None
    let who=sender.as_str() ?? return .None
    let text=field(m,"text")
    let id=field(m,"id")
    if who.len()>256 || text.is_empty() || text.len()>10000 || !safe_text(text,true) ||
        id.len()>256 || !safe_text(who,false) || !safe_text(id,false) { return .None }
    let msg=Res6Message { sender:who.clone(),text:text.clone(),id:id.clone() }
    if m.get("sentAt") is .Some(v) {
        msg.time=v.as_f64() ?? return .None
        if msg.time<0.0 { return .None }
    }
    .Some(msg)
}
priv fn res6_kim_line(m: Res6Message,mut senders: Vec<str>) -> str {
    let k: u64=0
    for i in 0..senders.len() {
        if !m.sender.is_empty() && senders[i]==m.sender { k=i+1;break }
    }
    if k==0 { senders.push(m.sender.clone());k=senders.len() }
    let prefix=if k<10 { "S000$k" } else { "S00$k" }
    "[$prefix] ${m.text}"
}
priv fn res6_window(w: std.json.DocNode) -> Option<str> {
    if !only(w,["group","target","context"]) { return .None }
    let g=w.get("group") ?? return .None
    let group=g.as_str() ?? return .None
    if group.len()>200 { return .None }
    let target=w.get("target") ?? return .None
    let msg=res6_message(target) ?? return .None
    let before: Vec<Res6Message>=[]
    let size=msg.text.len()
    if w.get("context") is .Some(list) {
        if !list.is_array() || list.len()>10 { return .None }
        let it=list.elems()
        loop {
            let .Some(node)=it.next(list) else { break }
            let m=res6_message(node) ?? return .None
            if m.time<0.0 || m.time>=msg.time || m.time<msg.time-1800000.0 ||
                (!msg.id.is_empty() && msg.id==m.id) { continue }
            size+=m.text.len()
            before.push(m)
            let j=before.len()-1
            while j>0 && before[j-1].time>before[j].time {
                let other=before[j-1].clone()
                before[j-1]=before[j].clone()
                before[j]=other
                j-=1
            }
        }
    }
    let names: Vec<str>=[]
    let group_name=group.replace("\r"," ").replace("\n"," ")
    if !safe_text(group_name,false) { return .None }
    let window="群：$group_name\n【前文窗口】\n"
    for m in before {
        if size>19000 { size-=m.text.len();continue }
        window.push(res6_kim_line(m,mut names))
        window.push("\n")
    }
    if names.is_empty() { window.push("（无前文）\n") }
    window.push("【目标消息】\n")
    window.push(res6_kim_line(msg,mut names))
    .Some(window)
}

priv fn res6_probability(v: std.json.DocNode,k: str) -> f64 {
    let node=v.get(k) ?? return -1.0
    let p=node.as_f64() ?? return -1.0
    if p>=0.0 && p<=1.0 { p } else { -1.0 }
}
priv fn res6_category(v: std.json.DocNode,key: str,top: str,names: Vec<str>) -> bool {
    let obj=v.get(key) ?? return false
    if !obj.is_object() || obj.len()!=names.len() || !names.contains(top) { return false }
    let p=res6_probability(obj,top)
    let total: f64=0.0
    for name in names {
        let x=res6_probability(obj,name)
        if x<0.0 || x>p+0.0002 { return false }
        total+=x
    }
    total>0.99 && total<1.01
}
priv fn res6_ordinal(obj: std.json.DocNode,key: str,wire: bool) -> Option<str> {
    let node=obj.get(key) ?? return .None
    let values: Vec<str>=[]
    let mean: f64=0.0
    let total: f64=0.0
    let expected: f64=0.0
    if wire {
        expected=node.as_f64() ?? return .None
    } else {
        if !only(node,["dist","expected"]) { return .None }
        let target=node.get("expected") ?? return .None
        expected=target.as_f64() ?? return .None
    }
    let dist=if wire { obj.get("${key}_dist") ?? return .None } else { node.get("dist") ?? return .None }
    if dist.len()!=5 || (wire && !dist.is_object()) || (!wire && !dist.is_array()) { return .None }
    for i in 0..5 {
        let item=if wire { dist.get("${i+1}") ?? return .None } else { dist.at(i) ?? return .None }
        let value=item.as_f64() ?? return .None
        if value<0.0 || value>1.0 { return .None }
        total+=value
        mean+=value*(i+1).to_f64()
        values.push(item.encode())
    }
    if total<=0.99 || total>=1.01 || expected<1.0 || expected>5.0 || mean<=expected-0.03 || mean>=expected+0.03 { return .None }
    let text=std.text.join(values,",")
    .Some("{\"dist\":[$text],\"expected\":$expected}")
}
priv fn res6_scores(v: std.json.DocNode) -> Option<str> {
    let wire=v.get("category_top_all").is_some()
    let names: Vec<str>=["求助/提问","任务/待办","决策/结论","信息分享","讨论观点","闲聊寒暄","无关/其他"]
    let kinds: Vec<str>=["积极","中性","消极"]
    let top=field(v,if wire { "category_top_all" } else { "category_top" })
    let feel=field(v,"sentiment_top")
    let cat=v.get("category") ?? return .None
    let sentiment=v.get("sentiment") ?? return .None
    let version=""
    if v.get("unknown_prob").is_some() {
        let p=res6_probability(v,"unknown_prob")
        let x=res6_probability(cat,"unknown")
        if p<0.0 || x<0.0 || p<x-0.0002 || p>x+0.0002 || tool_number(v,"scoreVersion",4)!=4 { return .None }
        names.push("unknown")
        version="\"scoreVersion\":4,\"unknown_prob\":$p,"
    } else if v.get("scoreVersion").is_some() || wire { return .None }
    if !res6_category(v,"category",top,names) || !res6_category(v,"sentiment",feel,kinds) { return .None }
    let attention=res6_probability(v,"needs_attention")
    let todo=res6_probability(v,"has_todo")
    if attention<0.0 || todo<0.0 { return .None }
    let importance=res6_ordinal(v,"importance",wire) ?? return .None
    let urgency=res6_ordinal(v,"urgency",wire) ?? return .None
    let intensity=res6_ordinal(v,if wire { "sentiment_intensity" } else { "intensity" },wire) ?? return .None
    .Some("{$version\"category\":${cat.encode()},\"category_top\":\"$top\",\"sentiment\":${sentiment.encode()},\"sentiment_top\":\"$feel\",\"importance\":$importance,\"urgency\":$urgency,\"intensity\":$intensity,\"needs_attention\":$attention,\"has_todo\":$todo}")
}
priv fn res6_kim(c: Call,n: std.json.DocNode,auth: i32) -> ToolResult needs { Resource6, HostIO, std.sys.Env, std.sys.Clock } {
    let config=res6_kim_config() ?? return res6_error("kim_endpoint_invalid")
    if c.name=="kim_model_status" {
        let start=std.sys.Clock.now()
        let response=res6_transfer(0,0,config.base,"")
        let raw=response ?? ""
        let available=false
        if strict(raw) is .Some(doc) {
            available=field(doc.root(),"model")==RES6_KIM && field(doc.root(),"status")=="ok"
        }
        let elapsed=(std.sys.Clock.now()-start)/1000000
        let code=if available { "" } else { ",\"errorCode\":\"kim_unavailable\"" }
        return res6_ok("{\"enabled\":${config.enabled},\"available\":$available,\"model\":\"$RES6_KIM\",\"latencyMs\":$elapsed$code}")
    }
    if !config.enabled || auth!=1 { return res6_error("kim_disabled") }
    let windows=n.get("windows") ?? return ToolResult {}
    let texts: Vec<str>=[]
    let it=windows.elems()
    loop {
        let .Some(w)=it.next(windows) else { break }
        let item=res6_window(w) ?? return res6_error("kim_invalid_input")
        texts.push(item)
    }
    let payload="{\"texts\":${std.json.encode(texts)}}"
    let raw=res6_transfer(1,auth,config.base,payload) ?? return res6_error("kim_unavailable")
    let after=res6_kim_config() ?? return res6_error("kim_config_changed")
    if config.stamp!=after.stamp { return res6_error("kim_config_changed") }
    let reply=strict(raw) ?? return res6_error("kim_invalid_response")
    let results=reply.root().get("results") ?? return res6_error("kim_invalid_response")
    if reply.root().len()!=1 || !results.is_array() || results.len()!=texts.len() { return res6_error("kim_invalid_response") }
    let items: Vec<str>=[]
    let entries=results.elems()
    loop {
        let .Some(r)=entries.next(results) else { break }
        let scores=res6_scores(r) ?? return res6_error("kim_invalid_response")
        items.push(scores)
    }
    let joined=std.text.join(items,",")
    res6_ok("{\"model\":\"$RES6_KIM\",\"local\":true,\"results\":[$joined]}")
}


// Built in from repository data/skills. test_resource6.py checks every body against disk.
