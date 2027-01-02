/* macOS descriptor boundary for the native project tools.
 * No model string is ever parsed as shell code or a file-system command line. */
#include <dirent.h>
#include "paths8.h"
#include <errno.h>
#include <fcntl.h>
#include <fnmatch.h>
#include <limits.h>
#include <poll.h>
#include <regex.h>
#include <signal.h>
#include <spawn.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/file.h>
#include <sys/stat.h>
#include <sys/time.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

extern int xk_interrupted(void);

enum { MAX_FILE = 1048576, MAX_WALK = 65536, MAX_DEPTH = 16, REV = 192 };
#define SAFE_OPEN (O_RDONLY | O_NONBLOCK | O_CLOEXEC | O_NOFOLLOW)
#define DIR_OPEN (SAFE_OPEN | O_DIRECTORY)

static int copystr(char *dst, size_t cap, const uint8_t *src, size_t len) {
    if (!len || len >= cap || memchr(src, 0, len)) return 0;
    memcpy(dst, src, len);
    dst[len] = 0;
    return 1;
}

/* Every path consumer, including workdir, walk and bash stdin, shares these
 * checks. Also verify the actual name after opening on case-folding volumes. */
static int component(const char *s) {
    #define PART8(name) name,
    static const char *const denied[] = { XK_DENIED8(PART8) };
    #undef PART8
    if (!*s || *s == '.' || strlen(s) > NAME_MAX) return 0;
    for (const unsigned char *p = (const unsigned char *)s; *p; ++p)
        if (*p < ' ' || *p == 127 || *p == '\\' || *p == ':' || *p == '/') return 0;
    for (size_t i = 0; i < sizeof denied / sizeof *denied; ++i)
        if (strcasestr(s, denied[i])) return 0;
    return 1;
}

static int owned(const struct stat *st) {
    return st->st_uid == geteuid() && !(st->st_mode & (0022 | S_ISUID | S_ISGID)) &&
           !(st->st_flags & UF_HIDDEN);
}

static int regular(const struct stat *st) {
    return owned(st) && S_ISREG(st->st_mode) && st->st_nlink == 1 &&
           st->st_size >= 0 && st->st_size <= MAX_FILE;
}

static int located(int fd) {
    char cwd[PATH_MAX], actual[PATH_MAX];
    if (!getcwd(cwd, sizeof cwd) || !strcmp(cwd, "/") || fcntl(fd, F_GETPATH, actual)) return 0;
    if (!strcmp(cwd, actual)) return 1;
    size_t n = strlen(cwd);
    if (strncmp(actual, cwd, n) || actual[n] != '/') return 0;
    char *rest = actual + n + 1, *part;
    while ((part = strsep(&rest, "/"))) if (!component(part)) return 0;
    return 1;
}

int xk_component9(const char *name) { return component(name); }
int xk_located9(int fd) { return located(fd); }

static int childdir(int dir, const char *name) {
    struct stat parent, st;
    if (!component(name) || fstat(dir, &parent)) return -1;
    int fd = openat(dir, name, DIR_OPEN);
    if (fd < 0) return -1;
    if (fstat(fd, &st) || !owned(&st) || st.st_dev != parent.st_dev || !located(fd)) {
        close(fd);
        return -1;
    }
    return fd;
}

/* A non-null leaf asks for the parent of a file. A null leaf asks for a directory. */
static int directory(const uint8_t *p, size_t n, char *leaf) {
    char path[PATH_MAX], cwd[PATH_MAX], *part = path;
    if (!copystr(path, sizeof path, p, n) || !getcwd(cwd, sizeof cwd)) return -1;
    if (*part == '/') {
        size_t len = strlen(cwd);
        if (strncmp(part, cwd, len) || (part[len] && part[len] != '/')) return -1;
        part += len;
        if (*part) ++part;
    } else if (!strncmp(part, "./", 2)) {
        part += 2;
    }
    int dir = open(".", DIR_OPEN);
    if (dir < 0) return -1;
    struct stat st;
    if (fstat(dir, &st) || !owned(&st) || !located(dir)) goto deny;
    if (!leaf && (!*part || !strcmp(part, "."))) return dir;
    for (int i = 0; i <= MAX_DEPTH; ++i) {
        char *name = strsep(&part, "/");
        if (!component(name)) goto deny;
        if (!part && leaf) {
            strlcpy(leaf, name, NAME_MAX + 1);
            return dir;
        }
        int next = childdir(dir, name);
        if (next < 0) goto deny;
        close(dir);
        dir = next;
        if (!part) return dir;
    }
deny:
    close(dir);
    return -1;
}

static int identical(const struct stat *a, const struct stat *b) {
    return a->st_dev == b->st_dev && a->st_ino == b->st_ino;
}

static int same_version(const struct stat *a, const struct stat *b) {
    return identical(a, b) && a->st_size == b->st_size &&
        a->st_mtimespec.tv_sec == b->st_mtimespec.tv_sec &&
        a->st_mtimespec.tv_nsec == b->st_mtimespec.tv_nsec &&
        a->st_ctimespec.tv_sec == b->st_ctimespec.tv_sec &&
        a->st_ctimespec.tv_nsec == b->st_ctimespec.tv_nsec;
}

