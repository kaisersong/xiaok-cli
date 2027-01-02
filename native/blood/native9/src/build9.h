/* OS adapter for the profiles selected in build9.blood. No PATH probing or
 * fallback to a shell. All variable build paths are literal sandbox params. */
#ifndef XK_BUILD9_H
#define XK_BUILD9_H
#include "snapshot9.h"
#define CLT9 "/Library/Developer/CommandLineTools"
#define BIN9 CLT9 "/usr/bin/"
#define SDK9 CLT9 "/SDKs/MacOSX.sdk"
enum { MAKE9=10, GO9, RUST9, BUN9, PYTHON9 };

struct build9 {
    char executable[PATH_MAX],root[PATH_MAX],identity[PATH_MAX+160];
    char *argv[28],*env[48];
    char vars[20][PATH_MAX+64],profile[4096];
    size_t used;
    const char *failure; /* Stage only. Never part of the approval or command. */
};

static int tool9(CC_SHA256_CTX *hash,const char *s,const char *cwd) {
    char copy[PATH_MAX],real[PATH_MAX];
    if (!s || *s!='/' || !realpath(s,real) || strcmp(s,real) || within9(cwd,s) ||
        strlcpy(copy,s,sizeof copy)>=sizeof copy) return 0;
    for (char *part=copy+1;;) {
        char *end=strchr(part,'/');
        if (end) *end=0;
        struct stat st;
        if (lstat(copy,&st) || (st.st_uid && st.st_uid!=geteuid()) ||
            ((st.st_mode&0022) && (st.st_uid || strcmp(copy,"/private/tmp") || !(st.st_mode&S_ISVTX))) ||
            (st.st_mode&(S_ISUID|S_ISGID))) return 0;
        if (!end) {
            if (!S_ISREG(st.st_mode) || !(st.st_mode&0111) || (st.st_uid && st.st_nlink!=1) ||
                st.st_size<1 || st.st_size>512*1048576) return 0;
            int fd=open(s,O_RDONLY|O_NOFOLLOW|O_NONBLOCK|O_CLOEXEC);
            if (fd<0) return 0;
            fingerprint8(hash,s,&st);
            int ok=unchanged9(fd,&st);
            /* Bind user-supplied compilers by bytes. System tools also have
             * an immutable root-owned chain and signed OS binaries. */
            if (st.st_uid && ok) {
                char buf[65536];
                off_t total=0;
                while (total<st.st_size) {
                    ssize_t n=read(fd,buf,sizeof buf);
                    if (n<=0 || xk_interrupted()) { ok=0; break; }
                    total+=n;
                    CC_SHA256_Update(hash,buf,(CC_LONG)n);
                }
                ok=ok && total==st.st_size && unchanged9(fd,&st);
            }
            close(fd);
            return ok;
        }
        if (!S_ISDIR(st.st_mode)) return 0;
        *end='/';
        part=end+1;
    }
}

static int compiler9(CC_SHA256_CTX *hash,struct build9 *b,int profile,const char *cmd,const char *cwd) {
    const char *opt=getenv("XIAOK_BUILD_TOOLS");
    const char *stem="",*suffix="",*name=NULL,*base=opt;
    switch (profile) {
    case MAKE9: name="make"; base=CLT9; suffix="/usr/bin/make"; break;
    case GO9: name="go"; stem="/go"; suffix="/bin/go"; break;
    case RUST9: name="cargo"; stem="/rust"; suffix="/bin/cargo"; break;
    case BUN9: name="bun"; stem="/bun-darwin-aarch64"; suffix="/bun"; break;
    case PYTHON9: {
        struct runner8 r;
        if (!runtime8(&r)) return 0;
        name="python3";
        strlcpy(b->root,r.runtime,sizeof b->root);
        strlcpy(b->executable,r.executable,sizeof b->executable);
        break;
    }
    default:return 0;
    }
    size_t n=strlen(name);
    if (strncmp(cmd,name,n) || (cmd[n] && cmd[n]!=' ') ||
        strspn(cmd,"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789./-_ ")!=strlen(cmd)) return 0;
    if (profile!=PYTHON9 && (!base || *base!='/' || strchr(base,':') ||
        snprintf(b->root,sizeof b->root,"%s%s",base,stem)>=(int)sizeof b->root ||
        snprintf(b->executable,sizeof b->executable,"%s%s",b->root,suffix)>=(int)sizeof b->executable)) return 0;
    if (within9(b->root,cwd) || within9(cwd,b->root) || !tool9(hash,b->executable,cwd)) return 0;
    if (profile==GO9 || profile==RUST9) {
        const char *const parts[]={"/pkg/tool/darwin_arm64/compile","/pkg/tool/darwin_arm64/link",
            "/pkg/tool/darwin_arm64/asm","/pkg/tool/darwin_arm64/vet",NULL};
        const char *const rust[]={"/bin/rustc","/bin/rustdoc",NULL};
        const char *const *all=profile==GO9?parts:rust;
        for (int j=0;all[j];++j) {
            char exe[PATH_MAX];
            if (snprintf(exe,sizeof exe,"%s%s",b->root,all[j])>=(int)sizeof exe || !tool9(hash,exe,cwd)) return 0;
        }
    }
    if (profile==MAKE9 || profile==RUST9) {
        if (!tool9(hash,BIN9 "clang",cwd) || !tool9(hash,BIN9 "ld",cwd)) return 0;
    }
    return 1;
}

