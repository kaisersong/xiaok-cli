"""Direct, isolated Windows test observer. Do not infer JSON from repaints."""
import json,re

def unique(pairs):
    result={}
    for key,value in pairs:
        if key in result:raise ValueError("duplicate argument")
        result[key]=value
    return result
def invalid(_):raise ValueError("invalid constant")

def displayed(buffer,name):
    """Read a single, unmodified JSON object printed by the approval UI."""
    prefix="完整命令及参数" if name=="bash" else "完整参数"
    _,marker,portion=buffer.rpartition("需要权限 · ".encode())
    body,footer,_=portion.partition("Esc 拒绝".encode())
    if not footer:raise ValueError("approval footer missing")
    chunk=body.decode("utf-8")
    labels=list(re.finditer(prefix+r"\r?\n(?=\{)",chunk))
    if not marker or not chunk.startswith(name+"\r\n") or len(labels)!=1:
        raise ValueError("ambiguous parameters")
    tail=chunk[labels[0].end():]
    args,end=json.JSONDecoder(object_pairs_hook=unique,parse_constant=invalid).raw_decode(tail)
    # Normalizing after a redraw is lossy, even when the result parses.
    if not isinstance(args,dict) or any(c in tail[:end] for c in "\r\n\x1b\ufffd"):
        raise ValueError("not an intact approval line")
    rest=tail[end:]
    if not re.match(r" *(?:\x1b\[\??[0-9;]*[HhlmK])*\r?\n",rest):
        raise ValueError("ambiguous approval end")
    if "1. 允许一次" not in rest or "5. 拒绝" not in rest:
        raise ValueError("decision not visible")
    return args
