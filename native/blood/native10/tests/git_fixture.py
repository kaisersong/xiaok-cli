"""Build fixtures with Git. The extracted Windows test uses no Git executable."""
import os,pathlib,tempfile,subprocess,zipfile,sys
Path=pathlib.Path
def create(dest):
    with tempfile.TemporaryDirectory() as tmp:
        root=Path(tmp)
        env=dict(PATH=os.environ["PATH"],HOME=tmp,GIT_CONFIG_NOSYSTEM="1",
                 GIT_CONFIG_GLOBAL=os.devnull,GIT_TERMINAL_PROMPT="0",
                 GIT_AUTHOR_NAME="Fixture",GIT_AUTHOR_EMAIL="fixture@example.invalid",
                 GIT_COMMITTER_NAME="Fixture",GIT_COMMITTER_EMAIL="fixture@example.invalid",
                 GIT_AUTHOR_DATE="2026-01-01T00:00:00Z",GIT_COMMITTER_DATE="2026-01-01T00:00:00Z")
        def git(*args):
            return subprocess.check_output(["git",*args],cwd=root,env=env,stderr=subprocess.PIPE)
        git("init","--initial-branch=main")
        (root/"safe.txt").write_bytes(b"initial\n")
        (root/"api-token.txt").write_bytes(b"DO_NOT_DISCLOSE\n")
        (root/".env").write_bytes(b"DO_NOT_DISCLOSE\n")
        (root/".gitignore").write_bytes(b"out.log\n")
        (root/"源码").mkdir()
        (root/"源码"/"示例.txt").write_bytes(b"hello\n")
        git("add",".");git("commit","-m","example project");git("gc","--prune=now")
        git("config","core.fsmonitor","cmd.exe /c echo trap>hook-trip.txt")
        git("config","diff.external","cmd.exe /c echo trap>diff-trip.txt")
        git("config","--unset","core.fsmonitor")
        (root/"safe.txt").write_bytes(b"staged-line\n")
        (root/"api-token.txt").write_bytes(b"DO_NOT_DISCLOSE_B\n")
        git("add","safe.txt","api-token.txt")
        (root/"safe.txt").write_bytes(b"unstaged-line\n")
        (root/"源码"/"示例.txt").write_bytes(b"changed-inline\n")
        (root/"out.log").write_bytes(b"ignored\n")
        (root/".env").write_bytes(b"DO_NOT_DISCLOSE_C\n")
        (root/"new.txt").write_bytes(b"untracked\n")
        git("config","core.fsmonitor","cmd.exe /c echo trap>hook-trip.txt")
        with zipfile.ZipFile(dest,"w") as z:
            z.writestr(zipfile.ZipInfo(".git/refs/heads/"),b"")
            for p in sorted(root.rglob("*")):
                name=p.relative_to(root).as_posix()
                if p.is_file() and not name.startswith((".git/hooks/",".git/logs/")):
                    z.writestr(zipfile.ZipInfo(name),p.read_bytes())
if __name__=="__main__": create(sys.argv[1])
