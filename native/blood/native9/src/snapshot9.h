/* Build only an inspected snapshot. The untrusted child never traverses the
 * checkout and cannot put generated files back. Do not share inode data via
 * hard links, symlinks or an in-place build directory. */
#ifndef XK_SNAPSHOT9_H
#define XK_SNAPSHOT9_H
extern int xk_component9(const char *);
extern int xk_located9(int);
struct source9 {
    CC_SHA256_CTX hash;
    size_t bytes;
    int count,seen;
    dev_t device;
    char config[PATH_MAX];
};

static int within9(const char *root,const char *path) {
    size_t n=strlen(root);
    return n && !strncasecmp(root,path,n) && (!path[n] || path[n]=='/');
}

static int unchanged9(int fd,const struct stat *s) {
    struct stat t;
    return !fstat(fd,&t) && s->st_dev==t.st_dev && s->st_ino==t.st_ino &&
        s->st_size==t.st_size && s->st_mode==t.st_mode && s->st_nlink==t.st_nlink &&
        !memcmp(&s->st_ctimespec,&t.st_ctimespec,sizeof s->st_ctimespec);
}

static int ordinary9(struct source9 *src,int fd,int dst,const char *name,const struct stat *st) {
    int out=-1,ok=0;
    if (st->st_size<0 || st->st_size>16*1048576 || (src->bytes+=(size_t)st->st_size)>128*1048576) return 0;
    if (dst>=0) {
        int flags=O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC|O_WRONLY;
        out=openat(dst,name,flags,0600);
        if (out<0 || fchmod(out,(st->st_mode&0100)?0700:0600)) goto done;
    }
    ++src->count;
    char buf[32768];
    for (off_t remaining=st->st_size;remaining>0;) {
        ssize_t n=read(fd,buf,sizeof buf);
        if (n<0 && errno==EINTR && !xk_interrupted()) continue;
        if (n<=0 || n>remaining || xk_interrupted()) goto done;
        remaining-=n;
        CC_SHA256_Update(&src->hash,buf,(CC_LONG)n);
        if (out>=0) {
            for (ssize_t at=0;at<n;) {
                ssize_t w=write(out,buf+at,(size_t)(n-at));
                if (w<0 && errno==EINTR && !xk_interrupted()) continue;
                if (w<=0) goto done;
                at+=w;
            }
        }
    }
    ok=unchanged9(fd,st);
done:
    if (out>=0 && close(out)) ok=0;
    return ok;
}

static int ignore9(const char *s) {
    return !xk_component9(s) || !strcasecmp(s,"__pycache__") || !strcasecmp(s,"target") ||
        !strcasecmp(s,"dist") || !strcasecmp(s,"coverage") || !strcasecmp(s,"venv");
}

/* srcfd transferred to fdopendir. The optional destination always belongs to
 * the parent and is unreachable by the project until verification succeeds. */
static int snapshot9(struct source9 *src,int srcfd,int dst,int depth) {
    if (srcfd<0) return 0;
    DIR *dir=fdopendir(srcfd);
    if (!dir) { close(srcfd); return 0; }
    struct stat base;
    int ok=0;
    if (depth>32 || fstat(srcfd,&base) || !allowed_dir(srcfd) || base.st_dev!=src->device ||
        !xk_located9(srcfd)) goto done;
    for (;;) {
        errno=0;
        struct dirent *e=readdir(dir);
        if (!e) { ok=!errno && unchanged9(srcfd,&base); break; }
        if (++src->seen>65536 || xk_interrupted()) break;
        const char *name=e->d_name;
        struct stat st;
        if (ignore9(name)) continue;
        if (fstatat(srcfd,name,&st,AT_SYMLINK_NOFOLLOW)) break;
        int sub=S_ISDIR(st.st_mode);
        if (!owned_entry(&st) || src->device!=st.st_dev ||
            (!sub && (!S_ISREG(st.st_mode) || st.st_nlink!=1))) continue;
        int in=openat(srcfd,name,O_RDONLY|O_NONBLOCK|O_CLOEXEC|O_NOFOLLOW|(sub?O_DIRECTORY:0));
        if (in<0) break;
        char path[PATH_MAX];
        if (!unchanged9(in,&st) || !xk_located9(in) || fcntl(in,F_GETPATH,path)) { close(in); break; }
        if (within9(src->config,path)) { close(in); continue; }
        fingerprint8(&src->hash,name,&st);
        if (sub) {
            int dest=-1;
            if (dst>=0 && (mkdirat(dst,name,0700) ||
                (dest=openat(dst,name,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC))<0)) {
                close(in); break;
            }
            int result=snapshot9(src,in,dest,depth+1);
            if (dest>=0) close(dest);
            if (!result) break;
            CC_SHA256_Update(&src->hash,"\0",1);
        } else {
            int result=ordinary9(src,in,dst,name,&st);
            close(in);
            if (!result) break;
        }
    }
done:
    closedir(dir);
    return ok;
}

static int project9(struct source9 *src,char *cwd,const uint8_t *work,size_t wn,int dst) {
    char path[PATH_MAX],actual[PATH_MAX];
    const char *home=getenv("HOME"),*config=getenv("XIAOK_CONFIG_DIR");
    if (!home || home[0]!='/' || !strcmp(cwd,"/") || within9(cwd,home) ||
        within9(cwd,"/private/tmp") || (config && *config!='/')) return 0;
    if (snprintf(path,sizeof path,"%s%s",config?config:home,config?"":"/.xiaok")>=(int)sizeof path) return 0;
    if (!realpath(path,src->config)) {
        if (errno!=ENOENT) return 0;
        strlcpy(src->config,path,sizeof src->config);
    }
    if (within9(src->config,cwd)) return 0;
    int fd=working_dir(cwd,work,wn);
    if (fd<0) return 0;
    struct stat st,base;
    if (fstat(fd,&st) || fcntl(fd,F_GETPATH,actual) || within9(src->config,actual) ||
        !xk_located9(fd) || lstat(cwd,&base) || st.st_dev!=base.st_dev) { close(fd); return 0; }
    src->device=st.st_dev;
    fingerprint8(&src->hash,cwd,&base);
    fingerprint8(&src->hash,actual,&st);
    return snapshot9(src,fd,dst,0) && src->count>0;
}
#endif
