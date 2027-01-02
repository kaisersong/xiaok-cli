/* One local scheduler lease per (private profile, project). No command socket,
 * signal by stored PID, launch agent or external interpreter. */
#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <mach-o/dyld.h>
#include <poll.h>
#include <signal.h>
#include <spawn.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/file.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/wait.h>
#include <unistd.h>

extern int xk_state_open7(const uint8_t *,size_t,int);
extern int32_t xk_signal(void);
struct lease7 {
    uint32_t version, pid;
    uint8_t generation[24], stop[24];
};
static struct lease7 self7;
static int leased7=-1, directory7=-1;
static char filename7[80];
static uint8_t profile7[PATH_MAX];
static size_t profile_size7;
static struct stat project7;

static int owned7(const struct stat *s) {
    return S_ISREG(s->st_mode) && s->st_uid==geteuid() && s->st_nlink==1 &&
        (s->st_mode & 07777)==0600;
}
static int inode7(const struct stat *a,const struct stat *b) {
    return a->st_dev==b->st_dev && a->st_ino==b->st_ino &&
        a->st_birthtimespec.tv_sec==b->st_birthtimespec.tv_sec &&
        a->st_birthtimespec.tv_nsec==b->st_birthtimespec.tv_nsec;
}
static int bound7(int fd,int dir,const char *name) {
    struct stat a,b;
    return !fstat(fd,&a) && !fstatat(dir,name,&b,AT_SYMLINK_NOFOLLOW) &&
        owned7(&a) && owned7(&b) && inode7(&a,&b);
}

int32_t xk_identity7(const uint8_t *base,size_t n,uint8_t *out,size_t capacity) {
    int dir=xk_state_open7(base,n,0);
    if(dir<0)return 0;
    struct stat d,c;
    int ok=!fstat(dir,&d) && !stat(".",&c) && S_ISDIR(c.st_mode) &&
        c.st_uid==geteuid() && !(c.st_mode&0022);
    close(dir);
    if(!ok)return 0;
    int used=snprintf((char *)out,capacity,"%d:%llu:%lld:%ld:%d:%llu:%lld:%ld",
        d.st_dev,(unsigned long long)d.st_ino,(long long)d.st_birthtimespec.tv_sec,d.st_birthtimespec.tv_nsec,
        c.st_dev,(unsigned long long)c.st_ino,(long long)c.st_birthtimespec.tv_sec,c.st_birthtimespec.tv_nsec);
    return used>0 && (size_t)used<capacity ? used:0;
}

void xk_drop7(void) {
    if(leased7>=0)close(leased7);
    if(directory7>=0)close(directory7);
    leased7=directory7=-1;
}

int xk_stopped7(void) {
    if(leased7<0)return 0;
    struct lease7 value;
    return pread(leased7,&value,sizeof value,0)!=sizeof value ||
        memcmp(&self7,&value,offsetof(struct lease7,stop))!=0 ||
        !memcmp(value.generation,value.stop,sizeof value.stop) || !bound7(leased7,directory7,filename7);
}

int32_t xk_wait7(int32_t ms) {
    if(leased7<0 || ms<0 || ms>5000)return 0;
    if(ms>0 && !xk_signal() && !xk_stopped7()) (void)poll(NULL,0,ms);
    if(xk_signal() || xk_stopped7())return 0;
    int dir=xk_state_open7(profile7,profile_size7,0);
    if(dir<0)return 0;
    struct stat a,b,c;
    int ok=!fstat(dir,&a) && !fstat(directory7,&b) && inode7(&a,&b) &&
        !stat(".",&c) && inode7(&c,&project7);
    close(dir);
    return ok;
}

// op 0 probe, 1 become owner, 2 request that the observed generation stop.
// The pid is a display value. No action targets a process by this number.
int32_t xk_lease7(const uint8_t *base,size_t n,const uint8_t *key,size_t len,int32_t op) {
    if(leased7>=0 || n<2 || n>=sizeof profile7 || len!=64 || op<0 || op>2)return -1;
    for(size_t i=0;i<len;i++)if(!((key[i]>='0'&&key[i]<='9')||(key[i]>='a'&&key[i]<='f')))return -1;
    int dir=xk_state_open7(base,n,op==1);
    if(dir<0)return dir==-2 && op!=1?0:-1;
    memcpy(filename7,key,len);memcpy(filename7+len,".daemon",8);
    int fd=openat(dir,filename7,O_CLOEXEC|O_NOFOLLOW|O_NONBLOCK|O_RDWR|(op==1?O_CREAT:0),0600);
    if(fd<0){int e=errno;close(dir);return op!=1 && e==ENOENT?0:-1;}
    int result=-1;
    if(!bound7(fd,dir,filename7))goto done;
    if(!flock(fd,LOCK_EX|LOCK_NB)){
        if(op!=1){result=0;goto done;}
        memset(&self7,0,sizeof self7);
        self7.version=7;self7.pid=(uint32_t)getpid();
        arc4random_buf(self7.generation,sizeof self7.generation);
        if(stat(".",&project7) || project7.st_uid!=geteuid() || (project7.st_mode&0022) ||
           !bound7(fd,dir,filename7) || ftruncate(fd,0) ||
           pwrite(fd,&self7,sizeof self7,0)!=sizeof self7 || fsync(fd))goto done;
        memcpy(profile7,base,n);profile_size7=n;
        leased7=fd;directory7=dir;
        return (int32_t)getpid();
    }
    if(errno!=EWOULDBLOCK || op==1)goto done;
    struct lease7 value;
    if(pread(fd,&value,sizeof value,0)!=sizeof value || value.version!=7 ||
        value.pid<=1 || value.pid>INT32_MAX || !bound7(fd,dir,filename7))goto done;
    result=(int)value.pid;
    if(op==2){
        result=-1;
        if(pwrite(fd,value.generation,sizeof value.generation,offsetof(struct lease7,stop))!=sizeof value.generation)
            goto done;
        for(int i=0;i<150;i++){
            if(!flock(fd,LOCK_EX|LOCK_NB)){result=0;break;}
            if(errno!=EWOULDBLOCK)break;
            struct lease7 current;
            if(pread(fd,&current,sizeof current,0)!=sizeof current ||
               memcmp(value.generation,current.generation,sizeof current.generation))break;
            (void)poll(NULL,0,20);
        }
    }
done:
    close(fd);close(dir);return result;
}

