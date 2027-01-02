from test_portable_base import *

class Profiles:
    def test_version_help_path_empty(self):
        self.assertEqual(VERSION,self.runcli("--version").strip())
        self.assertIn("精简",self.runcli("-h"))
        self.assertIn("初始工具 9",self.runcli(stdin=b"/tools\n/exit\n"))
        self.assertFalse(self.server.sent)
    def test_native_build_switch_never_works_in_pipes(self):
        opt="--windows-native-build"
        self.assertEqual(opt in self.runcli("--help"),WIN)
        for args in ((opt,),("chat",opt,opt),(opt,"-p","verify"),("--plan",opt),
                     (opt,"--dry-run"),("sessions","list",opt),("models","check",opt)):
            self.runcli(*args,ok=False,stdin=b"1\r\n")
        self.assertFalse(self.server.sent)
        self.assertEqual(list(self.home.iterdir()),[self.config])
    def test_localhost_catalog_and_real_loopback(self):
        lab=self.d["providers"]["lab"]
        lab["baseUrl"]=self.addr.replace("127.0.0.1","localhost")
        write(self.config,self.d)
        before=self.config.read_bytes()
        self.assertEqual(json.loads(self.runcli("models","list","--json")),[dict(
            id="fast",model="demo",provider="lab",protocol="openai_legacy",selected=True)])
        self.assertFalse(json.loads(self.runcli("models","check","--json"))["credentialReady"])
        self.assertFalse(self.server.sent)
        self.reply(assistant())
        self.runjson()
        self.assertEqual(len(self.server.sent),1)
        self.assertEqual((self.server.sent[0][0],self.server.sent[0][2]),("/v1/chat/completions",None))
        self.assertEqual(self.config.read_bytes(),before)
    def test_explicit_private_lan_catalog_never_posts(self):
        lab=self.d["providers"]["lab"]
        for addr in ("10.1.2.3","172.16.2.4","172.31.0.1","192.168.20.9"):
            lab["baseUrl"]="http://"+addr+":8080/v1"
            write(self.config,self.d)
            listing=self.runcli("models","list","--json")
            self.assertNotIn(addr,listing)
            row,=json.loads(listing)
            self.assertEqual(row["id"],"fast")
            self.assertEqual(row["blockedReason"],"lan_http")
            self.assertIn("局域网 HTTP",self.runcli("models","list"))
            for args in [[],["--allow-tailnet-http"]]:
                msg=self.runcli("models","check",*args,ok=False)
                self.assertIn("局域网 HTTP",msg)
                self.assertIn("HTTPS",msg)
                self.assertNotIn(addr,msg)
                self.assertNotIn("--allow-tailnet-http",msg)
        self.assertFalse((self.home/"credentials").exists())
        self.assertFalse((self.home/"blood-sessions").exists())
    def test_localhost_credential_and_malformed_hosts(self):
        lab=self.d["providers"]["lab"]
        local=self.addr.replace("127.0.0.1","localhost")
        for url in ("http://localhost/v1","http://localhost.:9876/v1","http://localhost.example:80",
                    "http://localhost:8080@remote.invalid/v1","http://localhost:0/v1","http://localhost:65536",
                    "http://localhost:088/v1","http://localhost:80/../v1","http://localhost:80/x?y",
                    "http://127.1:8080","http://10.00.1.2:80/","http://172.15.255.255:440",
                    "http://172.32.0.1:7001","http://192.169.0.1:7001","http://10.1.1.256:80",
                    "http://192.168.1.12","http://10.0.0.3:80@loopback/v1","http://10.0.0.4:80/v1?x"):
            lab["baseUrl"]=url
            write(self.config,self.d)
            self.assertEqual(json.loads(self.runcli("models","list","--json")),[],url)
            self.runcli("models","check",ok=False)
        lab["baseUrl"]=local
        for extra in ({"apiKey":SECRET},{"headers":{"X-Token":SECRET}}):
            self.d["providers"]["lab"]=lab|extra
            write(self.config,self.d)
            self.runcli("models","check",ok=False)
            self.runcli("--allow-tailnet-http","-p","probe",ok=False)
        self.d["providers"]["lab"]=lab
        self.d["$xiaokCredentials"]=dict(version=1,entries=[dict(
            path=["providers","lab","apiKey"],ref="xiaok-secret:v1:"+str(uuid.uuid4()))])
        write(self.config,self.d)
        self.runcli("models","check",ok=False)
        self.runcli("-p","probe",ok=False)
        self.assertFalse(self.server.sent)
        self.assertFalse((self.home/"credentials").exists())
    def test_referenced_loopback_reports_precise_status_without_secrets(self):
        # Same model and endpoint, different provider and secret scope.
        ref="xiaok-secret:v1:"+str(uuid.uuid4())
        self.d["$xiaokCredentials"]=dict(version=1,entries=[dict(path=["providers","lab","apiKey"],ref=ref)])
        self.d["providers"]["lab2"]=dict(self.d["providers"]["lab"])
        self.d["models"]["alternate"]=dict(provider="lab2",model="demo")
        self.d["models"]["alias"]=dict(provider="lab",model="demo")
        for addr in (self.addr,self.addr.replace("127.0.0.1","localhost")):
            self.d["providers"]["lab"]["baseUrl"]=addr
            write(self.config,self.d)
            before=self.config.read_bytes()
            listing=self.runcli("models","list","--json")
            rows={r["id"]:r for r in json.loads(listing)}
            self.assertEqual(set(rows),{"alternate","alias","fast"})
            for id_ in ("fast","alias"):
                self.assertEqual(rows[id_].get("blockedReason"),"loopback_http_credential")
            self.assertNotIn("blockedReason",rows["alternate"])
            text=self.runcli("models","list")
            self.assertEqual(text.count("回环 HTTP"),2)
            self.assertTrue(rows["fast"]["selected"])
            for args in (("models","check"),("models","check","-m","alias","--allow-tailnet-http"),
                         ("-p","check"),("--allow-tailnet-http","-m","fast","-p","check"),()):
                msg=self.runcli(*args,ok=False)
                self.assertIn("回环 HTTP",msg)
                self.assertIn("HTTPS",msg)
                self.assertNotIn("--allow-tailnet-http",msg)
                for value in (addr,ref,ref.split(":")[-1]):
                    self.assertNotIn(value,msg+text+listing)
            self.assertFalse(json.loads(self.runcli("models","check","-m","alternate","--json"))["credentialReady"])
            self.assertFalse(self.server.sent)
            self.assertEqual(list(self.home.iterdir()),[self.config])
            self.assertEqual(self.config.read_bytes(),before)
