"""Black-box dual-platform regressions against the extracted CLI. Python is test-only."""
import contextlib, hashlib, http.server, json, os, pathlib, queue, subprocess, tempfile
import sys, threading, time, unittest, uuid

Path=pathlib.Path
WIN=os.name=="nt"
EXE=Path(os.environ.get("XK10_EXE","xiaok.exe" if WIN else "xiaok")).resolve()
PIDS=set()
SECRET="example-personal-fixture"
VERSION="2.1.0"
def raw(obj):
    return json.dumps(obj,ensure_ascii=False,separators=(",",":")).encode()
def write(p,obj):
    p.write_bytes(raw(obj))
    if not WIN:p.chmod(0o600)
def sse(data):
    return b"data: "+raw(data)+b"\r\n\r\n"
def call(name,args,tag="turn"):
    return dict(id=tag,type="function",function=dict(name=name,arguments=raw(args).decode()))
def assistant(*calls,text="完成"):
    delta=dict(tool_calls=[dict(index=i,**v) for i,v in enumerate(calls)]) if calls else dict(content=text)
    return (sse(dict(choices=[dict(index=0,delta=delta,finish_reason="tool_calls" if calls else "stop")]))
            +sse(dict(choices=[],usage=dict(prompt_tokens=33,completion_tokens=7,total_tokens=40)))+b"data: [DONE]\r\n\r\n")
class HTTP(http.server.BaseHTTPRequestHandler):
    protocol_version="HTTP/1.1"
    def log_message(self,*args): pass
    def handle(self):
        with contextlib.suppress(ConnectionResetError,ConnectionAbortedError,BrokenPipeError):super().handle()
    def do_POST(self):
        n=int(self.headers["Content-Length"])
        self.server.sent.append((self.path,json.loads(self.rfile.read(n)),self.headers.get("Authorization")))
        self.server.ready.set()
        try:out=self.server.replies.get(timeout=2)
        except queue.Empty:out=(500,b"")
        if callable(out):out=out()
        status,body=out if isinstance(out,tuple) else (200,out)
        try:
            self.send_response(status)
            self.send_header("Content-Type","text/event-stream; charset=utf-8")
            if status in (301,302,307,308):self.send_header("Location","/moved")
            self.send_header("Content-Length",str(len(body)))
            self.end_headers()
            for i in range(0,len(body),11):self.wfile.write(body[i:i+11])
        except OSError:pass
class App(unittest.TestCase):
    def setUp(self):
        self.root=Path(self.enterContext(tempfile.TemporaryDirectory(prefix="xiaok-测试 10-"))).resolve()
        self.cwd=self.root/"项目 带空格"
        self.cwd.mkdir(mode=0o700)
        self.profile=self.root/"用户 A"
        self.home=self.profile/".xiaok"
        self.home.mkdir(parents=True,mode=0o700)
        self.config=self.home/"config.json"
        self.server=http.server.ThreadingHTTPServer(("127.0.0.1",0),HTTP)
        self.server.replies=queue.Queue()
        self.server.sent=[]
        self.server.ready=threading.Event()
        thread=threading.Thread(target=self.server.serve_forever,args=(0.02,),daemon=True)
        thread.start()
        self.addCleanup(thread.join,2)
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        self.addr="http://127.0.0.1:%d/v1"%self.server.server_port
        self.d=dict(schemaVersion=2,defaultProvider="lab",defaultModelId="fast",
                    providers={"lab":dict(type="custom",protocol="openai_legacy",baseUrl=self.addr)},
                    models={"fast":dict(provider="lab",model="demo")})
        write(self.config,self.d)
        self.env={k:v for k,v in os.environ.items() if k.upper() in {"SYSTEMROOT","WINDIR","COMSPEC","TEMP","TMP","TMPDIR","SYSTEMDRIVE","LOCALAPPDATA","LANG","TZ","PATHEXT"}}
        self.env.update(XIAOK_CONFIG_DIR=str(self.home),HOME=str(self.profile),USERPROFILE=str(self.profile),PATH="")
        self.src=self.cwd/"源码 示例.txt"
        self.src.write_bytes("目标值 DATA731\r\nnumber=12\r\n".encode())
    def launch(self,*args,cwd=None):
        p=subprocess.Popen([str(EXE),*args],cwd=cwd or self.cwd,env=self.env,stdin=-1,stdout=-1,stderr=-1)
        PIDS.add(p.pid)
        def done():
            if p.poll() is None:p.kill()
            p.wait(timeout=5)
            for s in (p.stdin,p.stdout,p.stderr):
                if s and not s.closed:s.close()
        self.addCleanup(done)
        return p
    def runcli(self,*args,ok=True,stdin=b"",cwd=None):
        p=self.launch(*args,cwd=cwd)
        out,err=p.communicate(stdin,timeout=12)
        pair=(out+err).decode("utf8","replace")
        self.assertNotIn(SECRET,pair)
        self.assertEqual(p.returncode==0,ok,(p.returncode,pair[:800]))
        return out.decode() if ok else pair
    def reply(self,*vals):
        for v in vals:self.server.replies.put(v)
    def runjson(self,*args):
        return json.loads(self.runcli(*args,"-p","请检查","--json"))
    def invoke(self,name,**args):
        self.reply(assistant(call(name,args)),assistant())
        self.runjson()
        return self.server.sent[-1][1]["messages"][-1]["content"]
    def vault(self):
        self.d["providers"]["lab"]["baseUrl"]="https://example.invalid/v1"
        uid=str(uuid.uuid4())
        locator=["providers","lab","apiKey"]
        self.d["$xiaokCredentials"]=dict(version=1,entries=[dict(path=locator,ref="xiaok-secret:v1:"+uid)])
        write(self.config,self.d)
        d=self.home/"credentials"
        d.mkdir(mode=0o700)
        path=d/"store.json"
        owner=str(self.config.resolve())
        row=dict(owner=hashlib.sha256((owner.lower() if WIN else owner).encode()).hexdigest(),path=locator,value=SECRET)
        write(path,dict(version=1,backend="file",entries={uid:json.dumps(row)}))
        return path,uid,row