// Child must first own the actual lock and then receive an acknowledgement.
static int exchange7(int fd,int child) {
    const uint8_t ready=7,ack=1;
    uint8_t reply=0;
    int one=1;
    struct pollfd f={.fd=fd,.events=POLLIN};
    uid_t uid; gid_t gid;
    if(getpeereid(fd,&uid,&gid) || uid!=geteuid() ||
       setsockopt(fd,SOL_SOCKET,SO_NOSIGPIPE,&one,sizeof one))return 0;
    if(child && send(fd,&ready,1,0)!=1)return 0;
    if(poll(&f,1,4000)<=0 || recv(fd,&reply,1,0)!=1)return 0;
    return child ? reply==ack : reply==ready && send(fd,&ack,1,0)==1;
}

int32_t xk_handshake7(void) {
    if(leased7<0)return 0;
    int ok=exchange7(3,1);
    close(3);
    return ok;
}

int32_t xk_detach7(const uint8_t *model,size_t n,int32_t tailnet,uint64_t timeout) {
    const char *home=getenv("HOME"),*cfg=getenv("XIAOK_CONFIG_DIR");
    if(!home || home[0]!='/' || strlen(home)>=PATH_MAX ||
       (cfg && (cfg[0]!='/' || strlen(cfg)>=PATH_MAX)) ||
       n>256 || (n && (memchr(model,0,n) || model[0]=='-')))return -1;
    char own[PATH_MAX+16],root[PATH_MAX+32],id[257],ms[32];
    snprintf(own,sizeof own,"HOME=%s",home);
    if(cfg)snprintf(root,sizeof root,"XIAOK_CONFIG_DIR=%s",cfg);
    if(n)memcpy(id,model,n);
    id[n]=0;snprintf(ms,sizeof ms,"%llu",(unsigned long long)timeout);
    char *clean[]={own,"PATH=","LANG=zh_CN.UTF-8",cfg?root:NULL,NULL};
    char path[PATH_MAX],actual[PATH_MAX];
    uint32_t cap=sizeof path;
    if(_NSGetExecutablePath(path,&cap) || !realpath(path,actual))return -1;
    char *args[]={actual,"daemon","serve","--child","--timeout-ms",ms,NULL,NULL,NULL,NULL};
    int index=6;
    if(n){args[index++]="-m";args[index++]=id;}
    if(tailnet)args[index++]="--allow-tailnet-http";
    int fds[2];
    if(socketpair(AF_UNIX,SOCK_STREAM,0,fds))return -1;
    int result=-1;
    posix_spawn_file_actions_t actions;
    posix_spawnattr_t attr;
    if(fds[0]<3 || fds[1]<3 || posix_spawn_file_actions_init(&actions))goto done;
    if(posix_spawnattr_init(&attr))goto free_actions;
    pid_t child;
    if(posix_spawnattr_setflags(&attr,POSIX_SPAWN_CLOEXEC_DEFAULT|POSIX_SPAWN_SETSID) ||
       posix_spawn_file_actions_adddup2(&actions,fds[1],3) ||
       posix_spawn_file_actions_addopen(&actions,0,"/dev/null",O_RDONLY,0) ||
       posix_spawn_file_actions_addopen(&actions,1,"/dev/null",O_WRONLY,0) ||
       posix_spawn_file_actions_addopen(&actions,2,"/dev/null",O_WRONLY,0) ||
       posix_spawn(&child,actual,&actions,&attr,args,clean))goto free_attr;
    close(fds[1]);fds[1]=-1;
    if(exchange7(fds[0],0))result=child;
    else {
        // Only this un-reaped direct child, never a pid from a file.
        (void)kill(child,SIGKILL);
        while(waitpid(child,NULL,0)<0 && errno==EINTR){}
    }
free_attr:
    posix_spawnattr_destroy(&attr);
free_actions:
    posix_spawn_file_actions_destroy(&actions);
done:
    close(fds[0]);if(fds[1]>=0)close(fds[1]);return result;
}

// Convert a wall-clock time on the next local calendar day. Reject DST
// gaps rather than silently moving a reminder to an unintended hour.
#include <time.h>
uint64_t xk_tomorrow7(uint64_t now,uint64_t hour,uint64_t minute) {
    if(hour>23 || minute>59 || now>9000000000000ULL)return 0;
    time_t base=(time_t)(now/1000);
    struct tm wall;
    if(!localtime_r(&base,&wall))return 0;
    wall.tm_mday++;
    wall.tm_hour=(int)hour;wall.tm_min=(int)minute;wall.tm_sec=0;wall.tm_isdst=-1;
    time_t result=mktime(&wall);
    if(result<=base || wall.tm_hour!=(int)hour || wall.tm_min!=(int)minute)return 0;
    return (uint64_t)result*1000;
}
