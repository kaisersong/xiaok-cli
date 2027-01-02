from test_portable_base import *

class Protocols:
    def test_messages_one_tool_multiple_events_and_replay(self):
        self.d["providers"]["lab"]["protocol"]="anthropic"
        write(self.config,self.d)
        def ev(kind,**data):
            return ("event: "+kind+"\r\n").encode()+sse(dict(type=kind,**data))
        def start(uid):
            return ev("message_start",message=dict(id=uid,role="assistant",type="message",content=[],stop_reason=None,
                usage=dict(input_tokens=4,cache_read_input_tokens=2,cache_creation_input_tokens=3,output_tokens=1)))
        def finish(why):return ev("message_delta",delta=dict(stop_reason=why),usage=dict(output_tokens=7))+ev("message_stop")
        args=raw(dict(file_path=self.src.name)).decode()
        block=(ev("content_block_start",index=0,content_block=dict(type="tool_use",id="read_1",name="read",input={}))
             +ev("content_block_delta",index=0,delta=dict(type="input_json_delta",partial_json=args[:6]))
             +ev("content_block_delta",index=0,delta=dict(type="input_json_delta",partial_json=args[6:]))
             +ev("content_block_stop",index=0))
        text=(ev("content_block_start",index=0,content_block=dict(type="text",text=""))
             +ev("content_block_delta",index=0,delta=dict(type="text_delta",text="回执确认"))
             +ev("content_block_stop",index=0))
        tool=start("msg_1")+block+finish("tool_use")
        self.reply(tool,start("msg_2")+text+finish("end_turn"))
        result=self.runjson()
        self.assertEqual(result["text"],"回执确认")
        self.assertEqual(result["usage"],dict(inputTokens=18,outputTokens=14))
        self.assertEqual(result["tool_calls"],["read"])
        path,row,auth=self.server.sent[-1]
        self.assertEqual(path,"/v1/messages")
        self.assertIsNone(auth)
        self.assertIn("DATA731",str(row["messages"][-1]))
        self.assertEqual(len(row["tools"]),9)
        for bad in (start("msg_3")+block,tool+ev("message_stop")):
            self.reply(bad)
            self.runcli("-p","probe",ok=False)
        self.assertEqual(len(self.server.sent),4)
    def test_partial_503_redirect_no_replay(self):
        for case in [(307,b"redirect"),(503,b"busy"),assistant()[:-16]]:
            self.reply(case)
            before=len(self.server.sent)
            self.runcli("-p","ping",ok=False)
            self.assertEqual(len(self.server.sent)-before,1)
        self.reply(lambda:(time.sleep(0.5),assistant())[1])
        self.assertIn("超时",self.runcli("-p","test","--timeout-ms","150",ok=False))
    @unittest.skipUnless(WIN,"Windows filesystem")
    def test_windows_directory_spellings(self):
        d=self.cwd/"WinCode"
        d.mkdir()
        (d/"Probe.txt").write_bytes(self.src.read_bytes())
        for name in ("./",".\\","WinCode/","WinCode\\"):
            with self.subTest(value=name):
                self.assertIn("WinCode" if name[0]=="." else "Probe.txt",self.invoke("ls",path=name))
        for path in ("WinCode//","WinCode//Probe.txt","WinCode/Probe.txt/","WinCode/../WinCode/Probe.txt"):
            self.assertNotIn("DATA731",self.invoke("read",file_path=path))
    @unittest.skipUnless(WIN,"Directory spelling also applies to credential ownership and scope")
    def test_windows_config_separator_and_session(self):
        original=str(self.home)
        for base in (original+"\\",original.replace("\\","/")+"/"):
            with self.subTest(base=base):
                self.env["XIAOK_CONFIG_DIR"]=base
                self.reply(assistant(),assistant())
                sid=self.runjson()["sessionId"]
                self.assertEqual(self.runjson("-c")["sessionId"],sid)
                self.assertIn(sid,self.runcli("sessions","list"))
        self.vault()
        self.assertTrue(json.loads(self.runcli("models","check","--json"))["credentialReady"])
    @unittest.skipUnless(WIN,"Windows catalogue")
    def test_windows_catalogue(self):
        self.reply(assistant())
        self.runjson("--full")
        names=[d["function"]["name"] for d in self.server.sent[0][1]["tools"]]
        self.assertEqual(len(names),len(set(names)))
        self.assertTrue({"read","edit","bash","ls","ask_user","grep","tool_search"}<=set(names))
        self.assertFalse(set(names)&{"web_fetch","web_search","lsp","mcp","skill","CUA","subagent","spawn_agent","install_skill"})
        print("Windows full",len(names),",".join(names))
        self.assertEqual(self.runcli("plugin","list").strip(),"[]")
        self.assertFalse((self.home/"plugins").exists())
    @unittest.skipUnless(WIN,"Windows filesystem")
    def test_windows_paths_aliases_and_policy(self):
        ok=self.src
        self.assertIn("DATA731",self.invoke("read",file_path=str(ok)))
        self.assertIn("DATA731",self.invoke("read",file_path=str(ok).replace("\\","/")))
        self.assertIn("DATA731",self.invoke("read",file_path=str(ok).lower()))
        for name in [ok.name+".",ok.name+" ",ok.name+"::$DATA",r"\\?\ "+str(ok),r"\\server\share\a",r"C:relative",r"NUL",r"..\outside.txt"]:
            self.assertNotIn("DATA731",self.invoke("read",file_path=name))
        d=self.cwd/"WinCode"
        d.mkdir()
        (d/"One.txt").write_bytes(ok.read_bytes())
        self.assertIn("DATA731",self.invoke("read",file_path=r"wincode\ONE.txt"))
        write(self.home/"settings.json",{"permissions":{"deny":["read(WinCode/One.txt)"]}})
        self.assertNotIn("DATA731",self.invoke("read",file_path=r"wincode\ONE.txt"))
        self.assertNotIn("DATA731",self.invoke("read",file_path=str(d/"One.txt")))
    @unittest.skipUnless(WIN,"Drive and ACL tests")
    def test_windows_profile_alias_and_acl(self):
        self.runcli("models","list")
        for tail in ("."," ","\\..\\.xiaok",":alternate"):
            self.env["XIAOK_CONFIG_DIR"]=str(self.home)+tail
            self.runcli("models","list",ok=False)
        self.env["XIAOK_CONFIG_DIR"]=str(self.home)
        other=self.root/"profile-link"
        cmd=Path(self.env["SYSTEMROOT"])/"System32"/"cmd.exe"
        subprocess.run([cmd,"/d","/c","mklink","/J","profile-link",str(self.profile)],cwd=self.root,check=True,capture_output=True)
        self.addCleanup(other.rmdir)
        self.env["XIAOK_CONFIG_DIR"]=str(other/".xiaok")
        self.runcli("models","list",ok=False)
        self.env["XIAOK_CONFIG_DIR"]=str(self.home)
        store,*_=self.vault()
        icacls=cmd.with_name("icacls.exe")
        self.runcli("models","check","--json")
        subprocess.run([icacls,store,"/grant","*S-1-1-0:R"],check=True,capture_output=True)
        self.runcli("models","check","--json",ok=False)
        subprocess.run([icacls,store,"/deny","*S-1-5-32-545:R"],check=True,capture_output=True)
        self.runcli("models","check","--json",ok=False)
        self.assertFalse(self.server.sent)
    def grant_readonly(self):
        exe=Path(self.env["SYSTEMROOT"])/"System32"/"icacls.exe"
        subprocess.run([exe,self.home,"/grant","*S-1-1-0:(OI)(CI)RX"],check=True,capture_output=True)
        subprocess.run([exe,self.config,"/grant","*S-1-1-0:RX"],check=True,capture_output=True)
        return exe
    @unittest.skipUnless(WIN,"Windows 2.0 metadata ACLs")
    def test_separate_public_metadata_private_state(self):
        acl=self.grant_readonly()
        before=self.config.read_bytes()
        self.assertEqual(json.loads(self.runcli("models","list","--json"))[0]["model"],"demo")
        self.reply(assistant(call("read",dict(file_path=self.src.name))),assistant(),assistant())
        sid=self.runjson()["sessionId"]
        self.assertIn("DATA731",self.server.sent[1][1]["messages"][-1]["content"])
        self.assertEqual(self.runjson("-c")["sessionId"],sid)
        self.assertEqual(before,self.config.read_bytes())
        saved=next(self.home.rglob(sid+".json"))
        # icacls text is localized. Assert on the DACL obtained from Win32,
        # including a positive control for the explicitly inherited grant.
        import ctypes as c
        security=c.WinDLL("advapi32",use_last_error=True)
        kernel=c.WinDLL("kernel32",use_last_error=True)
        def public(path):
            sd=c.c_void_p()
            text=c.c_wchar_p()
            try:
                code=security.GetNamedSecurityInfoW(c.c_wchar_p(str(path)),1,4,None,None,None,None,c.byref(sd))
                self.assertEqual(code,0)
                self.assertTrue(security.ConvertSecurityDescriptorToStringSecurityDescriptorW(sd,1,4,c.byref(text),None))
                return any(s in text.value for s in (";;;WD)",";;;S-1-1-0)"))
            finally:
                if text:kernel.LocalFree(c.cast(text,c.c_void_p))
                if sd:kernel.LocalFree(sd)
        self.assertTrue(public(self.home))
        for path in (self.home/"blood-sessions",saved.parent,saved):self.assertFalse(public(path))
        subprocess.run([acl,self.home/"blood-sessions","/grant","*S-1-1-0:R"],check=True,capture_output=True)
        self.runcli("sessions","view",sid,ok=False)
        self.runcli("-c","-p","test",ok=False)
        self.assertEqual(len(self.server.sent),3)
    @unittest.skipUnless(WIN,"Windows 2.0 metadata contains only references")
    def test_metadata_never_enables_shared_key_or_headers(self):
        acl=self.grant_readonly()
        self.assertIn("fast",self.runcli("models","list"))
        for k,v in [("apiKey",SECRET),("ApiKeY",SECRET),("headers",{"X-Other":SECRET})]:
            value=self.d|{"extra":{"nested":[{k:v}]}}
            write(self.config,value)
            self.runcli("models","list",ok=False)
            self.runcli("-p","secret",ok=False)
        self.d["providers"]["lab"]["apiKey"]=SECRET
        write(self.config,self.d)
        self.runcli("-p","secret",ok=False)
        del self.d["providers"]["lab"]["apiKey"]
        write(self.config,dict(schemaVersion=1,defaultModel="custom",models=dict(custom=dict(baseUrl=self.addr,model="v1"))))
        self.runcli("models","list",ok=False)
        write(self.config,self.d)
        subprocess.run([acl,self.home,"/grant","*S-1-1-0:W"],check=True,capture_output=True)
        self.runcli("models","list",ok=False)
        self.runcli("-p","unsafe",ok=False)
        self.assertFalse(self.server.sent)
    @unittest.skipUnless(WIN,"Windows protected store and ACL drift")
    def test_metadata_shared_read_does_not_weaken_credential_store(self):
        path,uid,row=self.vault()
        acl=self.grant_readonly()
        check=("models","check","-m","fast","--json")
        self.assertTrue(json.loads(self.runcli(*check))["credentialReady"])
        path.write_bytes(raw(dict(version=1,backend="file",entries={})))
        self.runcli(*check,ok=False)
        write(path,dict(version=1,backend="file",entries={uid:json.dumps(row)}))
        self.assertTrue(json.loads(self.runcli(*check))["credentialReady"])
        subprocess.run([acl,path,"/grant","*S-1-1-0:R"],check=True,capture_output=True)
        self.runcli(*check,ok=False)
        self.assertIn("fast",self.runcli("models","list"))
        self.assertFalse(self.server.sent)
    @unittest.skipUnless(WIN,"Windows profile change between POSTs")
    def test_configuration_acl_drift_blocks_next_request(self):
        acl=self.grant_readonly()
        def change():
            subprocess.run([acl,self.config,"/grant","*S-1-1-0:W"],check=True,capture_output=True)
            return assistant(call("read",dict(file_path=self.src.name)))
        self.reply(change,assistant())
        self.assertIn("配置",self.runcli("-p","read",ok=False))
        self.assertEqual(len(self.server.sent),1)
    @unittest.skipUnless(WIN,"Real NTFS name checks")
    def test_windows_session_scan(self):
        self.reply(assistant(),assistant())
        ids=[self.runjson()["sessionId"] for _ in range(2)]
        listing=self.runcli("sessions","list")
        for sid in ids:self.assertIn(sid,listing)
        p=next(self.home.rglob(ids[0]+".json"))
        extra=p.with_name(ids[1]+"-extra.json")
        extra.write_bytes(b"bad")
        self.assertIn(ids[0],self.runcli("sessions","list"))
        other=p.with_name("11111111-1111-4111-a111-111111111111.json")
        os.link(p,other)
        self.runcli("sessions","list",ok=False)
        self.runcli("sessions","view",ids[0],ok=False)
    @unittest.skipUnless(WIN,"Windows filesystem")
    def test_windows_junction_shared_store(self):
        file,*_=self.vault()
        link=self.cwd/"junction"
        cmd=Path(self.env["SYSTEMROOT"])/"System32"/"cmd.exe"
        subprocess.run([str(cmd),"/d","/c","mklink","/J","junction",".."],cwd=self.cwd,check=True,capture_output=True)
        self.addCleanup(link.rmdir)
        (self.root/"outside.txt").write_bytes(b"INACCESSIBLE-962")
        original=self.d["providers"]["lab"]["baseUrl"]
        self.d["providers"]["lab"]["baseUrl"]=self.addr
        refs=self.d.pop("$xiaokCredentials")
        write(self.config,self.d)
        self.assertNotIn("INACCESSIBLE",self.invoke("read",file_path="junction/outside.txt"))
        self.d["providers"]["lab"]["baseUrl"]=original
        self.d["$xiaokCredentials"]=refs
        write(self.config,self.d)
        exe=cmd.with_name("icacls.exe")
        subprocess.run([str(exe),str(file),"/grant","*S-1-1-0:R"],capture_output=True,check=True)
        self.runcli("models","check","--json",ok=False)
