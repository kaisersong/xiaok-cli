"""Black-box guard for the direct Windows test observer. Never approves."""
import json, unittest
from approval_display import displayed
import test_console as con
from test_portable import App, WIN, call, assistant

class Capture(unittest.TestCase):
    def test_only_unambiguous_compact_json(self):
        def menu(value):
            return ("需要权限 · write\r\n拟修改 · demo\r\n完整参数\r\n"+value+
                    "\r\n始终允许仅限同名工具及上述完整参数。\r\n  1. 允许一次\r\n❯ 5. 拒绝\r\n↑↓ 选择，Enter 确认，Esc 拒绝").encode()
        data='{"file_path":"demo.py","content":"abc   \\n\\t"}'
        self.assertEqual(displayed(menu(data),"write"),json.loads(data))
        for bad in [data[:-1],data+"{}",data.replace("abc","a\r\n\x1b[39;140Ha"),
                    data.replace("abc","a\x1b[1Cb"),data.replace("abc","a\r\nb"),
                    data.replace("abc","\ufffd"),'{"file_path":"a","file_path":"b"}',
                    '[]','{"content":NaN}',data+"\r\n完整参数\r\n"+data]:
            with self.subTest(text=bad),self.assertRaises(ValueError):displayed(menu(bad),"write")
        for invalid in [menu(data).replace(b"5.",b"6."),menu(data).replace(b"write",b"edit"),
                        menu(data).replace("Esc 拒绝".encode(),b""),
                        menu(data).replace(b"abc",b"\xff")]:
            with self.assertRaises(ValueError):displayed(invalid,"write")

@unittest.skipUnless(WIN,"requires test console and loopback")
class CaptureWindows(App):
    open_terminal=con.Console.open_terminal
    until_receipt=con.Console.until_receipt
    def waitfor(self,marker,timeout=12):
        return con.Console.waitfor(self,marker,timeout)
    def test_long_write_signals(self):
        import time,queue
        self.console_args=("--capture",)
        self.open_terminal()
        goal="demo.py"
        line='        self.assertEqual(Version(1, 2, 3, prerelease=b"rc1", build=b"other").prerelease, "rc1")\n'
        for i,k in enumerate((3,5,6,7,9,11,20,26,49)):
            for typ in range(2):
                tag="wrap"+str(i)+str(typ)
                args=dict(file_path=goal,content="import unittest\nclass T(unittest.TestCase):\n    def test_case(self):\n"+line*k+(('\n        # 版本归一化 😀\n'+line)*4 if typ else "")+"# "+tag+"\n")
                self.reply(assistant(call("write",args,tag)),assistant(text="核实结束"))
                self.send("请写 "+tag+"\r")
                end=time.monotonic()+10
                while "Esc 拒绝".encode() not in self.buf and time.monotonic()<end:
                    try:chunk=self.q.get(timeout=.25)
                    except queue.Empty:continue
                    self.assertIsNotNone(chunk)
                    self.buf+=chunk
                raw=self.buf
                self.buf=b""
                self.send("5")
                self.assertIn("Denied",self.until_receipt())
                self.assertFalse((self.cwd/goal).exists())
                self.assertEqual(displayed(raw,"write"),args,tag)
        print("exact 18, denied 18, files created 0",flush=True)

if __name__=="__main__":unittest.main(verbosity=2)