static int measure9(int profile,const char *cmd,const uint8_t *work,size_t wn,char *cwd,struct build9 *b,int dst) {
    struct source9 src={0};
    b->failure=NULL;
    if (!cmd || !*cmd || !wn || wn>=PATH_MAX || !*cwd || memchr(work,0,wn)) return 0;
    CC_SHA256_Init(&src.hash);
    CC_SHA256_Update(&src.hash,"build9",7);
    CC_SHA256_Update(&src.hash,&profile,sizeof profile);
    CC_SHA256_Update(&src.hash,cmd,(CC_LONG)strlen(cmd)+1);
    CC_SHA256_Update(&src.hash,work,(CC_LONG)wn);
    /* Keep measure9 boolean for the checks before and after execution. */
    if (!compiler9(&src.hash,b,profile,cmd,cwd)) { b->failure="compiler"; return 0; }
    if (!project9(&src,cwd,work,wn,dst)) { b->failure="snapshot"; return 0; }
    unsigned char digest[32];
    char hex[65];
    CC_SHA256_Final(digest,&src.hash);
    for (int i=0;i<32;i++) snprintf(hex+2*i,3,"%02x",digest[i]);
    int r=snprintf(b->identity,sizeof b->identity,"build9 %s %d files %s",hex,src.count,b->executable);
    return r>0 && r<(int)sizeof b->identity;
}

int32_t xk_measure9(int32_t profile,const uint8_t *command,size_t len,
                    const uint8_t *work,size_t wn,uint8_t *buf,size_t cap) {
    char cmd[PATH_MAX],cwd[PATH_MAX];
    struct build9 b;
    if (!len || len>=sizeof cmd || memchr(command,0,len) || !getcwd(cwd,sizeof cwd)) return 0;
    memcpy(cmd,command,len); cmd[len]=0;
    if (!measure9(profile,cmd,work,wn,cwd,&b,-1)) {
        /* On refusal only, the output may carry a fixed tag, never a ticket. */
        if (b.failure && cap) strlcpy((char *)buf,b.failure,cap);
        return 0;
    }
    return strlcpy((char *)buf,b.identity,cap)<cap;
}

static const char base9[]=
    "(version 1)(deny default)(deny network*)"
    "(allow file-read* (literal \"/\") (literal \"/private/var/select/sh\")"
    "(subpath \"/usr/lib\") (subpath \"/usr/share\") (subpath \"/System/Library\")"
    "(literal \"/dev/null\") (literal \"/dev/urandom\") (literal \"/dev/random\")"
    "(literal (param \"EXE\")) (subpath (param \"WORK\")))"
    "(allow file-map-executable (subpath \"/System/Library\") (subpath \"/usr/lib\") (literal (param \"EXE\")))"
    "(allow sysctl-read (sysctl-name-prefix \"hw.\") (sysctl-name-prefix \"kern.os\") (sysctl-name \"kern.argmax\"))"
    "(allow process-exec (literal (param \"EXE\")))"
    "(allow file-write* (subpath (param \"WORK\")) (literal \"/dev/null\"))"
    "(deny file-link)(deny file-write* (literal (param \"WORK\")))";
static const char runtime9[]=
    "(allow file-read* file-map-executable (subpath (param \"TOOL\")))";
static const char children9[]=
    "(allow process-fork)(allow file-map-executable process-exec (subpath (param \"WORK\"))"
    " (subpath (param \"TOOL\")))(allow signal (target children))";
static const char sdk9[]=
    "(allow process-info* (target self))"
    "(allow file-read* (literal \"/private/etc/ssl/openssl.cnf\"))"
    "(allow file-read-metadata (literal \"/private\") (literal \"/private/tmp\"))"
    "(allow file-read-metadata (literal \"/Library\") (literal \"/Library/Developer\") (literal \"/usr\"))"
    "(allow file-read* file-map-executable (subpath \"" CLT9 "\") (subpath \"/bin\") (subpath \"/usr/bin\"))"
    "(allow process-exec (subpath \"" CLT9 "/usr/bin\") (subpath \"/bin\") (subpath \"/usr/bin\"))";

