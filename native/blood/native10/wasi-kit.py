#!/usr/bin/env python3
"""Optional offline Python project tools for the Windows CLI. Build time only."""
import argparse
import hashlib
import io
import os
from pathlib import Path
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "bin"
VERSION = "2.1.0"
ASSETS = {
    "python": ("https://github.com/brettcannon/cpython-wasi-build/releases/download/v3.15.3/python-3.15.3-wasi_sdk-33.zip",
               "5c16423350e8ea3fc91d197ba17a3bff79e3ff17e4378c8e47f8f69be277ae09"),
    "x64": ("https://github.com/bytecodealliance/wasmtime/releases/download/v52.0.1/wasmtime-v52.0.1-x86_64-windows.zip",
            "7dd398f6c5347d5f0b421fb13c3805ee0e1c08198d2fc499cdcedb539bb986c6"),
    "arm64": ("https://github.com/bytecodealliance/wasmtime/releases/download/v52.0.1/wasmtime-v52.0.1-aarch64-windows.zip",
              "2a31607a3a91fb50c6a3d33b1a0307d1c1a4dee03ecc6f943914e08db0d05c0e"),
}
def sha(data):
    return hashlib.sha256(data).hexdigest()

def archive(key, temp, offline):
    url, expected = ASSETS[key]
    name = url.rsplit("/",1)[-1]
    path = (offline or temp) / name
    if not offline:
        subprocess.run(["/usr/bin/curl","-q","-fsSL","--max-time","400","--max-filesize","100000000",
                        "--proto","=https","--proto-redir","=https",url,"-o",path],check=True)
    raw = path.read_bytes()
    if sha(raw) != expected:
        raise ValueError("unexpected SHA256 for "+name)
    return zipfile.ZipFile(io.BytesIO(raw))

def python_lib(src):
    base = "lib/python3.15/"
    buf = io.BytesIO()
    with zipfile.ZipFile(buf,"w") as out:
        for name in sorted(src.namelist()):
            if not name.startswith(base) or not name.endswith(".py"):
                continue
            info = zipfile.ZipInfo(name[len(base):],date_time=src.getinfo(name).date_time)
            info.create_system = 3
            info.external_attr = 0o100644<<16
            out.writestr(info,src.read(name))
    return buf.getvalue()

def build(offline):
    OUT.mkdir(exist_ok=True)
    runner = (ROOT/"native10/windows/runner.c").read_text()
    with tempfile.TemporaryDirectory(dir=OUT,prefix=".wasi-") as staging:
        temp = Path(staging)
        with archive("python",temp,offline) as py:
            kit = {"wasi/python.wasm":py.read("python.wasm"),
                   "wasi/python315.zip":python_lib(py),
                   "licenses/CPython.txt":py.read("LICENSE")}
        for arch in ("x64","arm64"):
            with archive(arch,temp,offline) as exe:
                base = ASSETS[arch][0].rsplit("/",1)[-1][:-4] + "/"
                kit["wasi/wasmtime.exe"] = exe.read(base+"wasmtime.exe")
                kit["licenses/Wasmtime.txt"] = exe.read(base+"LICENSE")
            kit["README.md"] = (ROOT/"native10/WASI.md").read_bytes()
            path = temp/f"xiaok-blood-{VERSION}-python-wasi-windows-{arch}.zip"
            with zipfile.ZipFile(path,"x") as out:
                for name,data in sorted(kit.items()):
                    if name.startswith("wasi/") and '"'+sha(data)+'"' not in runner:
                        raise ValueError("CLI does not pin "+name)
                    entry = zipfile.ZipInfo(name,date_time=(2026,12,22,22,0,0))
                    entry.create_system = 3
                    entry.external_attr = (0o100755 if name.endswith(".exe") else 0o100644)<<16
                    out.writestr(entry,data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
            with zipfile.ZipFile(path) as out:
                if out.testzip() or any(out.read(n)!=data for n,data in kit.items()):
                    raise ValueError("packaging changed kit")
            print(sha(path.read_bytes()),path.name,path.stat().st_size,flush=True)
            path.replace(OUT/path.name)

if __name__ == "__main__":
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--offline",type=Path,help="directory containing the three original ZIPs")
    build(parser.parse_args().offline)
