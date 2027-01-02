/* macOS arm64 experiment. No unconfined fallback. The child receives none of
 * the agent's descriptors, environment or terminal input. */
#include <CommonCrypto/CommonDigest.h>
#include <errno.h>
#include <removefile.h>
#include <dirent.h>
#include <fcntl.h>
#include <limits.h>
#include <poll.h>
#include <signal.h>
#include <spawn.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>
extern int xk_interrupted(void);

static const char profile[] =
    "(version 1)(deny default)"
    "(allow process-fork)(allow process-exec (subpath \"/bin\") (subpath \"/usr/bin\"))"
    "(allow sysctl-read (sysctl-name-prefix \"hw.\") (sysctl-name \"kern.osrelease\"))"
    "(allow file-read* (literal \"/\") (literal \"/private/var/select/sh\")"
    " (subpath \"/System/Library\") (subpath \"/usr/lib\") (subpath \"/usr/share\")"
    " (subpath \"/bin\") (subpath \"/usr/bin\") (subpath (param \"ROOT\"))"
    " (literal \"/dev/null\") (literal \"/dev/urandom\") (literal \"/dev/random\"))"
    "(allow file-map-executable (subpath \"/bin\") (subpath \"/usr/bin\")"
    " (subpath \"/System/Library\") (subpath \"/usr/lib\"))"
    "(allow file-write* (subpath (param \"ROOT\")) (literal \"/dev/null\"))"
    "(deny file-write* (literal (param \"ROOT\")))"
    "(deny file-link)";

static const char hidden8[] =
    "(deny file-read* file-write* (require-all (subpath (param \"ROOT\")) (regex #\"/[.]\")))";
static const char blocked8[] =
    "(deny file-read* file-write* (subpath (param \"PRIVATE\"))"
    " (require-all (subpath (param \"ROOT\"))"
    /* Same case-insensitive substring policy as tools.c component(). */
    "(require-any "
    "(regex #\"[nN][oO][dD][eE]_[mM][oO][dD][uU][lL][eE][sS]|[iI][dD]_[rR][sS][aA]|[iI][dD]_[eE][dD]25519|[iI][dD]_[dD][sS][aA]\")"
    "(regex #\"[iI][dD]_[eE][cC][dD][sS][aA]|[cC][oO][nN][fF][iI][gG][.][jJ][sS][oO][nN]|[cC][oO][nN][fF][iI][gG][.][yY][aA][mM][lL]|[cC][oO][nN][fF][iI][gG][.][yY][mM][lL]\")"
    "(regex #\"[bB][lL][oO][oO][dD]-[sS][eE][sS][sS][iI][oO][nN][sS]|[bB][lL][oO][oO][dD]-[sS][tT][aA][tT][eE]|[bB][lL][oO][oO][dD]-[aA][pP][pP][rR][oO][vV][aA][lL][sS]-[vV]1|[sS][eE][tT][tT][iI][nN][gG][sS][.][jJ][sS][oO][nN]\")"
    "(regex #\"[aA][uU][tT][hH][.][jJ][sS][oO][nN]|[kK][eE][yY][cC][hH][aA][iI][nN]|[kK][uU][bB][eE][cC][oO][nN][fF][iI][gG]|[pP][rR][iI][vV][aA][tT][eE]_[kK][eE][yY]\")"
    "(regex #\"[pP][rR][iI][vV][aA][tT][eE]-[kK][eE][yY]|[aA][pP][iI][kK][eE][yY]|[aA][pP][iI]_[kK][eE][yY]|[aA][pP][iI]-[kK][eE][yY]\")"
    "(regex #\"[sS][eE][cC][rR][eE][tT]|[tT][oO][kK][eE][nN]|[cC][rR][eE][dD][eE][nN][tT][iI][aA][lL]|[pP][aA][sS][sS][wW][dD]\")"
    "(regex #\"[pP][aA][sS][sS][wW][oO][rR][dD]|[cC][oO][oO][kK][iI][eE]|[kK][eE][yY][rR][iI][nN][gG]|[.][pP][eE][mM]\")"
    "(regex #\"[.][pP]12|[.][pP][fF][xX]|[.][kK][eE][yY]|[.][jJ][kK][sS]\")"
    "(regex #\"[.][kK][eE][yY][sS][tT][oO][rR][eE]|[.][kK][dD][bB][xX]|[.][eE][nN][vV]\")"
    ")))";

