/* One live session per native CLI. All paths past the configuration root are
 * fixed components, lowercase scope digests or strictly canonical UUIDs. */
#include <dirent.h>
#include <errno.h>
#include <fcntl.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/file.h>
#include <sys/stat.h>
#include <unistd.h>

enum { INVALID=1, MISSING, BUSY, UNSAFE, TOO_LARGE, IO, DENIED };
enum { MAX_SNAPSHOT=8388608, MAX_SESSIONS=1024 };
static int root = -1, held = -1, problem;
static char target[42];
static struct stat previous;
static char pinned_base[4096], pinned_scope[65];

static int fail_session(int code) { problem = code; return -1; }

int32_t xk_session_error(int32_t code) {
    if (code) problem = code;
    return problem;
}

void xk_session_close(void) {
    if (held >= 0) close(held);
    if (root >= 0) close(root);
    held = root = -1;
    target[0] = pinned_base[0] = pinned_scope[0] = 0;
}

static int hex_id(const uint8_t *s, size_t n, int uuid) {
    if (n != (size_t)(uuid ? 36 : 64)) return 0;
    for (size_t i=0; i<n; i++) {
        if (uuid && (i==8 || i==13 || i==18 || i==23)) {
            if (s[i]!='-') return 0;
        } else if (!(s[i]>='a' && s[i]<='f') && !(s[i]>='0' && s[i]<='9')) return 0;
    }
    return 1;
}

static int filename(const uint8_t *id, size_t len, char name[42]) {
    if (!hex_id(id,len,1) || id[14]!='4' || !strchr("89ab",id[19])) return 0;
    memcpy(name,id,36);
    memcpy(name+36,".json",6);
    return 1;
}

static int private_dir(int fd) {
    struct stat st;
    return !fstat(fd,&st) && S_ISDIR(st.st_mode) && st.st_uid==geteuid()
        && (st.st_mode & 07777)==0700;
}

enum { ANCESTOR, PRIVATE_DIR, HOME_PROFILE };
static int directory(int parent, const char *name, int create, int kind) {
    if (!*name || !strcmp(name,".") || !strcmp(name,"..")) return fail_session(UNSAFE);
    if (create && mkdirat(parent,name,0700) && errno!=EEXIST) return fail_session(IO);
    int fd = openat(parent,name,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC|O_NONBLOCK);
    if (fd<0) return fail_session(errno==ENOENT ? MISSING : UNSAFE);
    // Root-owned sticky temp ancestors are fine. Never allow an untrusted
    // owner or non-sticky writable ancestor to redirect our private tree.
    struct stat st;
    if (fstat(fd,&st) || (kind==PRIVATE_DIR && !private_dir(fd)) ||
        (kind==HOME_PROFILE && (st.st_uid!=geteuid() ||
            ((st.st_mode & 07777)!=0700 && (st.st_mode & 07777)!=0755))) ||
        (st.st_uid!=0 && st.st_uid!=geteuid()) ||
        ((st.st_mode & 0022) && !(st.st_uid==0 && (st.st_mode&S_ISVTX)))) {
        close(fd);
        return fail_session(UNSAFE);
    }
    return fd;
}

static int locate(const uint8_t *path, size_t len, const uint8_t *scope,
                  size_t n, int32_t create_home) {
    if (len<2 || len>4095 || path[0]!='/' || path[len-1]=='/' || memchr(path,0,len)
        || !hex_id(scope,n,0)) return fail_session(UNSAFE);
    char copy[4096], leaf[65];
    memcpy(copy,path,len);
    copy[len]=0;
    memcpy(leaf,scope,n);
    leaf[n]=0;
    int fd=open("/",O_RDONLY|O_DIRECTORY|O_CLOEXEC);
    if (fd<0) return fail_session(IO);
    // The installed CLI may have created ~/.xiaok as 0755. Keep that
    // directory untouched. Our own descendants and explicit roots are private.
    const char *home=getenv("HOME");
    const char *override=getenv("XIAOK_CONFIG_DIR");
    int profile=(!override || !*override) && home && home[0]=='/' && len==strlen(home)+sizeof("/.xiaok")-1 &&
        !memcmp(copy,home,strlen(home)) && !strcmp(copy+strlen(home),"/.xiaok");
    char *part=copy+1;
    for (;;) {
        char *slash=strchr(part,'/');
        if (slash) *slash=0;
        int create=!slash && create_home==1 && !strcmp(part,".xiaok");
        int kind=slash ? ANCESTOR : (profile ? HOME_PROFILE : PRIVATE_DIR);
        int next=directory(fd,part,create,kind);
        close(fd);
        if (next<0) return -1;
        fd=next;
        if (!slash) break;
        part=slash+1;
    }
    int sessions=directory(fd,"blood-sessions",create_home>=0,PRIVATE_DIR);
    close(fd);
    if (sessions<0) return -1;
    int result=directory(sessions,leaf,create_home>=0,PRIVATE_DIR);
    close(sessions);
    return result;
}

