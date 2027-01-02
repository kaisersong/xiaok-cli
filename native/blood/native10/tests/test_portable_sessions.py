from test_portable_base import *

class Sessions:
    def test_old_v1_default_profile(self):
        write(self.config,dict(schemaVersion=1,defaultModel="custom",models=dict(custom=dict(baseUrl=self.addr,model="v1"))))
        self.env.pop("XIAOK_CONFIG_DIR")
        if WIN:self.env["HOME"]=str(self.root/"wrong-home")
        before=self.config.read_bytes()
        self.assertEqual(json.loads(self.runcli("models","list","--json"))[0]["model"],"v1")
        self.reply(assistant())
        self.runjson()
        self.assertEqual(self.server.sent[0][1]["model"],"v1")
        self.assertEqual(self.config.read_bytes(),before)
    def test_bound_store_offline(self):
        file,uid,row=self.vault()
        before=file.read_bytes()
        check=("models","check","-m","fast","--json")
        self.assertTrue(json.loads(self.runcli(*check))["credentialReady"])
        self.assertEqual(file.read_bytes(),before)
        for bad in [row|{"owner":"0"*64},row|{"path":["providers","other","apiKey"]}]:
            write(file,dict(version=1,backend="file",entries={uid:json.dumps(bad)}))
            self.runcli(*check,ok=False)
        file.unlink()
        self.assertIn("fast",self.runcli("models","list"))
        self.runcli(*check,ok=False)
        self.assertFalse(file.exists())
        self.assertFalse(self.server.sent)
    def test_policy_model_and_usage(self):
        self.reply(assistant(),assistant())
        a=self.runjson("-m","fast")
        self.assertEqual(a["text"],"完成")
        self.assertEqual(a["usage"]["inputTokens"],33)
        self.assertEqual(a["usage"]["outputTokens"],7)
        b=self.runjson("--plan")
        self.assertNotEqual(a["sessionId"],b["sessionId"])
        for i,want in enumerate([{"read","write","edit","ls","glob","grep","bash","tool_search","ask_user"},{"read","ls","glob","grep"}]):
            route,body,auth=self.server.sent[i]
            self.assertEqual({s["function"]["name"] for s in body["tools"]},want)
            self.assertEqual(route,"/v1/chat/completions")
            self.assertIsNone(auth)
        self.assertFalse((self.home/"plugins").exists())
    def test_fork_continue_view(self):
        self.reply(assistant(text="先前回答"),assistant(),assistant())
        a=self.runjson()
        b=self.runjson("-c")
        self.assertEqual(a["sessionId"],b["sessionId"])
        self.assertIn("先前回答",str(self.server.sent[-1][1]["messages"]))
        f=self.runjson("--fork-session",a["sessionId"])
        self.assertNotEqual(a["sessionId"],f["sessionId"])
        self.assertIn("先前回答",self.runcli("sessions","view",a["sessionId"]))
        self.assertIn(f["sessionId"],self.runcli("sessions","list"))
        other=self.root/"other"
        other.mkdir(mode=0o700)
        self.runcli("-c","-p","go",ok=False,cwd=other)
        self.assertEqual(len(self.server.sent),3)
    def test_concurrent_resume_is_exclusive(self):
        self.reply(assistant())
        sid=self.runjson()["sessionId"]
        self.server.ready.clear()
        permit=threading.Event()
        self.reply(lambda:(permit.wait(9),assistant())[1])
        owner=self.launch("--resume",sid,"-p","hold")
        self.addCleanup(permit.set)
        self.assertTrue(self.server.ready.wait(5))
        self.assertIn("会话",self.runcli("--resume",sid,"-p","competing",ok=False))
        permit.set()
        self.assertIn("完成",owner.communicate(timeout=4)[0].decode())
        self.assertEqual(len(self.server.sent),2)
        self.assertIn("完成",self.runcli("sessions","view",sid))
    def test_current_project_anchor(self):
        for args in [(), ("--plan",)]:
            self.reply(assistant())
            self.runjson(*args)
            data = self.server.sent[-1][1]
            system = data["messages"][0]["content"]
            self.assertNotIn(str(self.cwd),system)
            self.assertNotIn(self.cwd.name,system)
            self.assertIn("read",system)
            self.assertIn("点名",system)
            self.assertIn("不可信",system)
            self.assertIn("项目相对路径",system)
            if args:
                self.assertIn("不运行命令",system)
                self.assertEqual({x["function"]["name"]for x in data["tools"]},{"read","ls","glob","grep"})
                continue
            for word in ("当前目录","项目根","逐项","回执","验证","一项","拒绝后不绕过","先核实副作用"):
                self.assertIn(word,system)
            bash=next(x["function"] for x in data["tools"] if x["function"]["name"]=="bash")
            self.assertIn("根目录名",bash["parameters"]["properties"]["workdir"]["description"])
    def test_lean_wire_contract(self):
        self.reply(assistant())
        self.runjson()
        body=self.server.sent[0][1]
        tools=body["tools"]
        def shape(obj):
            if type(obj)==list:return [shape(v) for v in obj]
            if type(obj)==dict:
                # A real nested field is named description. Keep its schema.
                return {k:shape(v) for k,v in obj.items()
                        if k!="description" or type(v)!=str}
            return obj
        before="ae15198c813b5f27105c486836dc6617fdb6f8707210c95adde4b7187576c7e9"
        canonical=json.dumps(shape(tools),sort_keys=True,separators=(",",":"))
        self.assertEqual(hashlib.sha256(canonical.encode()).hexdigest(),before)
        desc={t["function"]["name"]:t["function"]["description"] for t in tools}
        system=body["messages"][0]["content"]
        print("lean request bytes",len(raw(body)),"tools",len(raw(tools)))
        self.assertLessEqual(len(raw(tools)),5432*.95)
        self.assertLessEqual(len(raw(system.replace(str(self.cwd),"."))),650)
        self.assertIn("下次请求",desc["tool_search"])
        if WIN:self.assertNotIn("select:skill",system)
        else:self.assertIn("select:skill",system)
        self.assertIn("点名",system)
        params={t["function"]["name"]:t["function"]["parameters"]["properties"] for t in tools}
        for name in ("read","write","edit"):self.assertIn("相对路径",params[name]["file_path"]["description"])
        self.assertIn("省略",params["bash"]["workdir"]["description"])
        self.assertIn("展开",desc["grep"])
        self.assertIn("父目录",desc["write"])
        self.assertNotIn("自动创建",desc["write"])
        for term in ("唯一","分隔符","缩进"):self.assertIn(term,desc["edit"])
        for term in ("lines","files","count","type=py","glob"):self.assertIn(term,desc["grep"])
        for term in ("不可信","拒绝","只读","项目相对路径","回执","read","回归测试","预期行为"):self.assertIn(term,system)
    def test_read_optional_limits(self):
        # Use the real model request and real project reader in both modes.
        for args in ((), ("--plan",)):
            self.reply(assistant())
            self.runjson(*args)
            fs={t["function"]["name"]:t["function"] for t in self.server.sent[-1][1]["tools"]}
            self.assertEqual(len(fs),4 if args else 9)
            for name in ("read","grep","glob"):
                cap=fs[name]["parameters"]["properties"]["max_chars"]
                for term in ("正整数","65536","12000"):
                    self.assertIn(term,cap["description"])
            for term in ("省略","正整数","1048576","offset","limit","分段"):
                self.assertIn(term,fs["read"]["description"])
            if not args:
                cap=fs["bash"]["parameters"]["properties"]["max_chars"]
                self.assertEqual((cap["minimum"],cap["maximum"]),(1024,1048576))
                self.assertNotIn("65536",cap["description"])
        self.assertIn("DATA731",self.invoke("read",file_path=self.src.name,max_chars=65536,offset=1,limit=1048576))
        self.assertIn("number=12",self.invoke("read",file_path=self.src.name,offset=2,limit=1))
        for args in ({"max_chars":65537},{"max_chars":1048576},{"max_chars":"1000"},{"max_chars":1.5},
                     {"limit":0},{"limit":1048577},{"offset":0},{"offset":1048577}):
            result=self.invoke("read",file_path=self.src.name,**args)
            self.assertIn("Denied",result)
            self.assertNotIn("DATA731",result)
        self.assertEqual(self.src.read_bytes(),"目标值 DATA731\r\nnumber=12\r\n".encode())
    def test_read_preserves_tabs_and_bars_after_the_line_number(self):
        lines=["\tleft\t|\tright","|bar\t\tend","3\ttext","中文|\t缩进"]
        fixture=self.cwd/"columns.txt"
        fixture.write_bytes("\n".join(lines).encode())
        rendered=self.invoke("read",file_path=fixture.name).splitlines()
        self.assertEqual(rendered,["1|"+lines[0],"2|"+lines[1],"3|"+lines[2],"4|"+lines[3]])
    def test_context_in_lean_search(self):
        # The fixed comparison driver rejects context before executing the
        # tool. Check the actual application independently, with two matches.
        fixture=self.cwd/"values.py"
        fixture.write_text("before\nobj.prerelease\nafter\n" + "\n"*13 + "obj.build\ntail\n")
        found=self.invoke("grep",pattern=r"\.prerelease|\.build",path=fixture.name,context=4,head_limit=80)
        for text in ("before","obj.prerelease","after","obj.build","tail"):self.assertIn(text,found)
        self.assertNotIn("values.py:10:",found)
    def test_tools_read_search(self):
        folder=self.cwd/"子目录"
        folder.mkdir(mode=0o700)
        (folder/"code.py").write_bytes(b"def calculate(x):\r\n    return 127\r\n")
        self.assertIn("DATA731",self.invoke("read",file_path=self.src.name))
        self.assertIn("calculate",self.invoke("grep",pattern="^def .*",path=".",glob="*.py",output_mode="lines"))
        self.assertIn("code.py",self.invoke("grep",pattern="(return|def)",path=".",type="py"))
        self.assertIn("code.py",self.invoke("glob",pattern="**/*.py"))
        self.assertIn(self.src.name,self.invoke("ls",path="."))
        self.assertIn("code.py",self.invoke("ls",path="子目录"))
        self.assertIn("hello-world",self.invoke("bash",command="echo hello-world"))
    def test_noninteractive_and_plan_never_write(self):
        old=self.src.read_bytes()
        for mode in ["--auto","--yolo","--plan"]:
            self.reply(assistant(call("write",dict(file_path=self.src.name,content="replaced"))),assistant())
            self.runjson(mode)
            self.assertEqual(self.src.read_bytes(),old)
            self.assertIn("Denied",self.server.sent[-1][1]["messages"][-1]["content"])
        self.assertNotIn("NEVER",self.invoke("bash",command="echo NEVER > x.cmd"))
        self.assertFalse((self.cwd/"x.cmd").exists())
    def test_path_hardlink_hidden_policy(self):
        private=self.root/"outside.txt"
        private.write_bytes(b"INACCESSIBLE-8246")
        os.link(private,self.cwd/"linked.txt")
        for name in (".hidden","user-token.json","private.key"):
            (self.cwd/name).write_bytes(private.read_bytes())
        for name in ["../outside.txt",str(private),"linked.txt",".hidden","user-token.json","private.key"]:
            self.assertNotIn("INACCESSIBLE-8246",self.invoke("read",file_path=name))
        self.assertNotIn("INACCESSIBLE-8246",self.invoke("grep",pattern="INACCESSIBLE",output_mode="lines"))
        rule=self.cwd/".xiaok"
        rule.mkdir(mode=0o700)
        write(rule/"settings.json",dict(permissions=dict(deny=["read("+self.src.name+")"])))
        self.assertNotIn("DATA731",self.invoke("read",file_path=self.src.name))
        self.assertNotIn("DATA731",self.invoke("grep",pattern="DATA731",output_mode="lines"))
    def test_revision_before_second_post(self):
        self.d["providers"]["lab"]["apiKey"]=SECRET
        write(self.config,self.d)
        def change():
            self.d["providers"]["lab"].pop("apiKey")
            write(self.config,self.d)
            return assistant(call("read",dict(file_path=self.src.name)))
        self.reply(change,assistant())
        self.assertIn("配置",self.runcli("-p","read",ok=False))
        self.assertEqual(len(self.server.sent),1)
        self.assertEqual(self.server.sent[0][2],"Bearer "+SECRET)
        for p in self.home.rglob("*.json"):
            self.assertNotIn(SECRET,p.read_text(encoding="utf8"))
    def test_responses_finish_once_on_split_frames(self):
        self.d["providers"]["lab"]["protocol"]="openai_responses"
        write(self.config,self.d)
        def ev(kind,**data):return sse(dict(type="response."+kind,**data))
        answer="已验证🚆输出"
        message=dict(id="msg_2",role="assistant",type="message",status="completed",
            content=[dict(type="output_text",text=answer,annotations=[])])
        index=dict(item_id="msg_2",output_index=0,content_index=0)
        start=ev("created",response=dict(id="resp_2",status="in_progress",output=[]))
        body=(start+ev("output_item.added",output_index=0,item=message|dict(status="in_progress",content=[]))
               +ev("content_part.added",**index,part=dict(type="output_text",text="",annotations=[]))
               +ev("output_text.delta",**index,delta=answer[:1])+ev("output_text.delta",**index,delta=answer[1:])
               +ev("output_text.done",**index,text=answer)+ev("content_part.done",**index,part=message["content"][0])
               +ev("output_item.done",output_index=0,item=message))
        done=ev("completed",response=dict(id="resp_2",status="completed",output=[message],
                usage=dict(input_tokens=13,output_tokens=7,total_tokens=20)))
        self.reply(body+done)
        result=self.runcli("-p","stream","--stream")
        self.assertEqual(result.count(answer),1)
        self.assertEqual(self.server.sent[0][0],"/v1/responses")
        self.assertEqual(len(self.server.sent[0][1]["tools"]),9)
        for bad in (body,body+done+done,body+done.replace(answer.encode(),b"mismatch")):
            self.reply(bad)
            self.runcli("-p","truncated",ok=False)
        self.assertEqual(len(self.server.sent),4)
