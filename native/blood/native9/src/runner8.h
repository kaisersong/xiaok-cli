/* Included by shell6.c, so the exact same tree traversal and denied-file
 * rules guard the ordinary shell, Git and the separate project-test profile. */
#ifndef XK_RUNNER8_H
#define XK_RUNNER8_H

struct runner8 {
    char runtime[PATH_MAX], executable[PATH_MAX], identity[PATH_MAX+160];
};

static const char python8[]=
    "(version 1)(deny default)(deny process-fork)(deny network*)"
    "(allow process-exec (literal (param \"EXECUTABLE\")))"
    "(allow file-read* (literal \"/\") (literal \"/dev/null\") (literal \"/dev/urandom\")"
    " (literal \"/dev/random\") (subpath \"/System/Library\") (subpath \"/usr/lib\")"
    " (subpath \"/usr/share\") (subpath (param \"RUNTIME\")) (subpath (param \"ROOT\"))"
    " (subpath (param \"SCRATCH\")))"
    "(allow file-map-executable (subpath \"/System/Library\") (subpath \"/usr/lib\")"
    " (subpath (param \"RUNTIME\")))"
    "(allow sysctl-read (sysctl-name-prefix \"hw.\") (sysctl-name \"kern.osrelease\"))"
    "(allow file-write* (subpath (param \"SCRATCH\")) (literal \"/dev/null\"))"
    "(deny file-write* (literal (param \"SCRATCH\")) (subpath (param \"ROOT\")))"
    "(deny file-link)";

static int trusted_system8(const char *path) {
    char temp[PATH_MAX];
    if (path[0]!='/' || strlcpy(temp,path,sizeof temp)>=sizeof temp) return 0;
    for (char *part=temp+1; ; ) {
        char *end=strchr(part,'/');
        if (end) *end=0;
        struct stat st;
        if (lstat(temp,&st) || st.st_uid || (st.st_mode&0022) ||
            (end?!S_ISDIR(st.st_mode):!S_ISREG(st.st_mode))) return 0;
        if (!end) return (st.st_mode & 0111)!=0;
        *end='/';
        part=end+1;
    }
}

static int runtime8(struct runner8 *p) {
    /* Ignore developer_dir, SDKROOT, xcrun, PATH and per-user shims. */
    static const char *bases[]={
        "/Library/Developer/CommandLineTools/Library/Frameworks/Python3.framework/Versions/",
        "/Applications/Xcode.app/Contents/Developer/Library/Frameworks/Python3.framework/Versions/",NULL};
    for (int i=0;bases[i];i++) {
        char current[PATH_MAX];
        size_t n=strlen(bases[i]);
        snprintf(current,sizeof current,"%sCurrent",bases[i]);
        if (!realpath(current,p->runtime) || strncmp(p->runtime,bases[i],n) ||
            strncmp(p->runtime+n,"3.",2)) continue;
        const char *v=p->runtime+n+2;
        if (!*v || strlen(v)>2 || strspn(v,"0123456789")!=strlen(v)) continue;
        if (snprintf(p->executable,sizeof p->executable,"%s/Resources/Python.app/Contents/MacOS/Python",
                     p->runtime)>=(int)sizeof p->executable) continue;
        if (trusted_system8(p->executable)) return 1;
    }
    return 0;
}

static int contents8(CC_SHA256_CTX *hash,int fd,int system) {
    if (fd<0) return 0;
    struct stat s,t;
    int ok=0;
    if (fstat(fd,&s) || !S_ISREG(s.st_mode) || s.st_size<1 || s.st_size>(system?16:1)*1048576 ||
        (system?(s.st_uid || (s.st_mode&0022)):(!owned_entry(&s) || s.st_nlink!=1))) goto out;
    fingerprint8(hash,system?"runtime":"script",&s);
    char buf[32768];
    off_t offset=0;
    while (offset<s.st_size) {
        ssize_t n=read(fd,buf,sizeof buf);
        if (n<=0 || xk_interrupted()) goto out;
        offset+=n;
        CC_SHA256_Update(hash,buf,(CC_LONG)n);
    }
    ok=offset==s.st_size && !fstat(fd,&t) && s.st_size==t.st_size &&
       !memcmp(&s.st_ctimespec,&t.st_ctimespec,sizeof s.st_ctimespec);
out:
    close(fd);
    return ok;
}