int32_t xk_session_root(const uint8_t *path, size_t len, const uint8_t *scope,
                        size_t n, int32_t create_home) {
    if (root>=0) return fail_session(BUSY);
    problem=0;
    root=locate(path,len,scope,n,create_home);
    if (root<0) return -1;
    memcpy(pinned_base,path,len);
    pinned_base[len]=0;
    memcpy(pinned_scope,scope,n);
    pinned_scope[n]=0;
    return 0;
}

// Fail closed after a parent replacement or a permission change. Continue
// using only the originally pinned descriptor even after this check.
static int valid_root(void) {
    if (root<0 || !private_dir(root)) return 0;
    int current=locate((const uint8_t *)pinned_base,strlen(pinned_base),
                       (const uint8_t *)pinned_scope,64,-1);
    if (current<0) return 0;
    struct stat a,b;
    int valid=!fstat(current,&a) && !fstat(root,&b) && a.st_dev==b.st_dev && a.st_ino==b.st_ino;
    close(current);
    return valid;
}

static int safe_file(const struct stat *st) {
    return S_ISREG(st->st_mode) && st->st_uid==geteuid() && st->st_nlink==1
        && (st->st_mode & 07777)==0600;
}

static int same(const struct stat *a, const struct stat *b) {
    return safe_file(a) && safe_file(b) && a->st_dev==b->st_dev && a->st_ino==b->st_ino
        && a->st_size==b->st_size && a->st_mtimespec.tv_sec==b->st_mtimespec.tv_sec
        && a->st_mtimespec.tv_nsec==b->st_mtimespec.tv_nsec;
}

static int unchanged(const char *name, const struct stat *old) {
    struct stat st;
    return !fstatat(root,name,&st,AT_SYMLINK_NOFOLLOW) && same(old,&st);
}

static int snapshot(const char *name, struct stat *st) {
    // Reject devices, links and FIFOs before open and repeat on the pinned fd.
    struct stat expected;
    if (fstatat(root,name,&expected,AT_SYMLINK_NOFOLLOW)) return fail_session(errno==ENOENT ? MISSING : IO);
    if (!safe_file(&expected)) return fail_session(UNSAFE);
    int fd=openat(root,name,O_RDONLY|O_NOFOLLOW|O_NONBLOCK|O_CLOEXEC);
    if (fd<0) return fail_session(UNSAFE);
    if (fstat(fd,st) || !same(st,&expected)) {
        close(fd);
        return fail_session(UNSAFE);
    }
    return fd;
}

int32_t xk_session_lock(const uint8_t *id, size_t n, int32_t resume) {
    char name[42];
    if (root<0 || target[0] || !filename(id,n,name)) return fail_session(INVALID);
    if (resume) {
        int fd=snapshot(name,&previous);
        if (fd<0) return -1;
        if (flock(fd,LOCK_EX|LOCK_NB) || !unchanged(name,&previous)) {
            close(fd);
            return fail_session(BUSY);
        }
        held=fd;
    } else {
        struct stat st;
        if (!fstatat(root,name,&st,AT_SYMLINK_NOFOLLOW) || errno!=ENOENT) return fail_session(BUSY);
    }
    memcpy(target,name,sizeof target);
    return 0;
}

int32_t xk_session_read(const uint8_t *id, size_t n, uint8_t *buf, size_t cap) {
    char name[42];
    if (root<0 || !filename(id,n,name)) return fail_session(INVALID);
    struct stat st;
    int fd=snapshot(name,&st);
    if (fd<0) return -1;
    int result=-1;
    if (!st.st_size) { fail_session(INVALID); goto done; }
    if (st.st_size<0 || st.st_size>MAX_SNAPSHOT || (cap && (size_t)st.st_size>cap)) {
        fail_session(TOO_LARGE);
        goto done;
    }
    if (!cap) { result=(int)st.st_size; goto done; }
    if (held>=0 && !strcmp(name,target) && !same(&previous,&st)) {
        fail_session(BUSY);
        goto done;
    }
    size_t pos=0;
    while (pos < (size_t)st.st_size) {
        ssize_t r=read(fd,buf+pos,(size_t)st.st_size-pos);
        if (r<0 && errno==EINTR) continue;
        if (r<=0) { fail_session(IO); goto done; }
        pos+=(size_t)r;
    }
    if (!unchanged(name,&st)) { fail_session(BUSY); goto done; }
    result=(int)pos;
done:
    close(fd);
    return result;
}

