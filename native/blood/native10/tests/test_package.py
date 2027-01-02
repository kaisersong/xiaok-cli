"""Check real extracted executables. Artifacts are never inferred from source."""
import hashlib,os,pathlib,re,struct,subprocess,sys,unittest,zipfile
ROOT=pathlib.Path(__file__).resolve().parents[2]
class Build(unittest.TestCase):
    def test_target_architectures_system_imports_and_single_exe(self):
        for arch,cpu in [("x64",0x8664),("arm64",0xaa64)]:
            with self.subTest(arch=arch):
                exe=ROOT/"bin"/("windows-"+arch)/"xiaok.exe"
                binary=exe.read_bytes()
                self.assertEqual(binary[:2],b"MZ")
                pe=struct.unpack_from("<I",binary,60)[0]
                self.assertEqual(binary[pe:pe+4],b"PE\0\0")
                self.assertEqual(struct.unpack_from("<H",binary,pe+4)[0],cpu)
                self.assertEqual(struct.unpack_from("<H",binary,pe+24+68)[0],3)
                out=subprocess.check_output([os.getenv("XK10_READOBJ","llvm-readobj"),"--coff-imports",exe],text=True)
                names={x.lower() for x in re.findall("Name: ([^\\s]+)",out)}
                self.assertIn("kernel32.dll",names)
                allowed={"kernel32.dll","advapi32.dll","ws2_32.dll","crypt32.dll","bcrypt.dll",
                  "secur32.dll","userenv.dll","normaliz.dll","iphlpapi.dll","ntdll.dll","shell32.dll",
                  "user32.dll","ole32.dll","wldap32.dll","ucrtbase.dll","dnsapi.dll"}
                self.assertFalse([x for x in names if x not in allowed and not x.startswith("api-ms-win-")],names)
                archive=ROOT/"bin"/("xiaok-blood-2.1.0-windows-"+arch+".zip")
                with zipfile.ZipFile(archive) as z:
                    self.assertIsNone(z.testzip())
                    self.assertEqual([x for x in z.namelist() if x.lower().endswith((".exe",".dll",".bat",".cmd",".ps1",".js",".py"))],["xiaok.exe"])
                    self.assertEqual(z.read("xiaok.exe"),binary)
                print(arch,sorted(names),len(binary),hashlib.sha256(binary).hexdigest())
if __name__=="__main__":unittest.main(verbosity=2)