/* -2 only if the final component is absent. Never open a FIFO or device. */
static int open_file(int dir, const char *name, struct stat *out) {
    struct stat parent, st;
    if (fstat(dir, &parent) || !located(dir)) return -1;
    if (fstatat(dir, name, &st, AT_SYMLINK_NOFOLLOW)) return errno == ENOENT ? -2 : -1;
    if (!regular(&st) || st.st_dev != parent.st_dev) return -1;
    int fd = openat(dir, name, SAFE_OPEN);
    if (fd < 0) return -1;
    if (fstat(fd, out) || !regular(out) || !same_version(&st, out) || !located(fd)) {
        close(fd);
        return -1;
    }
    return fd;
}

static int revision(int dir, const struct stat *file, char *version) {
    struct stat d;
    if (fstat(dir, &d) || !owned(&d) || !located(dir)) return 0;
    int n = snprintf(version, REV, "%d/%llu/", d.st_dev, (unsigned long long)d.st_ino);
    if (n < 1 || n >= REV) return 0;
    if (!file) return 1;
    int m = snprintf(version+n, REV-(size_t)n, "%llu/%lld/%ld/%ld/%ld/%ld",
        (unsigned long long)file->st_ino, (long long)file->st_size,
        file->st_mtimespec.tv_sec, file->st_mtimespec.tv_nsec,
        file->st_ctimespec.tv_sec, file->st_ctimespec.tv_nsec);
    return m > 0 && m < REV-n;
}

static int snapshot(int fd, const struct stat *st, uint8_t *data, size_t cap, const uint8_t *compare) {
    size_t total = 0;
    struct stat after;
    if (st->st_size > (off_t)cap) return 0;
    while (total < (size_t)st->st_size) {
        uint8_t block[8192];
        size_t n = (size_t)st->st_size - total;
        if (n > sizeof block) n = sizeof block;
        ssize_t r = pread(fd, block, n, (off_t)total);
        if (r <= 0 || (compare && memcmp(block, compare + total, (size_t)r))) return 0;
        if (data) memcpy(data + total, block, (size_t)r);
        total += (size_t)r;
    }
    return !fstat(fd, &after) && regular(&after) && same_version(st, &after);
}

int32_t xk_tool_read(const uint8_t *path, size_t len, uint8_t *buf, size_t cap,
                     uint8_t *version, size_t vcap) {
    char name[NAME_MAX+1];
    if (vcap < REV) return -1;
    int dir = directory(path, len, name);
    if (dir < 0) return -1;
    struct stat st;
    int fd = open_file(dir, name, &st), result = -1;
    if (fd == -2 && revision(dir, NULL, (char *)version)) result = -2;
    if (fd >= 0) {
        if (snapshot(fd, &st, buf, cap, NULL) && located(fd) && revision(dir, &st, (char *)version))
            result = (int)st.st_size;
        close(fd);
    }
    close(dir);
    return result;
}

#include "search8.h"
struct listing { uint8_t *out; size_t cap, used; int count, recurse; struct filter8 *filter; };

/* Consumes dir. Output uses LF-separated relative paths, directories with trailing '/'. */
static int walk(int dir, struct listing *result, const char *prefix, int depth) {
    struct stat parent;
    if (fstat(dir, &parent) || !owned(&parent) || !located(dir)) { close(dir); return 0; }
    DIR *d = fdopendir(dir);
    if (!d) { close(dir); return 0; }
    int ok = 0;
    for (;;) {
        errno = 0;
        struct dirent *item = readdir(d);
        if (!item) { ok = !errno; break; }
        const char *name = item->d_name;
        if (++result->count > MAX_WALK || xk_interrupted()) break;
        struct stat st;
        if (!component(name) || fstatat(dir, name, &st, AT_SYMLINK_NOFOLLOW) ||
            !owned(&st) || parent.st_dev != st.st_dev) continue;
        int folder = S_ISDIR(st.st_mode);
        if (!folder && !regular(&st)) continue;
        char line[PATH_MAX];
        int n = snprintf(line, sizeof line, "%s%s%s", prefix, name, folder ? "/" : "");
        if (n < 1 || (size_t)n >= sizeof line) break;
        int include=1;
        if (result->filter) {
            include=folder?0:candidate8(dir,name,line,result->filter);
            if (include<0) break;
        }
        if (include) {
            if ((size_t)n+1>result->cap-result->used) break;
            memcpy(result->out+result->used,line,(size_t)n);
            result->used+=(size_t)n;
            result->out[result->used++]='\n';
        }
        if (folder && result->recurse) {
            if (depth >= MAX_DEPTH) break;
            int child = childdir(dir, name);
            if (child < 0 || !walk(child, result, line, depth+1)) break;
        }
    }
    closedir(d);
    return ok;
}

int32_t xk_tool_walk(const uint8_t *path, size_t n, int32_t recurse, uint8_t *buf, size_t cap) {
    int dir = directory(path, n, NULL);
    if (dir < 0) return -1;
    struct listing list = {.out=buf, .cap=cap, .recurse=recurse};
    return walk(dir, &list, "", 0) ? (int32_t)list.used : -3;
}