static int64_t ms_now(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC,&t);
    return t.tv_sec*1000LL+t.tv_nsec/1000000;
}

static int owned_entry(const struct stat *st) {
    return st->st_uid==geteuid() && !(st->st_mode & (0022 | S_ISUID | S_ISGID)) &&
           !(st->st_flags & UF_HIDDEN);
}

static int allowed_dir(int dir) {
    struct stat st;
    return dir>=0 && !fstat(dir,&st) && S_ISDIR(st.st_mode) && owned_entry(&st);
}

static int working_dir(char *base, const uint8_t *path, size_t n) {
    char raw[PATH_MAX], *part=raw;
    if (!n || n>=sizeof raw || memchr(path,0,n)) return -1;
    memcpy(raw,path,n); raw[n]=0;
    if (*part=='/') {
        size_t m=strlen(base);
        if (strncmp(part,base,m) || (part[m] && part[m]!='/')) return -1;
        part+=m;
        if (*part) part++;
    }
    int dir=open(".",O_RDONLY|O_DIRECTORY|O_CLOEXEC);
    while (allowed_dir(dir) && part) {
        char *name=strsep(&part,"/");
        if (!*name || !strcmp(name,".")) continue;
        if (name[0]=='.' || strchr(name,'\\') || strchr(name,':')) { close(dir); return -1; }
        int next=openat(dir,name,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
        close(dir);
        dir=next;
    }
    if (allowed_dir(dir)) return dir;
    if (dir>=0) close(dir);
    return -1;
}

/* SBPL resolves symlinks but cannot identify an existing hard link using
 * path rules alone. Inspect reachable entries without following links. */
static void fingerprint8(CC_SHA256_CTX *hash, const char *name, const struct stat *s) {
    if (!hash) return;
    CC_SHA256_Update(hash,name,(CC_LONG)strlen(name)+1);
    const uint64_t fields[]={s->st_dev,s->st_ino,s->st_mode,s->st_uid,s->st_nlink,s->st_flags,
        s->st_size,s->st_ctimespec.tv_sec,s->st_ctimespec.tv_nsec,s->st_mtimespec.tv_sec,s->st_mtimespec.tv_nsec};
    CC_SHA256_Update(hash,fields,sizeof fields);
}

static int regular_tree(int fd, int depth, int *remaining, CC_SHA256_CTX *hash, int git) {
    if (fd < 0) return 0;
    DIR *dir=fdopendir(fd);
    if (!dir) { close(fd); return 0; }
    int ok=0;
    for (;;) {
        errno=0;
        struct dirent *entry=readdir(dir);
        if (!entry) { ok=!errno; break; }
        const char *name=entry->d_name;
        if (name[0]=='.' || !strcmp(name,"node_modules")) {
            if (git && (!strcasecmp(name,".gitignore") || !strcasecmp(name,".gitattributes"))) {
                struct stat rule;
                if (fstatat(fd,name,&rule,AT_SYMLINK_NOFOLLOW) || !owned_entry(&rule) ||
                    !S_ISREG(rule.st_mode) || rule.st_nlink!=1) break;
            }
            continue;
        }
        if (--*remaining<0 || (0==(*remaining%128) && xk_interrupted())) break;
        struct stat st;
        if (fstatat(fd,name,&st,AT_SYMLINK_NOFOLLOW)) break;
        fingerprint8(hash,name,&st);
        if (S_ISLNK(st.st_mode)) {
            // Bind link text as well as inode/time. Never traverse a link.
            // Reachable in-tree targets also have their own entry; all other
            // destinations remain behind the test profile.
            if (hash) {
                char target[PATH_MAX];
                ssize_t n=readlinkat(fd,name,target,sizeof target);
                if (n<=0 || n>=(ssize_t)sizeof target) break;
                target[n]=0;
                CC_SHA256_Update(hash,target,(CC_LONG)n+1);
            }
            continue;
        }
        if (!owned_entry(&st)) break;
        if (S_ISDIR(st.st_mode)) {
            if (depth>=32 || !regular_tree(openat(fd,name,O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW),
                                            depth+1,remaining,hash,git)) break;
        } else if (!S_ISREG(st.st_mode) || st.st_nlink!=1) break;
    }
    closedir(dir);
    return ok;
}

#include "runner8.h"
#include "git8.h"
#include "build9.h"

/* Apple's /usr/bin/git is an xcode-select trampoline. For familiar read-only
 * invocations only, allow the signed system toolchain binary and metadata.
 * No compound, quoted or redirected command is eligible for this exception. */
static int git_read(const char *s) {
    const char *commands[]={"git status","git status --short","git status -s","git diff",
        "git diff --stat","git diff --check","git diff --cached","git diff --cached --stat",
        "git diff --staged","git diff --staged --stat","git diff --cached --check","git log --oneline","git branch","git rev-parse --is-inside-work-tree",
        "git rev-parse --show-toplevel","git ls-files",NULL};
    for (int i=0;commands[i];i++) if (!strcmp(s,commands[i])) return 1;
    return 0;
}

/* 0 success, 1 shell failure, -1 startup, -2 timeout, -3 cancellation,
 * -4 excessive output. Keep draining bounded output to avoid pipe deadlocks. */
int32_t xk_shell6(const uint8_t *command, size_t len, const uint8_t *work, size_t n,
                  uint64_t ms, int32_t grant, const uint8_t *ticket, size_t tn,
                  uint8_t *buf, size_t cap,
                  uint8_t *meta, size_t mcap) {
    char cmd[8193], cwd[PATH_MAX], root[PATH_MAX+16], private[PATH_MAX+24];
    const char *home=getenv("HOME"), *config=getenv("XIAOK_CONFIG_DIR");
    const int testing=grant==2,building=grant>=MAKE9 && grant<=PYTHON9;
    if ((grant!=1 && !testing && !building) || mcap<64 || !len || len>=sizeof cmd || memchr(command,0,len) ||
        !ms || ms>2147483647 || !home || home[0]!='/' || (config && config[0]!='/') ||
        !getcwd(cwd,sizeof cwd) || !strcmp(cwd,"/") || !strcmp(cwd,home)) return -1;
    int wrote=snprintf(private,sizeof private,"PRIVATE=%s%s",config?config:home,config?"":"/.xiaok");
    if (wrote<=0 || wrote>=(int)sizeof private) return -1;
    snprintf(root,sizeof root,"ROOT=%s",cwd);
    memcpy(cmd,command,len); cmd[len]=0;
    int git=git_read(cmd);
    int remaining=100000;
    struct runner8 runner;
    struct build9 build;
    if (building) {
        if (!tn || git) return -1;
    } else if (testing) {
        if (!tn || !measure8(cmd,work,n,cwd,&runner) || strlen(runner.identity)!=tn ||
            memcmp(ticket,runner.identity,tn)) return -5;
    } else if (tn || !strncmp(cmd,"python3",7) ||
               !regular_tree(open(".",O_RDONLY|O_DIRECTORY|O_CLOEXEC),0,&remaining,NULL,git)) return -1;
    int dir=working_dir(cwd,work,n);
    if (dir<0) return -1;
    int pipefd[2], diagnostic[2]={-1,-1}, result=-1;
    int git_status=git && !strncmp(cmd,"git status",10);
    char temp[96]="/private/tmp/xiaok-test8.XXXXXXXX";
    if (building) strlcpy(temp,"/private/tmp/xiaok-build9.XXXXXXXX",sizeof temp);
    int cleanup=0;
    struct stat scratch_id={0};
    if (pipe(pipefd)) { close(dir); return -1; }
    if (git && pipe(diagnostic)) { close(dir); close(pipefd[0]); close(pipefd[1]); return -1; }
    posix_spawn_file_actions_t actions;
    posix_spawnattr_t attr;
    if (posix_spawn_file_actions_init(&actions)) goto done;
    if (posix_spawnattr_init(&attr)) goto free_actions;
    if (posix_spawnattr_setflags(&attr,POSIX_SPAWN_SETPGROUP|POSIX_SPAWN_CLOEXEC_DEFAULT) ||
        posix_spawnattr_setpgroup(&attr,0) ||
        posix_spawn_file_actions_addopen(&actions,0,"/dev/null",O_RDONLY,0) ||
        posix_spawn_file_actions_adddup2(&actions,pipefd[1],1) ||
        posix_spawn_file_actions_adddup2(&actions,git?diagnostic[1]:pipefd[1],2)) goto free_attr;
    char build_cmd[sizeof cmd];
    if (building) {
        if (!mkdtemp(temp)) goto free_attr;
        if (lstat(temp,&scratch_id) || !owned_entry(&scratch_id) || !S_ISDIR(scratch_id.st_mode) ||
            (scratch_id.st_mode&0777)!=0700) { (void)rmdir(temp); goto free_attr; }
        cleanup=1;
        if (within9(cwd,temp)) goto free_attr;
        close(dir);
        dir=setup9(temp);
        if (dir<0) goto free_attr;
        if (!measure9(grant,cmd,work,n,cwd,&build,dir) || strlen(build.identity)!=tn ||
            memcmp(ticket,build.identity,tn)) { result=-5; goto free_attr; }
        strlcpy(build_cmd,cmd,sizeof build_cmd);
        if (!invocation9(&build,grant,build_cmd,temp)) goto free_attr;
    }
#if __MAC_OS_X_VERSION_MIN_REQUIRED >= 260000
    if (posix_spawn_file_actions_addfchdir(&actions,dir)) goto free_attr;
#else
    if (posix_spawn_file_actions_addfchdir_np(&actions,dir)) goto free_attr;
#endif
    char active[12288], git_dir[PATH_MAX+8], scratch[PATH_MAX+12];
    char *path="PATH=/usr/bin:/bin", *tmp="TMPDIR=/var/empty";
    char python[PATH_MAX+16],framework[PATH_MAX+16],tmp_env[PATH_MAX+16];
    if (snprintf(active,sizeof active,"%s%s%s",testing?python8:profile,hidden8,blocked8)>=(int)sizeof active) goto free_attr;
    struct metadata8 git_paths;
    const char *bin=NULL;
    if (testing) {
        if (!mkdtemp(temp)) goto free_attr;
        if (lstat(temp,&scratch_id) || !owned_entry(&scratch_id) || !S_ISDIR(scratch_id.st_mode) ||
            (scratch_id.st_mode&0777)!=0700) { (void)rmdir(temp); goto free_attr; }
        cleanup=1;
        if (!strncmp(temp,cwd,strlen(cwd)) && temp[strlen(cwd)]=='/') goto free_attr;
        snprintf(scratch,sizeof scratch,"SCRATCH=%s",temp);
        snprintf(python,sizeof python,"EXECUTABLE=%s",runner.executable);
        snprintf(framework,sizeof framework,"RUNTIME=%s",runner.runtime);
        snprintf(tmp_env,sizeof tmp_env,"TMPDIR=%s",temp);
        tmp=tmp_env;
        path="PATH=/var/empty";
    } else if (git) {
        bin="/Library/Developer/CommandLineTools/usr/bin/git";
        path="PATH=/Library/Developer/CommandLineTools/usr/bin:/usr/bin:/bin";
        if (access(bin,X_OK)) {
            bin="/Applications/Xcode.app/Contents/Developer/usr/bin/git";
            path="PATH=/Applications/Xcode.app/Contents/Developer/usr/bin:/usr/bin:/bin";
            if (access(bin,X_OK)) goto free_attr;
        }
        if (!trusted_system8(bin)) goto free_attr;
        if (!metadata8(cwd,&git_paths)) goto free_attr;
        int size=snprintf(active,sizeof active,
            "%s%s%s%s(allow file-read* file-map-executable process-exec (literal \"%s\"))"
            "(allow file-read* (literal (param \"GIT\")))%s"
            "(deny process-fork)(deny file-write* (subpath (param \"ROOT\")))"
            "(deny file-read* (subpath (param \"PRIVATE\")))",
            profile,hidden8,git_rules8,blocked8,bin,git_access8);
        if (size<1 || size>=(int)sizeof active) goto free_attr;
    }
    snprintf(git_dir,sizeof git_dir,"GIT=%s/.git",cwd);
    char *argv[40+EXCLUSIONS8]={"/usr/bin/sandbox-exec","-D",root,"-D",private,"-D",git_dir};
    size_t argc=7;
    if (testing) {
        argv[argc++]="-D"; argv[argc++]=scratch;
        argv[argc++]="-D"; argv[argc++]=python;
        argv[argc++]="-D"; argv[argc++]=framework;
    }
    if (git) {
        argv[argc++]="-D"; argv[argc++]=git_paths.admin;
        argv[argc++]="-D"; argv[argc++]=git_paths.common;
    }
    argv[argc++]="-p"; argv[argc++]=active;
    if (testing) {
        argv[argc++]=runner.executable;
        argv[argc++]="-I"; argv[argc++]="-B"; argv[argc++]="-S";
        argv[argc++]=cmd+8;
    } else if (git) {
        /* Direct fixed argv only. Never spawn a repository-supplied helper. */
        argv[argc++]=(char *)bin;
        argv[argc++]="--no-pager";
        char *rest=cmd+4;
        argv[argc++]=strsep(&rest," ");
        const char *verb=argv[argc-1];
        if (!strcmp(verb,"diff")) {
            argv[argc++]="--no-ext-diff";
            argv[argc++]="--no-textconv";
            argv[argc++]="--ignore-submodules=all";
        } else if (!strcmp(verb,"status")) argv[argc++]="--ignore-submodules=all";
        while (rest) argv[argc++]=strsep(&rest," ");
        if (!strcmp(verb,"status") || !strcmp(verb,"diff") || !strcmp(verb,"ls-files")) {
            argv[argc++]="--";
            for (size_t i=0;i<EXCLUSIONS8;++i) argv[argc++]=exclude8[i];
        }
    } else {
        argv[argc++]="/bin/sh";
        argv[argc++]="-c";
        argv[argc++]=cmd;
    }
    argv[argc]=NULL;
    char *env[]={path,"HOME=/var/empty","LC_ALL=C",tmp,"GIT_NO_LAZY_FETCH=1",
        "GIT_ALLOW_PROTOCOL=","GIT_TERMINAL_PROMPT=0",
        "GIT_CONFIG_GLOBAL=/dev/null","GIT_CONFIG_NOSYSTEM=1","GIT_OPTIONAL_LOCKS=0",
        "GIT_ATTR_NOSYSTEM=1","GIT_CONFIG_COUNT=5",
        "GIT_CONFIG_KEY_4=core.attributesFile","GIT_CONFIG_VALUE_4=/dev/null",
        "GIT_CONFIG_KEY_3=color.ui","GIT_CONFIG_VALUE_3=false","GIT_CONFIG_KEY_0=core.fsmonitor","GIT_CONFIG_VALUE_0=false",
        "GIT_CONFIG_KEY_1=core.hooksPath","GIT_CONFIG_VALUE_1=/dev/null",
        "GIT_CONFIG_KEY_2=core.excludesFile","GIT_CONFIG_VALUE_2=/dev/null",
        git?git_paths.admin:NULL,git?git_paths.common:NULL,git?git_paths.tree:NULL,NULL};
    pid_t pid=-1;
    char **program=building?build.argv:argv;
    const int spawned=!xk_interrupted() &&
        posix_spawn(&pid,program[0],&actions,&attr,program,building?build.env:env)==0 && pid>1;
    if (!spawned) goto free_attr;
    close(pipefd[1]); pipefd[1]=-1;
    if (git) { close(diagnostic[1]); diagnostic[1]=-1; }
    char errors[16384];
    size_t used=0,err_used=0;
    int status=0;
    struct pollfd streams[2]={{pipefd[0],POLLIN,0},{diagnostic[0],POLLIN,0}};
    int64_t expires=ms_now()+(int64_t)ms;
    for (;;) {
        if (xk_interrupted()) { result=-3; break; }
        int64_t left=expires-ms_now();
        if (left<=0) { result=-2; break; }
        siginfo_t info={0};
        if (waitid(P_PID,(id_t)pid,&info,WEXITED|WNOHANG|WNOWAIT)<0) {
            if (errno==EINTR) continue;
            /* ECHILD means the PID no longer identifies our unreaped child. */
            if (errno==ECHILD) goto free_attr;
            break;
        }
        int eof=streams[0].fd<0 && streams[1].fd<0;
        if (info.si_pid==pid && eof) { result=0; break; }
        int wait=eof?1:15;
        int rc=poll(streams,2,left<wait?(int)left:wait);
        if (rc<0) { if (errno==EINTR) continue; break; }
        if (!rc) {
            if (info.si_pid==pid) { result=0; break; }
            continue;
        }
        uint8_t block[8192];
        int i=streams[1].revents?1:0;
        ssize_t got=read(streams[i].fd,block,sizeof block);
        if (got<0 && errno==EINTR) continue;
        if (got<0) break;
        if (!got) { streams[i].fd=-1; continue; }
        if (i) {
            if ((size_t)got>sizeof errors-err_used) { result=-7; break; }
            memcpy(errors+err_used,block,(size_t)got);
            err_used+=(size_t)got;
        } else {
            if ((size_t)got>cap-used) { result=-4; break; }
            memcpy(buf+used,block,(size_t)got);
            used+=(size_t)got;
        }
    }
    /* Retain the unreaped leader as the process-group identity until cleanup. */
    (void)kill(-pid,SIGKILL);
    pid_t reaped;
    do { reaped=waitpid(pid,&status,0); } while (reaped<0 && errno==EINTR);
    if (reaped!=pid) { result=-1; goto free_attr; }
    int code=WIFEXITED(status)?WEXITSTATUS(status):128+WTERMSIG(status);
    if (!result && err_used && (!git_status || !ignored_status8(errors,err_used))) result=-7;
    if (!result && code) result=1;
    snprintf((char *)meta,mcap,"%d:%zu:%d",pid,used,code);
free_attr:
    posix_spawnattr_destroy(&attr);
free_actions:
    posix_spawn_file_actions_destroy(&actions);
done:
    if (cleanup) {
        struct stat current;
        if (lstat(temp,&current) || scratch_id.st_ino!=current.st_ino || scratch_id.st_dev!=current.st_dev ||
            !S_ISDIR(current.st_mode) || removefile(temp,NULL,REMOVEFILE_RECURSIVE)) result=-6;
        if (result==0 || result==1) {
            char again[PATH_MAX];
            if (!getcwd(again,sizeof again) || strcmp(cwd,again)) result=-5;
            else if (building) {
                if (!measure9(grant,cmd,work,n,cwd,&build,-1) ||
                    strlen(build.identity)!=tn || memcmp(ticket,build.identity,tn)) result=-5;
            } else if (!measure8(cmd,work,n,cwd,&runner) ||
                       strlen(runner.identity)!=tn || memcmp(ticket,runner.identity,tn)) result=-5;
        }
    }
    if (dir>=0) close(dir);
    close(pipefd[0]);
    if (pipefd[1]>=0) close(pipefd[1]);
    if (diagnostic[0]>=0) close(diagnostic[0]);
    if (diagnostic[1]>=0) close(diagnostic[1]);
    return result;
}