static char *var9(struct build9 *b,const char *key,const char *value,const char *suffix) {
    if (b->used>=sizeof b->vars/sizeof *b->vars) return NULL;
    char *s=b->vars[b->used++];
    int len=snprintf(s,sizeof b->vars[0],"%s=%s%s",key,value,suffix);
    return len>0 && len<(int)sizeof b->vars[0]?s:NULL;
}

static int invocation9(struct build9 *b,int profile,char *cmd,const char *temp) {
    int sdk=profile==MAKE9 || profile==RUST9;
    int children=sdk || profile==GO9;
    int size=snprintf(b->profile,sizeof b->profile,"%s%s%s%s",base9,
        (profile==BUN9 || profile==MAKE9)?"":runtime9,children?children9:"(deny process-fork)",sdk?sdk9:"");
    if (size<=0 || size>=(int)sizeof b->profile) return 0;
    char **a=b->argv,**env=b->env;
    b->used=0;
    *a++="/usr/bin/sandbox-exec";
    *a++="-D"; *a++=var9(b,"WORK",temp,"");
    *a++="-D"; *a++=var9(b,"TOOL",b->root,"");
    *a++="-D"; *a++=var9(b,"EXE",b->executable,"");
    *a++="-p"; *a++=b->profile;
    *a++=b->executable;
    *env++="NO_COLOR=1"; *env++="TERM=dumb"; *env++="LC_ALL=C"; *env++="LANG=C";
    *env++=var9(b,"HOME",temp,"/home"); *env++=var9(b,"TMPDIR",temp,"/tmp");
    *env++=sdk?"PATH=" CLT9 "/usr/bin:/usr/bin:/bin":"PATH=/var/empty";
    if (sdk) {
        *env++="CC=" BIN9 "clang"; *env++="CXX=" BIN9 "clang++"; *env++="AR=" BIN9 "ar";
        *env++="SDKROOT=" SDK9; *env++="DEVELOPER_DIR=" CLT9;
        *env++=var9(b,"CLANG_MODULE_CACHE_PATH",temp,"/modules");
    }
    if (profile==GO9) {
        *env++="GOTOOLCHAIN=local"; *env++="GOSUMDB=off"; *env++="GOPROXY=off"; *env++="GOENV=off";
        *env++="CGO_ENABLED=0"; *env++="GOWORK=off"; *env++="GOFLAGS=-p=4"; *env++="GOMAXPROCS=4";
        *env++=var9(b,"GOROOT",b->root,""); *env++=var9(b,"GOCACHE",temp,"/cache");
        *env++=var9(b,"GOPATH",temp,"/go");
    } else if (profile==RUST9) {
        *env++="CARGO_NET_OFFLINE=true"; *env++="CARGO_TERM_COLOR=never"; *env++="CARGO_BUILD_JOBS=4";
        *env++=var9(b,"CARGO_HOME",temp,"/cargo"); *env++=var9(b,"RUSTC",b->root,"/bin/rustc");
        *env++=var9(b,"RUSTDOC",b->root,"/bin/rustdoc"); *env++="CARGO_TARGET_AARCH64_APPLE_DARWIN_LINKER=" BIN9 "clang";
        *a++="--offline";
    } else if (profile==BUN9) {
        *env++="BUN_INSTALL_AUTO=disable"; *env++="BUN_CONFIG_NO_CLEAR_TERMINAL=1";
        *env++=var9(b,"BUN_INSTALL_CACHE_DIR",temp,"/cache");
        *a++="--no-install";
    } else if (profile==PYTHON9) {
        *a++="-I"; *a++="-B"; *a++="-S"; *a++="-X"; *a++="utf8";
    }
    char *args=strchr(cmd,' ');
    if (args) args++;
    int build=args && profile==BUN9 && !strncmp(args,"build ",6);
    if (profile==PYTHON9 && args && !strncmp(args,"-m unittest",11)) {
        *a++="-c";
        *a++="import os,sys,unittest;sys.path.insert(0,os.getcwd());unittest.main(module=None)";
        args+=11;
        if (*args==' ') args++;
        else if (!*args) args=NULL;
        else return 0;
    }
    while (args) {
        char *word=strsep(&args," ");
        if (a-b->argv>=24 || !*word) return 0;
        if (profile!=RUST9 || strcmp(word,"--offline")) *a++=word;
    }
    if (build) { *a++="--outdir"; *a++=(char *)temp; }
    for (char **p=b->env;p!=env;++p) if (!*p) return 0;
    for (char **p=b->argv;p!=a;++p) if (!*p) return 0;
    *a=NULL; *env=NULL;
    return 1;
}

static int setup9(const char *temp) {
    int root=open(temp,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
    if (root<0) return -1;
    int f=-1;
    if (!mkdirat(root,"work",0700) && !mkdirat(root,"home",0700) && !mkdirat(root,"tmp",0700))
        f=openat(root,"work",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
    close(root);
    return f;
}
#endif
