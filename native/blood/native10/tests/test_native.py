"""Opt-in Windows host tests. Never run native projects by default.

This module observes only xiaok's ephemeral application containers, verifies
that all are gone and never deletes profiles. Use on an idle, authorized host.
"""
import json
import os
import re
import subprocess
import threading
import time
import unittest
from pathlib import Path

import test_console as con
from test_portable import App, WIN, assistant, call, write

if WIN:
    import ctypes as c
    import winreg
    from ctypes import wintypes as w

PATTERN=re.compile(r"xiaok\.build\.[a-f0-9]{32}",re.I)
ROOT=r"Software\Classes\Local Settings\Software\Microsoft\Windows\CurrentVersion\AppContainer"
def sid_for(name):
    assert PATTERN.fullmatch(name)
    sid=c.c_void_p()
    string=w.LPWSTR()
    dll=c.WinDLL("userenv",winmode=0x800)
    adv=c.WinDLL("advapi32",winmode=0x800)
    kernel=c.WinDLL("kernel32",winmode=0x800)
    try:
        if dll.DeriveAppContainerSidFromAppContainerName(w.LPCWSTR(name),c.byref(sid)):
            raise OSError("derive")
        if not adv.ConvertSidToStringSidW(sid,c.byref(string)):raise OSError("convert")
        return string.value
    finally:
        if string:kernel.LocalFree(string)
        if sid:adv.FreeSid(sid)
def key_present(path):
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER,path,0,winreg.KEY_READ):return True
    except FileNotFoundError:return False
def residue(name):
    sid=sid_for(name)
    return {
        "folder":(Path(os.environ["LOCALAPPDATA"])/"Packages"/name).exists(),
        "mapping":key_present(ROOT+"\\Mappings\\"+sid),
        "storage":any(key_present(ROOT+"\\Storage\\"+key) for key in (name,sid)),
    }
def monitored():
    root=Path(os.environ["LOCALAPPDATA"])/"Packages"
    return {p.name.lower() for p in root.glob("xiaok.build.????????????????????????????????") if PATTERN.fullmatch(p.name)}

@unittest.skipUnless(WIN and os.getenv("XK10_TEST_NATIVE")=="explicit-isolated-test",
                     "requires explicit Windows profile-test consent and a temporary toolchain")
