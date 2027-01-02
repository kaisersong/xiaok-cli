/* Workers use the same executable. A private socket, never argv or a shell,
 * carries the task and result. No worker is shared across CLI sessions. */
#include <sys/socket.h>
#include <sys/wait.h>
#include <sys/time.h>
#include <mach-o/dyld.h>
#include <limits.h>
#include <errno.h>
#include <poll.h>
#include <signal.h>
#include <spawn.h>
#include <stdint.h>
#include <stdlib.h>
#include <unistd.h>
#include <string.h>
#include <fcntl.h>
#include <stdio.h>
extern int xk_interrupted(void);
enum { SLOTS6=8, MAX6=1048576 };
typedef struct { pid_t pid; int fd; size_t len; uint8_t *data; } Worker6;
static Worker6 jobs6[SLOTS6];
static Worker6 *lookup6(int slot) {
    if(slot<1||slot>SLOTS6||jobs6[slot-1].pid<=0) return NULL;
    return &jobs6[slot-1];
}
static int send6(int fd,const uint8_t *data,size_t n) {
    if(!n || n>MAX6 || memchr(data,'\n',n)) return 0;
    while(n) {
        ssize_t r=send(fd,data,n,0);
        if(r<=0) return 0;
        data+=r;n-=(size_t)r;
    }
    return send(fd,"\n",1,0)==1;
}
int32_t xk_crew_receive(uint8_t *data,size_t cap,int32_t initial) {
    size_t len=0;
    while(len<cap) {
        struct pollfd p={.fd=0,.events=POLLIN};
        int ok=poll(&p,1,initial||len?3000:0);
        if(!ok && !initial && !len) return 0;
        if(ok<=0||!(p.revents&POLLIN)) return -1;
        ssize_t count=recv(0,data+len,cap-len,MSG_PEEK);
        if(count<=0) return -1;
        uint8_t *end=memchr(data+len,'\n',(size_t)count);
        size_t take=end?(size_t)(end-data-len)+1:(size_t)count;
        ssize_t got=read(0,data+len,take);
        if(got<=0) return -1;
        len+=(size_t)got;
        if(data[len-1]=='\n') return (int32_t)len-1;
    }
    return -1;
}
void xk_crew_stop(int32_t slot) {
    Worker6 *w=lookup6(slot);
    if(!w) return;
    int status;
    close(w->fd);
    pid_t exited;
    do {exited=waitpid(w->pid,&status,WNOHANG);} while(exited<0 && errno==EINTR);
    if(exited==0) {
        (void)kill(w->pid,SIGKILL);
        while(waitpid(w->pid,&status,0)<0 && errno==EINTR){}
    }
    free(w->data);memset(w,0,sizeof *w);
}
void xk_crew_close(void) {
    for(int i=1;i<=SLOTS6;i++) xk_crew_stop(i);
}
// A separate binary frame comes first. Never peek past a line into a credential.
int32_t xk_crew_token(uint8_t *data,size_t cap) {
    uint32_t len=0;
    struct timeval tv={.tv_sec=3};
    if(setsockopt(0,SOL_SOCKET,SO_RCVTIMEO,&tv,sizeof tv)||
       recv(0,&len,sizeof len,MSG_WAITALL)!=sizeof len||len>cap) return -1;
    if(len && recv(0,data,len,MSG_WAITALL)!=len) return -1;
    return (int32_t)len;
}
int32_t xk_crew_start(const uint8_t *input,size_t n,const uint8_t *token,size_t count) {
    if(count>16384) return 0;
    const uint32_t len=(uint32_t)count;
    const char *home=getenv("HOME"),*cfg=getenv("XIAOK_CONFIG_DIR");
    char owner[PATH_MAX+16],root[PATH_MAX+32];
    if(!home || home[0]!='/' || strlen(home)>=PATH_MAX ||
        (cfg && (cfg[0]!='/' || strlen(cfg)>=PATH_MAX))) return 0;
    snprintf(owner,sizeof owner,"HOME=%s",home);
    if(cfg) snprintf(root,sizeof root,"XIAOK_CONFIG_DIR=%s",cfg);
    char *clean[]={owner,"PATH=","LANG=zh_CN.UTF-8",cfg?root:NULL,NULL};
    int i=0;
    while(i<SLOTS6 && jobs6[i].pid) ++i;
    if(i==SLOTS6||n>=MAX6) return 0;
    char path[PATH_MAX],actual[PATH_MAX];
    uint32_t cap=sizeof path;
    if(_NSGetExecutablePath(path,&cap)||!realpath(path,actual)) return 0;
    int fd[2];
    if(socketpair(AF_UNIX,SOCK_STREAM,0,fd)) return 0;
    int ok=0,one=1;
    struct timeval tv={.tv_sec=3};
    if(fd[0]<3||fd[1]<3||setsockopt(fd[0],SOL_SOCKET,SO_NOSIGPIPE,&one,sizeof one)||
        setsockopt(fd[0],SOL_SOCKET,SO_SNDTIMEO,&tv,sizeof tv)) goto done;
    posix_spawn_file_actions_t actions;
    posix_spawnattr_t a;
    if(posix_spawn_file_actions_init(&actions)) goto done;
    if(posix_spawnattr_init(&a)) goto free_act;
    char *args[]={actual,"--blood-worker",NULL};
    pid_t child;
    if(posix_spawnattr_setflags(&a,POSIX_SPAWN_CLOEXEC_DEFAULT|POSIX_SPAWN_SETPGROUP)||
       posix_spawnattr_setpgroup(&a,0)||
       posix_spawn_file_actions_adddup2(&actions,fd[1],0)||
       posix_spawn_file_actions_adddup2(&actions,fd[1],1)||
       posix_spawn_file_actions_addopen(&actions,2,"/dev/null",O_WRONLY,0)||
       posix_spawn(&child,actual,&actions,&a,args,clean)) goto free_attr;
    jobs6[i]=(Worker6){.pid=child,.fd=fd[0],.data=malloc(MAX6)};
    close(fd[1]);fd[1]=-1;
    if(jobs6[i].data && send(fd[0],&len,sizeof len,0)==sizeof len &&
       (!len || send(fd[0],token,len,0)==len) && send6(fd[0],input,n)) ok=i+1;
    else xk_crew_stop(i+1);
    fd[0]=-1;
free_attr: posix_spawnattr_destroy(&a);
free_act: posix_spawn_file_actions_destroy(&actions);
done:
    if(fd[0]>=0) close(fd[0]);
    if(fd[1]>=0) close(fd[1]);
    return ok;
}
int32_t xk_crew_send(int32_t slot,const uint8_t *bytes,size_t n) {
    Worker6 *w=lookup6(slot);
    return w && send6(w->fd,bytes,n);
}
int32_t xk_crew_poll(int32_t slot,int32_t ms,uint8_t *out,size_t cap) {
    Worker6 *w=lookup6(slot);
    if(!w || ms<0 || ms>100) return -1;
    if(xk_interrupted()) return -2;
    struct pollfd p={.fd=w->fd,.events=POLLIN};
    int rc=poll(&p,1,ms);
    if(rc<=0) return rc==0 || errno==EINTR ? 0 : -1;
    ssize_t got=read(w->fd,w->data+w->len,MAX6-w->len);
    if(got>0) {
        w->len+=(size_t)got;
        if(w->len<MAX6) return 0;
    }
    int status=0;
    if(got!=0) {xk_crew_stop(slot);return -1;}
    pid_t reaped;
    do {reaped=waitpid(w->pid,&status,0);} while(reaped<0 && errno==EINTR);
    int32_t len=-1;
    if(reaped==w->pid && WIFEXITED(status) && WEXITSTATUS(status)==0 && w->len && w->len<=cap){
        memcpy(out,w->data,w->len);len=(int32_t)w->len;
    }
    close(w->fd);free(w->data);memset(w,0,sizeof *w);
    return len;
}
