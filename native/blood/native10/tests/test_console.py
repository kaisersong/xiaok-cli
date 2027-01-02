"""Real console I/O. ConPTY on Windows, PTY on macOS. No test switch in the CLI."""
from test_portable import App, WIN, EXE, PIDS, Path, assistant, call, subprocess, os, sys, time, unittest, threading, queue, write, uuid
import re
class Console(App):
    def open_terminal(self):
        if WIN:
            runner=Path(os.environ["XK10_CONSOLE"]).resolve()
            p=subprocess.Popen([runner,EXE,*getattr(self,"console_args",())],cwd=self.cwd,env=self.env,stdin=-1,stdout=-1,stderr=-1,bufsize=0)
            self.send=lambda x:p.stdin.write(x.encode())
            read=lambda:p.stdout.read(8192)
        else:
            import pty
            master,slave=pty.openpty()
            p=subprocess.Popen([EXE],cwd=self.cwd,env=self.env,stdin=slave,stdout=slave,stderr=slave,start_new_session=True)
            os.close(slave);self.addCleanup(os.close,master)
            self.send=lambda x:os.write(master,x.encode())
            read=lambda:os.read(master,8192)
        PIDS.add(p.pid)
        self.proc=p
        self.buf=b""
        self.q=queue.Queue()
        def pump():
            try:
                while b:=read():self.q.put(b)
            except OSError:pass
            finally:self.q.put(None)
        th=threading.Thread(target=pump,daemon=True);th.start()
        def close():
            if p.poll() is None and getattr(self,"native_cancel_guard",False):
                # Let an active native child reach its own bounded cancellation
                # path, even if a test assertion has already failed.
                try:
                    if not p.stdin.closed:self.send("\x03")
                    time.sleep(.2)
                    if not p.stdin.closed:self.send("/exit\r")
                    p.wait(timeout=13)
                except (OSError,ValueError,subprocess.TimeoutExpired):pass
            if p.poll() is None:
                try:self.send("/exit\r");p.wait(timeout=1.5)
                except (OSError,subprocess.TimeoutExpired):p.kill()
            p.wait(timeout=5)
            th.join(3)
            if WIN:
                print(p.stderr.read().decode().strip(),p.returncode,flush=True)
                p.stderr.close();p.stdin.close();p.stdout.close()
        self.addCleanup(close)
        self.waitfor("❯")
    def waitfor(self,marker,timeout=12):
        end=time.monotonic()+timeout
        while time.monotonic()<end:
            data=self.buf.decode("utf8","replace")
            flat=re.sub(r"\x1b(?:\[[0-?]*[ -/]*[@-~]|\][^\a]*\a)","",data)
            if marker in flat:
                self.buf=b""
                return flat
            try:chunk=self.q.get(timeout=.25)
            except queue.Empty:continue
            if chunk is None:break
            self.buf+=chunk
        self.fail((marker,self.proc.poll(),self.buf[-600:].decode(errors="replace")))
    def until_receipt(self):
        self.waitfor("核实结束",180 if WIN else 25)
        self.assertGreaterEqual(len(self.server.sent),2)
        return self.server.sent[-1][1]["messages"][-1]["content"]
    def proposal(self,tool,**params):
        self.reply(assistant(call(tool,params,"call"+str(len(self.server.sent)))),assistant(text="核实结束"))
        self.send("请修改\r")
        self.waitfor("Esc 拒绝",45 if WIN else 12)
    def test_command_subdirectory_named_like_project(self):
        nested=self.cwd/self.cwd.name
        nested.mkdir(mode=0o700)
        (self.cwd/"selection.txt").write_bytes(b"ROOT-31065")
        (nested/"selection.txt").write_bytes(b"CHILD-84250")
        self.open_terminal()
        self.proposal("bash",command="cat selection.txt")
        self.send("1")
        self.assertIn("ROOT-31065",self.until_receipt())
        self.proposal("bash",command="cat selection.txt",workdir=self.cwd.name)
        self.send("1")
        selected=self.until_receipt()
        self.assertIn("CHILD-84250",selected)
        self.assertNotIn("ROOT-31065",selected)
    def test_session_and_crlf(self):
        self.open_terminal()
        self.send("/tools\r");self.waitfor("tool_search")
        self.proposal("edit",file_path=self.src.name,old_string="DATA731",new_string="新内容")
        self.send("1")
        self.assertNotIn("Denied",self.until_receipt())
        self.assertEqual(self.src.read_bytes(),"目标值 新内容\r\nnumber=12\r\n".encode())
        self.proposal("write",file_path="new.txt",content="line1\n")
        self.send("1");self.until_receipt()
        self.assertEqual((self.cwd/"new.txt").read_bytes(),b"line1\n")
        self.proposal("bash",command="echo verified")
        self.send("1");self.assertIn("verified",self.until_receipt())
        self.send("/exit\r");self.assertEqual(self.proc.wait(timeout=5),0)
        self.assertEqual(len(self.server.sent),6)
        self.assertIn("核实结束",
                      self.runcli("sessions","view",next(self.home.rglob("*/????????-????-????-????-????????????.json")).stem))
    @unittest.skipUnless(WIN,"NTFS replaces may preserve the old creation time")
    def test_multiple_replacements_resume(self):
        self.open_terminal()
        old="DATA731"
        for expected in ("DATA732","DATA733","DATA734"):
            self.proposal("edit",file_path=self.src.name,old_string=old,new_string=expected)
            self.send("1")
            result=self.until_receipt()
            self.assertNotRegex(result,r"Denied|Tool error|Not executed")
            self.assertIn(expected.encode(),self.src.read_bytes())
            old=expected
        self.send("/exit\r")
        self.assertEqual(self.proc.wait(timeout=8),0)
        self.assertEqual(len(self.server.sent),6)
        sessions=list((self.home/"blood-sessions").rglob("*.json"))
        self.assertEqual(len(sessions),1)
        self.reply(assistant())
        self.assertEqual(self.runjson("-c")["sessionId"],sessions[0].stem)
        self.assertFalse(list(self.root.rglob(".xk-*")))
    def test_deny_paste_and_changed_file(self):
        self.open_terminal()
        for decision in ("5","\x1b[200~1\r\x1b[201~"):
            self.proposal("write",file_path="no.txt",content="DENY")
            self.send(decision)
            self.assertIn("Denied",self.until_receipt())
            self.assertFalse((self.cwd/"no.txt").exists())
        self.proposal("edit",file_path=self.src.name,old_string="DATA731",new_string="bad")
        self.src.write_bytes(b"EXTERNAL CHANGE")
        self.send("1")
        self.until_receipt()
        self.assertEqual(self.src.read_bytes(),b"EXTERNAL CHANGE")
    def test_one_read_progress_hint_is_ephemeral(self):
        self.open_terminal()
        self.reply(*(assistant(call("read",dict(file_path=self.src.name),"r"+str(i))) for i in range(6)),
                   assistant(text="取证结束"),assistant(text="下一轮结束"))
        self.send("核对项目\r");self.waitfor("取证结束")
        self.send("继续\r");self.waitfor("下一轮结束")
        self.assertEqual(len(self.server.sent),8)
        hits=[]
        for i,(_,data,_) in enumerate(self.server.sent):
            if "连续查阅" in data["messages"][0]["content"]:hits.append(i)
            self.assertNotIn("连续查阅",str(data["messages"][1:]))
            self.assertEqual(data["tools"],self.server.sent[0][1]["tools"])
        self.assertEqual(hits,[4])
        # The UI streams the last text before checkpointing. Wait for the
        # production writer to close its handle before inspecting the archive.
        self.send("/exit\r")
        self.assertEqual(self.proc.wait(timeout=8),0)
        for f in self.home.rglob("*.json"):self.assertNotIn("连续查阅",f.read_text(encoding="utf8"))
    @unittest.skipUnless(WIN,"NTFS approvals")
    def test_replaced_before_approval(self):
        self.open_terminal()
        local=self.cwd/"target.txt"
        other=self.root/"victim"
        other.write_bytes(b"outside")
        self.proposal("write",file_path=local.name,content="change")
        os.link(other,local)
        self.send("1")
        self.until_receipt()
        self.assertEqual(other.read_bytes(),b"outside")
        self.assertEqual(local.read_bytes(),b"outside")
        local.unlink()
        local.write_bytes(b"sample")
        self.proposal("edit",file_path=local.name,old_string="sample",new_string="broken")
        alternate=local.rename(self.root/"already-open")
        local.write_bytes(alternate.read_bytes())
        self.send("1")
        self.until_receipt()
        self.assertEqual(local.read_bytes(),b"sample")
        self.assertEqual(alternate.read_bytes(),b"sample")
        self.proposal("write",file_path=local.name,content="changed")
        (self.home/"settings.json").write_bytes(b'{"permissions":{"deny":["write(*)"]}}')
        self.send("1")
        self.until_receipt()
        self.assertEqual(local.read_bytes(),b"sample")
    def test_cancel_then_next_turn(self):
        self.open_terminal()
        self.reply(lambda:(time.sleep(2),assistant(text="should-not-see"))[1])
        self.send("开始\r")
        self.assertTrue(self.server.ready.wait(5))
        self.send("\x1b")
        self.waitfor("取消本轮")
        self.reply(assistant(text="可以继续"))
        self.send("再问一次\r")
        self.waitfor("可以继续")
    def test_readonly_and_cli_input(self):
        self.open_terminal()
        self.send("/mode plan\r");self.waitfor("权限模式 plan")
        self.reply(assistant(call("write",dict(file_path="bad.txt",content="x"))),assistant(text="核实结束"))
        self.send("试试\r")
        self.assertIn("Denied",self.until_receipt())
        self.assertFalse((self.cwd/"bad.txt").exists())
    def locked(self):
        self.d["providers"]["lab"]["baseUrl"]="http://100.64.0.33:8080/v1"
        self.d["$xiaokCredentials"]={"version":1,"entries":[{"path":["providers","lab","apiKey"],"ref":"xiaok-secret:v1:"+str(uuid.uuid4())}]}
        write(self.config,self.d)
        self.open_terminal()
    def test_offline_config_startup(self):
        self.locked()
        before=self.config.read_bytes()
        for command,marker in [("/tools","初始工具 9"),("/models","当前模型 demo"),("/plugins","离线未加载插件"),
                               ("/statusline","精简"),("ordinary text","尚未发送"),("!echo local","尚未发送"),
                               ("/reminder 1m hi","尚未发送"),("/goal x","尚未发送"),("/mode yolo","尚未发送"),
                               ("/model other","尚未发送"),("/queue delayed","尚未发送"),
                               ("\x1b[200~/allow-tailnet-http\x1b[201~","直接键入")]:
            self.send(command+"\r");self.waitfor(marker)
        self.send("/allow-tailnet-http\r1")
        self.waitfor("仅本次会话")
        self.send("\r")
        self.waitfor("保持离线")
        self.send("/allow-tailnet-http\r")
        self.waitfor("仅本次会话")
        self.send("\x1b[200~1\x1b[201~")
        self.waitfor("保持离线")
        for value in ("\x1b1", "\x031", "11"):
            self.send("/allow-tailnet-http\r")
            self.waitfor("仅本次会话")
            self.send(value)
            self.waitfor("保持离线")
        self.send("/exit\r")
        self.assertEqual(self.proc.wait(timeout=6),0)
        self.assertEqual(self.config.read_bytes(),before)
        self.assertFalse((self.home/"credentials").exists())
        self.assertFalse((self.home/"blood-sessions").exists())
        self.assertFalse(self.server.sent)
        self.assertEqual(list(self.home.iterdir()),[self.config])
        self.assertIn("明文",self.runcli("-p","probe",ok=False))
        self.assertIn("明文",self.runcli(stdin=b"/allow-tailnet-http\n1\n",ok=False))
    def test_locked_route_change(self):
        self.locked()
        self.send("/allow-tailnet-http\r")
        self.waitfor("仅本次会话")
        self.d["providers"]["lab"]["baseUrl"]=self.addr
        write(self.config,self.d)
        self.send("1")
        self.waitfor("配置已变化")
        self.assertEqual(self.proc.wait(timeout=6),2)
        self.assertFalse((self.home/"blood-sessions").exists())
        self.assertFalse(self.server.sent)
    def test_opt_in_does_not_send(self):
        self.locked()
        self.send("/allow-tailnet-http\r")
        self.waitfor("仅本次会话")
        self.send("1")
        self.waitfor("使用指定的内网")
        self.send("/exit\r")
        self.assertEqual(self.proc.wait(timeout=6),0)
        self.assertFalse((self.home/"credentials").exists())
        self.assertFalse(self.server.sent)
    def test_project_tests(self):
        if WIN and not os.getenv("XK10_TOOLCHAIN"):self.skipTest("requires test-only compiler installation")
        if WIN:self.env.update(XIAOK_BUILD_TOOLS=os.environ["XK10_TOOLCHAIN"],TEMP=str(self.root),TMP=str(self.root))
        outside=self.root/"witness.txt"
        outside.write_bytes(b"example-visible-only-outside-sandbox")
        code=('import unittest, os, socket\n'
              'class Example(unittest.TestCase):\n'
              '    def test_check(self):\n'
              '        self.assertFalse(os.getenv("XIAOK_CONFIG_DIR"))\n'
              '        self.assertFalse(os.getenv("XK10_PROBE"))\n'
              '        with self.assertRaises(OSError): open('+repr(str(outside))+',"rb")\n'
              '        with self.assertRaises(OSError):\n'
              '            with socket.socket() as client:\n'
              '                client.settimeout(1)\n'
              '                client.connect(("127.0.0.1",'+str(self.server.server_port)+'))\n'
              '        with open("generated.txt","w") as f: f.write("copy only")\n')
        (self.cwd/"test_example.py").write_bytes(code.encode())
        self.env["XK10_PROBE"]="not-for-subprocess"
        self.open_terminal()
        self.proposal("bash",command="python3 -m unittest",timeout_ms=150000)
        self.send("1")
        result=self.until_receipt()
        self.assertNotIn("Could not find",result)
        self.assertIn("Ran 1 test",result)
        self.assertIn("OK",result)
        self.assertFalse((self.cwd/"generated.txt").exists())
        self.assertFalse(list(self.root.glob("xk-snapshot-*")))
    @unittest.skipUnless(WIN,"Windows project approvals")
    def test_consecutive_project_approvals(self):
        if not os.getenv("XK10_TOOLCHAIN"):self.skipTest("requires test-only installation")
        self.env.update(XIAOK_BUILD_TOOLS=os.environ["XK10_TOOLCHAIN"],TEMP=str(self.root),TMP=str(self.root))
        path="test_written.py"
        code="# unrelated lines\n"*80+'print("run-926")\n'
        self.open_terminal()
        self.reply(assistant(call("write",dict(file_path=path,content=code),"first")),
                   assistant(call("bash",dict(command="python3 "+path,timeout_ms=150000),"second")),
                   assistant(text="核实结束"))
        self.send("运行检查\r")
        self.assertIn("write",self.waitfor("Esc 拒绝",45))
        self.send("1")
        dialog=self.waitfor("Esc 拒绝",65)
        for expected in ("bash","WASI","禁网络","仅本次","允许一次"):
            self.assertIn(expected,dialog)
        self.send("1")
        self.assertIn("run-926",self.until_receipt())
        self.assertEqual((self.cwd/path).read_text(),code)
    @unittest.skipUnless(WIN,"Windows project approvals")
    def test_command_freshness(self):
        if not os.getenv("XK10_TOOLCHAIN"):self.skipTest("no external test toolchain")
        self.env.update(XIAOK_BUILD_TOOLS=os.environ["XK10_TOOLCHAIN"],TEMP=str(self.root),TMP=str(self.root))
        case=self.cwd/"test_example.py"
        case.write_text('print("old")')
        self.open_terminal()
        self.proposal("bash",command="python3 test_example.py")
        case.write_text('print("changed")')
        self.send("1")
        self.assertIn("已变化",self.until_receipt())
        self.proposal("bash",command="python3 -m unittest")
        self.send("2")
        self.assertIn("Denied",self.until_receipt())
        self.proposal("bash",command="python3 -m unittest")
        self.src.write_text("new state",encoding="utf-8")
        self.send("1")
        self.assertIn("已变化",self.until_receipt())
    @unittest.skipUnless(WIN,"Windows pinned WASI toolchain")
    def test_changed_runtime_after_approval_prompt(self):
        import shutil
        source=os.getenv("XK10_TOOLCHAIN")
        if not source or not (Path(source)/"wasi").is_dir():self.skipTest("requires WASI kit")
        copy=self.root/"second-kit"
        folder=copy/"wasi"
        folder.mkdir(parents=True)
        for f in ("wasmtime.exe","python.wasm","python315.zip"):
            shutil.copyfile(Path(source)/"wasi"/f,folder/f)
        self.env.update(XIAOK_BUILD_TOOLS=str(copy),TEMP=str(self.root),TMP=str(self.root))
        (self.cwd/"test_example.py").write_bytes(b'print("unexpected execution")')
        self.open_terminal()
        self.proposal("bash",command="python3 test_example.py")
        with (folder/"python315.zip").open("rb+") as dst:
            dst.seek(65536)
            byte=dst.read(1)
            dst.seek(65536)
            dst.write(bytes([byte[0]^1]))
        self.send("1")
        result=self.until_receipt()
        self.assertNotIn("unexpected execution",result)
        self.assertRegex(result,"已变化|未执行|拒绝|Denied|Tool error|Not executed")
        self.assertFalse(list(self.root.glob("xk-snapshot-*")))
    @unittest.skipUnless(WIN,"Windows command containment")
    def test_project_timeout(self):
        if not os.getenv("XK10_TOOLCHAIN"):self.skipTest("no external test toolchain")
        self.env.update(XIAOK_BUILD_TOOLS=os.environ["XK10_TOOLCHAIN"],TEMP=str(self.root),TMP=str(self.root))
        (self.cwd/"test_loop.py").write_bytes(b"while True:pass")
        self.open_terminal()
        self.proposal("bash",command="python3 test_loop.py",timeout_ms=60)
        self.send("1")
        self.assertIn("超时",self.until_receipt())
        self.assertFalse(list(self.root.glob("xk-snapshot-*")))
if __name__=="__main__":
    try:unittest.main(verbosity=2)
    finally:print("reaped",len(PIDS),"client/console processes",sorted(PIDS))
