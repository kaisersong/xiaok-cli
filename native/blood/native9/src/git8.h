/* Read a linked Git worktree only when both registrations agree. A checkout
 * cannot nominate an arbitrary external directory for a sandbox exception.
 * Pin the verified paths in the environment; Git need not rediscover them. */
#ifndef XK_GIT8_H
#define XK_GIT8_H

#include "paths8.h"

/* Git also reads paths from its index and object store. The filesystem
 * sandbox alone cannot exclude a deletion or an already staged patch. */
#define EXCLUDE8(fragment) ":(top,exclude,icase)*" fragment "*",
static char *const exclude8[]={
    ":(top,exclude).*", ":(top,exclude)*/.*", XK_DENIED8(EXCLUDE8)
};
#undef EXCLUDE8
#define EXCLUSIONS8 (sizeof exclude8/sizeof *exclude8)

struct metadata8 {
    char admin[PATH_MAX+16], common[PATH_MAX+24], tree[PATH_MAX+20];
};

static int directory8(const char *path) {
    struct stat st;
    char real[PATH_MAX];
    return !lstat(path,&st) && S_ISDIR(st.st_mode) && owned_entry(&st) &&
           realpath(path,real) && !strcmp(real,path);
}

static int control8(const char *base,const char *file,char *line) {
    char path[PATH_MAX];
    if (snprintf(path,sizeof path,"%s/%s",base,file)>=(int)sizeof path) return 0;
    int fd=open(path,O_RDONLY|O_NONBLOCK|O_CLOEXEC|O_NOFOLLOW);
    if (fd<0) return 0;
    struct stat st;
    int good=0;
    if (fstat(fd,&st) || !S_ISREG(st.st_mode) || !owned_entry(&st) || st.st_nlink!=1 ||
        st.st_size<=1 || st.st_size>=PATH_MAX) goto done;
    size_t length=(size_t)st.st_size,used=0;
    while (used<length) {
        ssize_t n=read(fd,line+used,length-used);
        if (n<0 && errno==EINTR && !xk_interrupted()) continue;
        if (n<=0) goto done;
        used+=(size_t)n;
    }
    struct stat current;
    if (fstat(fd,&current) || current.st_size!=st.st_size ||
        memcmp(&current.st_ctimespec,&st.st_ctimespec,sizeof st.st_ctimespec) || line[length-1]!='\n') goto done;
    line[length-1]=0;
    good=strlen(line)==length-1 && !strpbrk(line,"\r\n");
done:
    close(fd);
    return good;
}

static int metadata8(const char *cwd,struct metadata8 *m) {
    char local[PATH_MAX],hint[PATH_MAX],common[PATH_MAX],line[PATH_MAX];
    struct stat st;
    if (snprintf(local,sizeof local,"%s/.git",cwd)>=(int)sizeof local || lstat(local,&st)) return 0;
    const char *admin=local;
    if (S_ISDIR(st.st_mode)) {
        if (!directory8(local)) return 0;
        strlcpy(common,local,sizeof common);
    } else {
        if (!S_ISREG(st.st_mode) || !control8(cwd,".git",hint) || strncmp(hint,"gitdir: /",9)) return 0;
        admin=hint+8;
        if (!directory8(admin)) return 0;
        const char *slash=strrchr(admin,'/');
        const char *suffix="/.git/worktrees";
        size_t n=strlen(suffix);
        if (!slash || slash<=admin+n || strncmp(slash-n,suffix,n) || slash[1]=='.' || !slash[1]) return 0;
        strlcpy(common,admin,sizeof common);
        common[slash-admin]=0;
        if (!directory8(common)) return 0;
        common[slash-admin-strlen("/worktrees")]=0;
        if (!directory8(common) || !control8(admin,"commondir",line) || strcmp(line,"../..") ||
            !control8(admin,"gitdir",line) || strcmp(line,local)) return 0;
    }
    snprintf(m->admin,sizeof m->admin,"GIT_DIR=%s",admin);
    snprintf(m->common,sizeof m->common,"GIT_COMMON_DIR=%s",common);
    snprintf(m->tree,sizeof m->tree,"GIT_WORK_TREE=%s",cwd);
    return 1;
}

/* git status enumerates directories even outside its pathspec. Only discard
 * the exact C-locale diagnostics for paths the command explicitly excluded.
 * Use a separate pipe: patch contents can never masquerade as diagnostics. */
static int ignored_status8(char *data,size_t size) {
    const char prefix[]="warning: could not open directory '";
    const char suffix[]="/': Operation not permitted";
    static const char *const parts[]={
        #define PART8(s) s,
        XK_DENIED8(PART8)
        #undef PART8
    };
    if (!size || memchr(data,0,size) || data[size-1]!='\n') return 0;
    data[size-1]=0;
    char *line;
    while ((line=strsep(&data,"\n"))) {
        size_t n=strlen(line);
        if (n<=sizeof prefix+sizeof suffix-2 || strncmp(line,prefix,sizeof prefix-1) ||
            strcmp(line+n-(sizeof suffix-1),suffix)) return 0;
        line[n-(sizeof suffix-1)]=0;
        const char *path=line+sizeof prefix-1;
        if (path[0]=='/' || strpbrk(path,"'\r\\") || strstr(path,"//") || strstr(path,"..")) return 0;
        int excluded=*path=='.' || strstr(path,"/.");
        for (size_t i=0;!excluded && i<sizeof parts/sizeof *parts;++i) {
            if (strcasestr(path,parts[i])) excluded=1;
        }
        if (!excluded) return 0;
    }
    return 1;
}

/* Exceptions only to the dotfile rule. All other denials follow these. */
static const char git_rules8[]=
    "(allow file-read* (require-all (subpath (param \"ROOT\"))"
    " (require-not (regex #\"/[.][^/]+/\")) (regex #\"/[.]git(ignore|attributes)$\")))";

/* For a linked checkout, do not expose other worktrees or their files.
 * No interpolated paths; the OS binds all values as profile parameters. */
static const char git_access8[]=
    "(allow file-read-metadata (path-ancestors (param \"GIT_DIR\")) (path-ancestors (param \"ROOT\")))"
    "(allow file-read* (subpath (param \"GIT_DIR\")) (literal (param \"GIT_COMMON_DIR\"))"
    " (literal (string-append (param \"GIT_COMMON_DIR\") \"/config\"))"
    " (literal (string-append (param \"GIT_COMMON_DIR\") \"/HEAD\"))"
    " (literal (string-append (param \"GIT_COMMON_DIR\") \"/packed-refs\"))"
    " (subpath (string-append (param \"GIT_COMMON_DIR\") \"/objects\"))"
    " (subpath (string-append (param \"GIT_COMMON_DIR\") \"/refs\"))"
    " (subpath (string-append (param \"GIT_COMMON_DIR\") \"/info\")))";
#endif
