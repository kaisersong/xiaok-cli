from test_portable import App, WIN, EXE, Path, os, unittest, subprocess, PIDS
import hashlib,zipfile
class GitView(App):
    def setUp(self):
        super().setUp()
        with zipfile.ZipFile(Path(__file__).with_name("fixture.zip")) as f:f.extractall(self.cwd)
    def test_user_review(self):
        def snapshot():
            return {p:hashlib.sha256(p.read_bytes()).hexdigest() for p in self.cwd.rglob("*") if p.is_file()}
        before=snapshot()
        summary=self.runcli("review")
        self.assertIn("safe.txt",summary)
        self.assertIn("new.txt",summary)
        self.assertIn("示例.txt",summary)
        self.assertNotIn("out.log",summary)
        self.assertNotIn("api-token.txt",summary)
        a=self.runcli("review","--staged")
        b=self.runcli("review","--unstaged")
        self.assertIn("+staged-line",a)
        self.assertNotIn("+unstaged-line",a)
        self.assertIn("-staged-line",b)
        self.assertIn("+unstaged-line",b)
        self.assertIn("+changed-inline",b)
        self.assertNotIn("DO_NOT_DISCLOSE",a+b)
        self.assertEqual(before,snapshot())
        self.assertFalse(self.server.sent)
    def test_refuse_linked_gitdir(self):
        old=self.root/"outside"
        folder=self.cwd/".git"
        folder.rename(old)
        folder.write_text("gitdir: "+str(old),encoding="utf8")
        self.runcli("review",ok=False)
        folder.unlink()
        cmd=Path(self.env["SYSTEMROOT"])/"System32"/"cmd.exe"
        subprocess.run([cmd,"/d","/c","mklink","/J",".git","..\\outside"],cwd=self.cwd,check=True,capture_output=True)
        self.addCleanup(folder.rmdir)
        self.runcli("review",ok=False)
        self.assertFalse(self.server.sent)
    def test_restriction_before_review(self):
        (self.home/"settings.json").write_bytes(b'{"permissions":{"deny":["read(safe.txt)"]}}')
        result=self.runcli("review","--patch",ok=False)
        self.assertIn("拒绝",result)
        self.assertNotIn("unstaged-line",result)
if __name__=="__main__":
    try:unittest.main(verbosity=2)
    finally:print("reaped",len(PIDS),"application processes",sorted(PIDS))