/* Return fixed-width mtime + snapshot id. No unvalidated file names cross FFI. */
int32_t xk_session_scan(uint8_t *buf, size_t cap) {
    if (!valid_root()) return fail_session(UNSAFE);
    int fd=openat(root,".",O_RDONLY|O_DIRECTORY|O_CLOEXEC);
    if (fd<0) return fail_session(IO);
    DIR *d=fdopendir(fd);
    if (!d) { close(fd); return fail_session(IO); }
    size_t total=0;
    int result=-1;
    for (;;) {
        errno=0;
        struct dirent *e=readdir(d);
        if (!e) { result=errno ? fail_session(IO) : (int)total; break; }
        const char *s=e->d_name;
        if (strlen(s)!=41 || strcmp(s+36,".json") || !hex_id((const uint8_t *)s,36,1)) continue;
        struct stat st;
        if (fstatat(root,s,&st,AT_SYMLINK_NOFOLLOW) || !safe_file(&st)) { fail_session(UNSAFE); break; }
        if (total>=MAX_SESSIONS*58 || cap-total<58) { fail_session(TOO_LARGE); break; }
        char line[59];
        if (snprintf(line,sizeof line,"%011lld%09ld %.36s\n",(long long)st.st_mtimespec.tv_sec,
                     st.st_mtimespec.tv_nsec,s)!=58) { fail_session(INVALID); break; }
        memcpy(buf+total,line,58);
        total+=58;
    }
    closedir(d);
    return result;
}

int32_t xk_session_write(const uint8_t *id, size_t n, const uint8_t *buf, size_t len) {
    char name[42];
    if (root<0 || !target[0] || !filename(id,n,name) || strcmp(name,target)) return fail_session(DENIED);
    if (!len || len>MAX_SNAPSHOT) return fail_session(TOO_LARGE);
    if (!valid_root()) return fail_session(UNSAFE);
    char tmp[40];
    snprintf(tmp,sizeof tmp,".stage-%08x%08x%08x%08x",arc4random(),arc4random(),arc4random(),arc4random());
    int fd=openat(root,tmp,O_CREAT|O_EXCL|O_WRONLY|O_NOFOLLOW|O_CLOEXEC,0600);
    if (fd<0) return fail_session(IO);
    int locked=0;
    struct stat staged;
    if (flock(fd,LOCK_EX|LOCK_NB)) { fail_session(BUSY); goto done; }
    size_t pos=0;
    while (pos<len) {
        ssize_t w=write(fd,buf+pos,len-pos);
        if (w<0 && errno==EINTR) continue;
        if (w<=0) { fail_session(IO); goto done; }
        pos+=(size_t)w;
    }
    if (fsync(fd) || fstat(fd,&staged)) { fail_session(IO); goto done; }
    if (!safe_file(&staged) || !unchanged(tmp,&staged) || !valid_root()) {
        fail_session(UNSAFE); goto done;
    }
    if (held>=0 && !unchanged(name,&previous)) { fail_session(BUSY); goto done; }
    if (held<0) {
        // Serialize first publications to enforce the per-scope listing cap.
        if (flock(root,LOCK_EX|LOCK_NB)) { fail_session(BUSY); goto done; }
        locked=1;
        uint8_t names[MAX_SESSIONS*58];
        int size=xk_session_scan(names,sizeof names);
        if (size<0) goto done;
        if ((size_t)size>=sizeof names) { fail_session(TOO_LARGE); goto done; }
    }
    // Hold locks on both old and replacement inodes across the atomic publish.
    if (renameatx_np(root,tmp,root,name,held<0 ? RENAME_EXCL : 0)) {
        fail_session(errno==EEXIST ? BUSY : IO);
        goto done;
    }
    if (locked) flock(root,LOCK_UN);
    if (held>=0) close(held);
    held=fd;
    previous=staged;
    if (fsync(root) && errno!=EINVAL && errno!=ENOTSUP) return fail_session(IO);
    return 0;
done:
    if (locked) flock(root,LOCK_UN);
    if (!fstat(fd,&staged) && unchanged(tmp,&staged)) unlinkat(root,tmp,0);
    close(fd);
    return -1;
}