int32_t xk_candidates8(const uint8_t *path,size_t n,const uint8_t *pattern,size_t pn,
                       const uint8_t *glob,size_t gn,const uint8_t *kind,size_t kn,
                       uint8_t *buf,size_t cap) {
    struct filter8 q={0};
    if (!copystr(q.pattern,sizeof q.pattern,pattern,pn) ||
        xk_tool_match(0,pattern,pn,NULL,0)<0 ||
        (gn && (!copystr(q.glob,sizeof q.glob,glob,gn) || xk_tool_match(1,glob,gn,NULL,0)<0)) ||
        (kn && !copystr(q.kind,sizeof q.kind,kind,kn))) return -3;
    int dir=directory(path,n,NULL);
    if (dir<0) return -1;
    int insensitive=!strncmp(q.pattern,"(?i)",4);
    if (insensitive) memmove(q.pattern,q.pattern+4,pn-3);
    q.literal=!strpbrk(q.pattern,"^$.[]*+?\\");
    if (strchr(q.pattern,'|')) {
        if (insensitive || !parse_choices9(&q.alternatives,q.pattern)) { close(dir); return -3; }
        q.literal=2;
    }
    if (insensitive) q.literal=0;
    if (!insensitive && q.pattern[0]=='^') {
        q.prefix=strcspn(q.pattern+1,"^$.[]*+?\\");
        if (q.prefix && (q.pattern[1+q.prefix]=='*' || q.pattern[1+q.prefix]=='?')) q.prefix=0;
    }
    if (!q.literal && regcomp(&q.re,q.pattern,REG_EXTENDED|REG_NOSUB|(insensitive?REG_ICASE:0))) { close(dir); return -3; }
    q.scratch=malloc(MAX_FILE+1);
    q.deadline=now_ms()+10000;
    struct listing list={.out=buf,.cap=cap,.recurse=1,.filter=&q};
    int ok=0;
    if (q.scratch) ok=walk(dir,&list,"",0);
    else close(dir);
    if (!q.literal) regfree(&q.re);
    free(q.scratch);
    if (q.error) return q.error;
    return ok?(int32_t)list.used:-3;
}

/* Limit cost on top of Blood's per-turn file/line budget. No regex groups,
 * backreferences, general alternation, counted repeats or nested quantifiers. */
int32_t xk_tool_match(int32_t glob, const uint8_t *pattern, size_t n,
                      const uint8_t *text, size_t len) {
    char pat[129], line[8193];
    if (!copystr(pat, sizeof pat, pattern, n) || len >= sizeof line) return -1;
    if (len && !copystr(line, sizeof line, text, len)) return -1;
    if (!len) *line = 0;
    int insensitive=!glob && !strncmp(pat,"(?i)",4);
    if (insensitive) {
        if (n==4) return -1;
        n-=4;
        memmove(pat,pat+4,n+1);
    }
    if (!glob && strchr(pat,'|')) return insensitive?-1:words9(pat,text,len);
    int repeats = 0, previous = 0;
    /* Keep libc fnmatch bounded, excluding the leading recursive prefix. */
    if (glob) {
        int stars = 0;
        for (size_t i = !strncmp(pat, "**/", 3) ? 3 : 0; i < n; ++i) {
            if (strchr("[]", pat[i]) || (pat[i] == '*' && ++stars > 2)) return -1;
        }
    }
    for (size_t i = 0; i < n; ++i) {
        if (strchr("(){}|", pat[i])) return -1;
        if (pat[i] == '\\') {
            if (glob || ++i == n || !strchr(".[]^$*+?(){}\\", pat[i])) return -1;
            previous = 0;
            continue;
        }
        int op = strchr("*+?", pat[i]) != NULL;
        if (op && (++repeats > (glob ? 8 : 4) || (!glob && previous))) return -1;
        previous = op;
    }
    if (glob) {
        // Only a grep file filter without directories selects basenames.
        // Both the scan and the permission-checked result use this rule.
        if (glob==2 && !strchr(pat,'/')) {
            const char *last=strrchr(line,'/');
            return fnmatch(pat,last?last+1:line,FNM_PATHNAME)==0;
        }
        if (glob==2 && !strncmp(pat,"./",2)) return fnmatch(pat+2,line,FNM_PATHNAME)==0;
        if (!strncmp(pat, "**/", 3)) {
            const char *suffix = line;
            do {
                if (!fnmatch(pat+3, suffix, FNM_PATHNAME)) return 1;
                suffix = strchr(suffix, '/');
                if (suffix) ++suffix;
            } while (suffix);
            return 0;
        }
        return fnmatch(pat, line, FNM_PATHNAME) == 0;
    }
    regex_t regex;
    if (regcomp(&regex, pat, REG_EXTENDED | REG_NOSUB | (insensitive?REG_ICASE:0))) return -1;
    int code = regexec(&regex, line, 0, NULL, 0);
    regfree(&regex);
    return code == REG_NOMATCH ? 0 : code == 0 ? 1 : -1;
}