static int open_script8(const char *path) {
    char copy[PATH_MAX], *next=copy;
    if (strlen(path)<4 || strcmp(path+strlen(path)-3,".py") || path[0]=='-' ||
        strlcpy(copy,path,sizeof copy)>=sizeof copy) return -1;
    int fd=open(".",O_RDONLY|O_DIRECTORY|O_CLOEXEC);
    while (next && fd>=0) {
        char *name=strsep(&next,"/");
        if (!allowed_dir(fd) || !*name || *name=='.' || strlen(name)>NAME_MAX ||
            strspn(name,"0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-." )!=strlen(name)) {
            close(fd);
            return -1;
        }
        int child=openat(fd,name,O_RDONLY|O_NONBLOCK|O_CLOEXEC|O_NOFOLLOW|(next?O_DIRECTORY:0));
        close(fd);
        fd=child;
    }
    return fd;
}

static int measure8(const char *cmd,const uint8_t *work,size_t wn,const char *cwd,struct runner8 *p) {
    if (strncmp(cmd,"python3 ",8) || !( (wn==1 && work[0]=='.') ||
        (wn==strlen(cwd) && !memcmp(work,cwd,wn)) ) || !runtime8(p)) return 0;
    CC_SHA256_CTX hash;
    CC_SHA256_Init(&hash);
    static const char mode[]="user-test\0-I\0-B\0-S";
    CC_SHA256_Update(&hash,mode,sizeof mode);
    CC_SHA256_Update(&hash,p->executable,(CC_LONG)strlen(p->executable)+1);
    CC_SHA256_Update(&hash,cmd,(CC_LONG)strlen(cmd)+1);
    CC_SHA256_Update(&hash,work,(CC_LONG)wn);
    struct stat base;
    if (lstat(cwd,&base) || !S_ISDIR(base.st_mode) || !owned_entry(&base)) return 0;
    fingerprint8(&hash,cwd,&base);
    char lib[PATH_MAX];
    if (snprintf(lib,sizeof lib,"%s/Python3",p->runtime)>=(int)sizeof lib ||
        !trusted_system8(lib) ||
        !contents8(&hash,open(p->executable,O_RDONLY|O_NOFOLLOW|O_CLOEXEC),1) ||
        !contents8(&hash,open(lib,O_RDONLY|O_NOFOLLOW|O_CLOEXEC),1) ||
        !contents8(&hash,open_script8(cmd+8),0)) return 0;
    int remaining=100000;
    if (!regular_tree(open(".",O_RDONLY|O_DIRECTORY|O_CLOEXEC),0,&remaining,&hash,0)) return 0;
    unsigned char digest[32];
    CC_SHA256_Final(digest,&hash);
    for (int i=0;i<32;i++) snprintf(p->identity+2*i,3,"%02x",digest[i]);
    p->identity[64]=' ';
    strlcpy(p->identity+65,p->executable,sizeof p->identity-65);
    return 1;
}

/* Return only a bounded, printable fingerprint and the verified system path.
 * This does not authorize execution. Blood binds the exact JSON, request
 * source and this value to a one-shot foreground decision. */
int32_t xk_measure8(const uint8_t *command,size_t len,const uint8_t *work,size_t wn,uint8_t *buf,size_t cap) {
    char cmd[PATH_MAX+10],cwd[PATH_MAX];
    struct runner8 identity;
    if (!len || len>=sizeof cmd || memchr(command,0,len) || !getcwd(cwd,sizeof cwd) ||
        !strcmp(cwd,"/") || !getenv("HOME") || !strcmp(cwd,getenv("HOME"))) return 0;
    memcpy(cmd,command,len); cmd[len]=0;
    if (!measure8(cmd,work,wn,cwd,&identity) || strlcpy((char *)buf,identity.identity,cap)>=cap) return 0;
    return 1;
}
#endif
