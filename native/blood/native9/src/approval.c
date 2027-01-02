/* Authority belongs to one foreground process. Only opaque exact fingerprints
 * go to the local private rule store, never a command line or an API key. */
#include <CommonCrypto/CommonDigest.h>
#include <errno.h>
#include <fcntl.h>
#include <fnmatch.h>
#include <limits.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

static unsigned char sessions[256][32], armed[32];
static unsigned count;
static int ready;

static int trusted(void) {
    struct stat in, out;
    return isatty(0) && isatty(1) && !fstat(0,&in) && !fstat(1,&out) &&
           in.st_rdev == out.st_rdev && in.st_uid == geteuid();
}

static void key(const uint8_t *raw, size_t n, const char *scope, unsigned char digest[32]) {
    CC_SHA256_CTX ctx;
    CC_SHA256_Init(&ctx);
    CC_SHA256_Update(&ctx,scope,(CC_LONG)strlen(scope)+1);
    if (n) CC_SHA256_Update(&ctx,raw,(CC_LONG)n);
    CC_SHA256_Final(digest,&ctx);
}

static int private_dir(int fd) {
    struct stat st;
    return fd >= 0 && !fstat(fd,&st) && st.st_uid==geteuid() &&
           S_ISDIR(st.st_mode) && (st.st_mode & 07777)==0700;
}

static int config_root(void) {
    char path[PATH_MAX], *rest = path+1;
    const char *p=getenv("XIAOK_CONFIG_DIR"), *home=getenv("HOME");
    if (p) {
        if (strlcpy(path,p,sizeof path)>=sizeof path) return -1;
    } else if (!home || snprintf(path,sizeof path,"%s/.xiaok",home)>=(int)sizeof path) return -1;
    if (*path!='/' || !*rest || (home && !strcmp(home,path))) return -1;
    int dir = open("/",O_RDONLY|O_DIRECTORY|O_CLOEXEC);
    struct stat st;
    while (dir >= 0 && rest) {
        char *name = strsep(&rest,"/");
        if (!*name || !strcmp(name,".") || !strcmp(name,"..")) { close(dir); return -1; }
        int next = openat(dir,name,O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);
        close(dir);
        dir=next;
        if (dir<0) return -1;
        if (fstat(dir,&st) || (st.st_uid!=0 && st.st_uid!=geteuid()) ||
            ((st.st_mode&0022) && !(st.st_uid==0 && (st.st_mode&S_ISVTX))) ||
            (!rest && (st.st_uid!=geteuid() || ((st.st_mode&07777)!=0700 &&
                       (p || (st.st_mode&07777)!=0755))))) { close(dir); return -1; }
    }
    if (dir<0) return -1;
    char cwd[PATH_MAX], root[PATH_MAX];
    if (!getcwd(cwd,sizeof cwd) || fcntl(dir,F_GETPATH,root)<0) { close(dir); return -1; }
    size_t m=strlen(cwd), r=strlen(root);
    if (m<=1 || (m<=r && !memcmp(cwd,root,m) && (root[m]=='/' || !root[m])) ||
        (r<m && !memcmp(cwd,root,r) && cwd[r]=='/')) { close(dir); return -1; }
    return dir;
}

static int store(int save) {
    int dir=config_root();
    if (dir<0) return -1;
    const char *sub="blood-approvals-v1";
    if (save && mkdirat(dir,sub,0700) && errno!=EEXIST) { close(dir); return -1; }
    int next=openat(dir,sub,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
    close(dir);
    if (private_dir(next)) return next;
    if (next>=0) close(next);
    return -1;
}

static int remembered(const unsigned char digest[32], int save) {
    int dir=store(save);
    if (dir<0) return 0;
    char name[65];
    for (size_t i=0;i<32;i++) snprintf(name+2*i,3,"%02x",digest[i]);
    if (save) {
        int out=openat(dir,name,O_WRONLY|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600);
        if (out>=0) {
            int ok=write(out,digest,32)==32 && !fsync(out);
            close(out);
            close(dir);
            return ok;
        }
        if (errno!=EEXIST) { close(dir); return 0; }
    }
    int fd=openat(dir,name,O_RDONLY|O_NONBLOCK|O_NOFOLLOW|O_CLOEXEC);
    close(dir);
    if (fd<0) return 0;
    struct stat st;
    unsigned char data[32];
    int ok=!fstat(fd,&st) && S_ISREG(st.st_mode) && st.st_uid==geteuid() &&
           st.st_nlink==1 && (st.st_mode&07777)==0600 && st.st_size==32 &&
           read(fd,data,sizeof data)==32 && !memcmp(data,digest,32);
    close(fd);
    return ok;
}

static int lookup(const unsigned char local[32], const unsigned char global[32]) {
    for (unsigned i=0;i<count;i++) if (!memcmp(sessions[i],local,32)) return 1;
    return remembered(local,0) || remembered(global,0);
}

/* -1 resets pending authority; 0 queries; 1..4 local UI choices;
 * 5 rechecks a remembered rule; 6 consumes; 7 arms safe literal auto. */
int32_t xk_approval6(int32_t op, const uint8_t *identity, size_t n,
                     const uint8_t *invocation, size_t len) {
    if (op==-3) {
        int fd=config_root();
        if (fd<0) return 0;
        close(fd);
        return 1;
    }
    if (op==-2) {
        ready=0;count=0;
        memset(sessions,0,sizeof sessions);
        memset(armed,0,sizeof armed);
        return 1;
    }
    if (op==-1) { ready=0; return trusted(); }
    if (!n || n>1048576 || !len || len>2097152) { ready=0; return 0; }
    unsigned char receipt[32];
    key(invocation,len,"exact",receipt);
    if (op==6) {
        int was=ready;
        ready=0;
        return (was==2 || (was==1 && trusted())) && !memcmp(armed,receipt,32);
    }
    ready=0;
    if (op==7) { memcpy(armed,receipt,32); ready=2; return 1; }
    if (!trusted()) return 0;
    char cwd[PATH_MAX], scope[PATH_MAX+80];
    struct stat st;
    if (!getcwd(cwd,sizeof cwd) || stat(".",&st)) return 0;
    snprintf(scope,sizeof scope,"project:%d:%llu:%s",st.st_dev,(unsigned long long)st.st_ino,cwd);
    unsigned char local[32], global[32];
    key(identity,n,scope,local);
    key(identity,n,"global",global);
    if (op==0) return lookup(local,global);
    if (op<1 || op>5 || (op==5 && !lookup(local,global))) return 0;
    int ok=1;
    if (op==2) {
        if (count==256) ok=0;
        else memcpy(sessions[count++],local,32);
    }
    if (op==3 || op==4) ok=remembered(op==3?local:global,1);
    memcpy(armed,receipt,32);
    ready=1;
    return ok?1:2;
}

int32_t xk_rule6(const uint8_t *pattern, size_t n, const uint8_t *target, size_t len) {
    char p[1025], t[8193];
    if (!n || n>=sizeof p || len>=sizeof t || memchr(pattern,0,n) || (len && memchr(target,0,len))) return -1;
    memcpy(p,pattern,n); p[n]=0;
    if (len) memcpy(t,target,len);
    t[len]=0;
    int stars=0;
    for (size_t i=0;i<n;i++) {
        if (p[i]=='*' && ++stars>2) return -1;
        if (strchr("?[]\\",p[i])) return -1;
    }
    return !fnmatch(p,t,0);
}
