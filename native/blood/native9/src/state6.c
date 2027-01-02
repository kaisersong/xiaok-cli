/* Per-operation directory lock. No payload, member name or task ID becomes a path. */
#include <errno.h>
#include <fcntl.h>
#include <stdint.h>
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/file.h>
#include <sys/stat.h>
#include <unistd.h>

static int dir6=-1, existed6;
static char file6[70];
static struct stat original6;
void xk_s6_end(void) {
    if (dir6>=0) close(dir6);
    dir6=-1;
    existed6=0;
}

static int safe6(const struct stat *s) {
    return S_ISREG(s->st_mode) && s->st_uid==geteuid() && s->st_nlink==1 &&
        (s->st_mode&07777)==0600;
}
static int same6(const struct stat *a,const struct stat *b) {
    return safe6(a) && safe6(b) && a->st_dev==b->st_dev && a->st_ino==b->st_ino &&
        a->st_size==b->st_size && a->st_mtimespec.tv_sec==b->st_mtimespec.tv_sec &&
        a->st_mtimespec.tv_nsec==b->st_mtimespec.tv_nsec;
}
static int open6(const uint8_t *base,size_t n,int create) {
    if (n<2 || n>4095 || *base!='/' || base[n-1]=='/' || memchr(base,0,n)) return -1;
    char path[4100];
    memcpy(path,base,n);
    path[n]=0;
    int fd=open("/",O_DIRECTORY|O_RDONLY|O_CLOEXEC);
    if (fd<0) return -1;
    struct stat st;
    for (char *p=path+1;;) {
        char *sep=strchr(p,'/');
        if (sep) *sep=0;
        if (!*p || !strcmp(p,".") || !strcmp(p,"..")) { close(fd); return -1; }
        int next=openat(fd,p,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
        if(next<0 && errno==ENOENT && !sep && !strcmp(p,".xiaok")){
            // The implicit profile is optional on first use. An explicitly
            // supplied custom profile must already exist. Do not initialize
            // either root merely to list plugins or check daemon status.
            const char *home=getenv("HOME"),*cfg=getenv("XIAOK_CONFIG_DIR");
            if((cfg && *cfg) || !home || home[0]!='/' ||
               strlen(home)+sizeof("/.xiaok")-1!=n || memcmp(base,home,strlen(home)) ||
               fstat(fd,&st) || st.st_uid!=geteuid() || (st.st_mode&0022)){
                close(fd);return -1;
            }
            if(!create){close(fd);return -2;}
            char project[PATH_MAX],parent[PATH_MAX];
            if(!getcwd(project,sizeof project) || fcntl(fd,F_GETPATH,parent)<0){
                close(fd);return -1;
            }
            size_t used=strlen(project),length=strlen(parent);
            if(used<=1 || (used<=length && !memcmp(project,parent,used) &&
                (!parent[used] || parent[used]=='/')) ||
               (mkdirat(fd,".xiaok",0700) && errno!=EEXIST)){
                close(fd);return -1;
            }
            next=openat(fd,p,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
        }
        close(fd);
        if (next<0) return -1;
        fd=next;
        if (fstat(fd,&st) || (st.st_uid!=0 && st.st_uid!=geteuid()) ||
            ((st.st_mode&0022) && !(st.st_uid==0 && (st.st_mode&S_ISVTX))) ||
            (!sep && (st.st_uid!=geteuid() || ((st.st_mode&07777)!=0700 &&
             ((getenv("XIAOK_CONFIG_DIR") && *getenv("XIAOK_CONFIG_DIR")) || (st.st_mode&07777)!=0755))))) {
            close(fd);
            return -1;
        }
        if (!sep) break;
        p=sep+1;
    }
    // Never let a writable workspace contain the private state directory,
    // or let a private profile double as a workspace. F_GETPATH resolves case.
    char cwd[PATH_MAX], root[PATH_MAX];
    if (!getcwd(cwd,sizeof cwd) || fcntl(fd,F_GETPATH,root)<0) { close(fd); return -1; }
    size_t m=strlen(cwd), r=strlen(root);
    if (m<=1 || (m<=r && !memcmp(cwd,root,m) && (root[m]=='/' || !root[m])) ||
        (r<m && !memcmp(cwd,root,r) && cwd[r]=='/')) { close(fd); return -1; }
    if (create && mkdirat(fd,"blood-state",0700) && errno!=EEXIST) { close(fd); return -1; }
    int child=openat(fd,"blood-state",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
    int err=errno;
    close(fd);
    if (child<0) return (!create && err==ENOENT) ? -2 : -1;
    if (fstat(child,&st) || st.st_uid!=geteuid() || (st.st_mode&07777)!=0700) {
        close(child);
        return -1;
    }
    return child;
}

int32_t xk_s6_begin(const uint8_t *base,size_t n,const uint8_t *key,size_t len,
                    int32_t create) {
    if (dir6>=0 || len!=64) return -1;
    for (size_t i=0;i<len;i++)
        if (!(key[i]>='0' && key[i]<='9') && !(key[i]>='a' && key[i]<='f')) return -1;
    memcpy(file6,key,len);
    memcpy(file6+len,".json",6);
    dir6=open6(base,n,create);
    if (dir6<0) return dir6==-2 ? 0 : -1;
    if (flock(dir6,LOCK_EX|LOCK_NB)) return -1;
    if (fstatat(dir6,file6,&original6,AT_SYMLINK_NOFOLLOW)) return errno==ENOENT ? 0 : -1;
    if (!safe6(&original6) || original6.st_size<=0 || original6.st_size>4194304) return -1;
    return (int32_t)original6.st_size;
}

int32_t xk_s6_load(uint8_t *buf,size_t cap) {
    if (dir6<0 || cap==0 || (off_t)cap!=original6.st_size || cap>4194304) return -1;
    int fd=openat(dir6,file6,O_RDONLY|O_NONBLOCK|O_NOFOLLOW|O_CLOEXEC);
    if (fd<0) return -1;
    struct stat st;
    int valid=!fstat(fd,&st) && same6(&st,&original6);
    size_t off=0;
    while (valid && off<(size_t)st.st_size) {
        ssize_t r=read(fd,buf+off,(size_t)st.st_size-off);
        if (r<0 && errno==EINTR) continue;
        if (r<=0) { valid=0; break; }
        off+=(size_t)r;
    }
    valid=valid && !fstat(fd,&st) && same6(&st,&original6);
    close(fd);
    existed6=valid;
    return valid ? (int32_t)off : -1;
}

int32_t xk_s6_save(const uint8_t *base,size_t n,const uint8_t *buf,size_t len,int32_t source) {
    if (dir6<0 || len==0 || len>4194304 || source<1 || source>3) return 0;
    int fresh=open6(base,n,0);
    if (fresh<0) return 0;
    struct stat a,b;
    int valid=!fstat(fresh,&a) && !fstat(dir6,&b) && a.st_dev==b.st_dev && a.st_ino==b.st_ino;
    close(fresh);
    if (!valid) return 0;
    char tmp[44];
    snprintf(tmp,sizeof tmp,".stage-%08x%08x%08x%08x",arc4random(),arc4random(),arc4random(),arc4random());
    int fd=openat(dir6,tmp,O_WRONLY|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600);
    if (fd<0) return 0;
    int result=0;
    for (size_t off=0;off<len;) {
        ssize_t w=write(fd,buf+off,len-off);
        if (w<0 && errno==EINTR) continue;
        if (w<=0) goto done;
        off+=(size_t)w;
    }
    if (fsync(fd) || fstat(fd,&a) || fstatat(dir6,tmp,&b,AT_SYMLINK_NOFOLLOW) || !same6(&a,&b)) goto done;
    if (existed6 && (fstatat(dir6,file6,&b,AT_SYMLINK_NOFOLLOW) || !same6(&original6,&b))) goto done;
    if (renameatx_np(dir6,tmp,dir6,file6,existed6 ? 0 : RENAME_EXCL)) goto done;
    result=(!fsync(dir6) || errno==EINVAL || errno==ENOTSUP) ? 1 : -1;
done:
    if (!result && !fstat(fd,&a) && !fstatat(dir6,tmp,&b,AT_SYMLINK_NOFOLLOW) && same6(&a,&b))
        unlinkat(dir6,tmp,0);
    close(fd);
    return result;
}

/* Identical owner/mode, overlap and no-follow checks for service controls. */
int xk_state_open7(const uint8_t *base, size_t len, int create) {
    return open6(base,len,create);
}