class Native(App):
    open_terminal=con.Console.open_terminal
    until_receipt=con.Console.until_receipt
    def waitfor(self,marker,timeout=12):
        return con.Console.waitfor(self,marker,timeout)
    def setUp(self):
        super().setUp()
        self.env.update(XIAOK_BUILD_TOOLS=os.environ["XK10_TOOLCHAIN"],TEMP=str(self.root),TMP=str(self.root))
        self.console_args=("--native",)
        self.expected=0
        self.seen=set()
        self.stop=threading.Event()
        self.created=threading.Event()
        self.errors=[]
        start=monitored()
        def audit():
            try:
                while not self.stop.is_set():
                    for name in monitored()-start-self.seen:
                        self.seen.add(name)
                        # This private test ledger enables a second, separate
                        # process to verify the same names after the CLI exits.
                        with Path(os.environ["XK10_TEST_RECORD"]).open("a",encoding="utf-8") as f:
                            print(name,file=f,flush=True)
                        self.created.set()
                    self.stop.wait(.005)
            except Exception as error:self.errors.append(type(error).__name__)
        self.worker=threading.Thread(target=audit,daemon=True)
        self.worker.start()
        self.addCleanup(self.verify)
    def verify(self):
        self.stop.set()
        self.worker.join(3)
        self.assertFalse(self.worker.is_alive())
        self.assertFalse(self.errors)
        statuses=[residue(n)for n in self.seen]
        print("profiles",len(statuses),"expected",self.expected,
              "residue",sum(any(r.values()) for r in statuses),flush=True)
        self.assertFalse(any(any(r.values()) for r in statuses))
        self.assertEqual(len(self.seen),self.expected)
        self.assertFalse(list(self.root.glob("xk-snapshot-*")))
    def proposal(self,tool,**params):
        prior=len(self.seen)
        self.reply(assistant(call(tool,params,"call"+str(len(self.server.sent)))),assistant(text="核实结束"))
        self.send("请执行这一步\r")
        menu=self.waitfor("Esc 拒绝",85)
        for label in ("AppContainer","registryRead","禁网络","仅本次","完整命令及参数",params["command"],"1. 允许一次","5. 拒绝"):
            self.assertIn(label,menu)
        self.assertNotIn("始终允许",menu)
        self.assertNotIn("WASI",menu)
        self.assertEqual(len(self.seen),prior)
    def test_default_refuses_before_approval(self):
        self.console_args=()
        self.open_terminal()
        self.reply(assistant(call("bash",dict(command="python3 -m unittest"))),assistant(text="核实结束"))
        self.send("执行测试\r")
        t=self.waitfor("核实结束",10)
        self.assertNotIn("需要权限",t)
        self.assertIn("--windows-native-build",self.server.sent[-1][1]["messages"][-1]["content"])
    def test_approval_then_modified_or_denied(self):
        con.Console.test_command_freshness(self)
    def test_yolo_cannot_bypass(self):
        self.console_args=("--native-yolo",)
        write(self.home/"settings.json",{"permissions":{"allow":["bash(python3 -m unittest)"]}})
        self.open_terminal()
        self.proposal("bash",command="python3 -m unittest")
        self.send("5")
        self.assertIn("Denied",self.until_receipt())
    def test_auto_requires_approval_for_each_execution(self):
        self.console_args=("--native-auto",)
        (self.cwd/"test_pass.py").write_text("import unittest\nclass T(unittest.TestCase):\n def test_ok(self):pass\n")
        self.open_terminal()
        for k in range(2):
            self.proposal("bash",command="python3 -m unittest")
            self.expected+=1
            self.send("1")
            self.assertIn("Ran 1 test",self.until_receipt())
            self.assertEqual(len(self.seen),k+1)
            self.assertTrue(all(not any(residue(n).values()) for n in self.seen))
    def test_local_request_also_needs_consent(self):
        self.open_terminal()
        self.send("!python3 -m unittest\r")
        menu=self.waitfor("Esc 拒绝",20)
        self.assertIn("registryRead",menu)
        self.assertNotIn("始终允许",menu)
        self.send("5")
        self.waitfor("已拒绝")
        self.assertFalse(self.server.sent)
    def test_confirmed_local_command_grants_only_one_run(self):
        self.expected=1
        (self.cwd/"test_local.py").write_text("import unittest\nclass T(unittest.TestCase):\n def test_direct(self):pass\n")
        self.open_terminal()
        for choice in ("1","5"):
            self.send("!python3 -m unittest\r")
            menu=self.waitfor("Esc 拒绝",20)
            self.assertIn("registryRead",menu)
            self.assertIn("1. 允许一次",menu)
            self.assertNotIn("始终允许",menu)
            self.send(choice)
            self.waitfor("Ran 1 test" if choice=="1" else "已拒绝",12)
            self.assertEqual(len(self.seen),1)
            self.assertTrue(all(not any(residue(n).values()) for n in self.seen))
        self.assertFalse(self.server.sent)
    def test_unittest_private_copy_and_network(self):
        self.expected=1
        con.Console.test_project_tests(self)
    def test_timeout(self):
        self.expected=1
        con.Console.test_project_timeout(self)
    def start_worker(self):
        self.native_cancel_guard=True
        (self.cwd/"test_loop.py").write_text("while True:pass")
        self.open_terminal()
        self.proposal("bash",command="python3 test_loop.py",timeout_ms=10000)
        self.expected=1
        self.send("1")
        self.assertTrue(self.created.wait(8))
        time.sleep(.3)
    def cancelled(self,key):
        self.send(key)
        self.waitfor("已取消",4)
        self.assertTrue(all(not any(residue(n).values()) for n in self.seen))
        self.send("/tools\r")
        self.waitfor("tool_search",4)
        self.assertEqual(len(self.server.sent),1)
    def test_cancel_running(self):
        self.start_worker()
        self.cancelled("\x1b")
    def test_disable_esc_still_honors_ctrl_c(self):
        self.env["XIAOK_NO_ESC_INTERRUPT"]="1"
        self.start_worker()
        self.send("\x1b")
        time.sleep(.25)
        self.assertTrue(any(residue(n)["mapping"] for n in self.seen))
        self.cancelled("\x03")
    def test_arrow_does_not_cancel(self):
        self.start_worker()
        self.send("\x1b[C")
        time.sleep(.25)
        self.assertTrue(any(residue(n)["mapping"] for n in self.seen))
        self.cancelled("\x03")
    def test_paste_does_not_cancel(self):
        self.start_worker()
        self.send("\x1b[200~")
        self.send("\x1b")
        time.sleep(.25)
        self.assertTrue(any(residue(n)["mapping"] for n in self.seen))
        self.send("\x1b[201~")
        self.cancelled("\x03")
    def test_window_close(self):
        self.console_args=("--native-close",)
        self.start_worker()
        self.proc.stdin.close()
        self.proc.wait(timeout=9)
        self.assertTrue(all(not any(residue(n).values()) for n in self.seen))
    def test_nonzero_child_exit(self):
        (self.cwd/"test_exit.py").write_text("raise SystemExit(27)")
        self.open_terminal()
        self.proposal("bash",command="python3 test_exit.py")
        self.expected=1
        self.send("1")
        self.assertIn("Exit code: 27",self.until_receipt())
    def test_lpac_and_read_only_engine(self):
        # Only this synthetic outside file grants the All Application Packages
        # group read access. An LPAC must still be unable to read the file.
        witness=self.root/"shared-witness.txt"
        witness.write_text("no personal data")
        acl=Path(self.env["SYSTEMROOT"])/"System32"/"icacls.exe"
        subprocess.run([str(acl),str(witness),"/grant","*S-1-15-2-1:R"],check=True,capture_output=True)
        self.assertTrue(witness.is_file())
        code=("import os,sys,unittest\n"
              "class T(unittest.TestCase):\n"
              " def test_blocked(self):\n"
              "  with self.assertRaises(OSError):open("+repr(str(witness))+",'rb')\n"
              "  with self.assertRaises(OSError):open(os.path.join(os.path.dirname(sys.executable),'added.txt'),'wb')\n")
        (self.cwd/"test_access.py").write_text(code,encoding="utf-8")
        self.open_terminal()
        self.proposal("bash",command="python3 -m unittest")
        self.expected=1
        self.send("1")
        result=self.until_receipt()
        self.assertIn("Ran 1 test",result)
        self.assertIn("OK",result)
    @unittest.skipUnless(os.getenv("XK10_TEST_GO"),"requires the official Go kit")
    def test_go_build_and_test(self):
        self.env["XIAOK_BUILD_TOOLS"]=os.environ["XK10_TEST_GO"]
        (self.cwd/"go.mod").write_bytes(b"module example.invalid/sample\n\ngo 1.27\n")
        (self.cwd/"sample.go").write_bytes(b"package sample\nfunc Sum(a,b int) int {return a+b}\n")
        test=("package sample\nimport (\"os\";\"testing\")\nfunc TestIsolated(t *testing.T){\n"
              "if Sum(1,2)!=3||os.Getenv(\"XIAOK_CONFIG_DIR\")!=\"\"||os.Getenv(\"GOPROXY\")!=\"off\"{t.Fatal(\"env\")}\n"
              "if err:=os.WriteFile(\"generated.txt\",[]byte(\"copy\"),0600);err!=nil{t.Fatal(err)}}\n")
        (self.cwd/"sample_test.go").write_text(test)
        self.open_terminal()
        for cmd in ("go test ./...","go build ./..."):
            self.proposal("bash",command=cmd,timeout_ms=150000)
            self.expected+=1
            self.send("1")
            result=self.until_receipt()
            self.assertNotIn("Tool error",result)
            if cmd.startswith("go test"):
                self.assertIn("example.invalid/sample",result)
                self.assertIn("ok",result)
            self.assertFalse((self.cwd/"generated.txt").exists())

if __name__=="__main__":
    unittest.main(verbosity=2)
