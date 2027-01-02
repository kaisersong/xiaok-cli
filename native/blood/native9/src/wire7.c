/* macOS boundaries for local stdio extensions. Protocol parsing, policy,
 * manifest interpretation and the state machines live in Blood. */
#include <CommonCrypto/CommonDigest.h>
#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <mach-o/loader.h>
#include <poll.h>
#include <removefile.h>
#include <signal.h>
#include <spawn.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>
extern int xk_interrupted(void);
extern int xk_mirror_place7(int,const char *,const uint8_t *,size_t);
extern int xk_bundle_prepare7(const char *,const char *,const char *,int,char *,const char *);

#define MAXFRAME7 1048576
#define MAXWIRE7 (4*MAXFRAME7)

static int text7(char *out,size_t cap,const uint8_t *data,size_t n) {
    if(n>=cap || (n && memchr(data,0,n)))return 0;
    if(n)memcpy(out,data,n);
    out[n]=0;
    return 1;
}
static int64_t millis7(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC,&t);
    return (int64_t)t.tv_sec*1000+t.tv_nsec/1000000;
}

static int regular7(const struct stat *s) {
    return S_ISREG(s->st_mode) && (s->st_uid==0 || s->st_uid==geteuid()) &&
        s->st_nlink==1 && !(s->st_mode & 07022) && s->st_size>0 && s->st_size<=268435456;
}

static int source7(const char *name,int directory) {
    if(!name || name[0]!='/' || strlen(name)>=PATH_MAX)return -1;
    char buf[PATH_MAX];
    strcpy(buf,name);
    int dir=open("/",O_RDONLY|O_DIRECTORY|O_CLOEXEC);
    if(dir<0)return -1;
    char *next=buf+1;
    struct stat s;
    while(next){
        char *part=strsep(&next,"/");
        if(!*part || !strcmp(part,".") || !strcmp(part,".."))goto bad;
        int child=openat(dir,part,O_RDONLY|O_CLOEXEC|O_NOFOLLOW|O_NONBLOCK|(next?O_DIRECTORY:0));
        if(child<0)goto bad;
        close(dir);dir=child;
        if(fstat(dir,&s))goto bad;
        if((next || directory) && ((s.st_uid!=0 && s.st_uid!=geteuid()) ||
            ((s.st_mode&0022) && !(s.st_uid==0 && (s.st_mode&S_ISVTX)) &&
             !(s.st_uid==0 && s.st_gid==80 && !(s.st_mode&0002) && !strcmp(part,"Applications")))))goto bad;
    }
    if(directory ? !S_ISDIR(s.st_mode) : !regular7(&s))goto bad;
    return dir;
bad:
    close(dir);return -1;
}

int xk_dir_source7(const char *name){return source7(name,1);}

static int write_all7(int fd,const void *raw,size_t length) {
    const uint8_t *p=raw;
    while(length){
        ssize_t n=write(fd,p,length);
        if(n<0 && errno==EINTR)continue;
        if(n<=0)return 0;
        length-=(size_t)n;p+=n;
    }
    return 1;
}

static void hex7(const unsigned char *digest,char *out) {
    const char digits[]="0123456789abcdef";
    for(int i=0;i<32;++i){out[2*i]=digits[digest[i]>>4];out[2*i+1]=digits[digest[i]&15];}
    out[64]=0;
}

// Copy and hash from the very same checked descriptor. A local service never
// runs from a mutable plugin path. Only a native arm64 Mach-O executable qualifies.
static int hash7(const char *path,int executable,int sink,char *out) {
    int fd=source7(path,0);
    if(fd<0)return 0;
    struct stat a,b;
    int ok=0;
    if(fstat(fd,&a) || (executable && !(a.st_mode&0111)))goto done;
    CC_SHA256_CTX h;
    CC_SHA256_Init(&h);
    unsigned char bytes[65536+32],digest[32];
    size_t offset=0,carry=0;
    for(;;){
        ssize_t n=read(fd,bytes+carry,65536);
        if(n<0 && errno==EINTR)continue;
        if(n<0)goto done;
        if(!n)break;
        if(!offset && executable){
            struct mach_header_64 m;
            if((size_t)n<sizeof m)goto done;
            memcpy(&m,bytes,sizeof m);
            if(m.magic!=MH_MAGIC_64 || m.cputype!=CPU_TYPE_ARM64 || m.filetype!=MH_EXECUTE)goto done;
        }
        size_t size=carry+(size_t)n;
        if(executable && (memmem(bytes,size,"NODE_OPTIONS",12) || memmem(bytes,size,"node:internal/",14) ||
            memmem(bytes,size,"libnode.",8) || memmem(bytes,size,"NODE_MODULE_VERSION",19)))goto done;
        if(sink>=0 && !write_all7(sink,bytes+carry,(size_t)n))goto done;
        CC_SHA256_Update(&h,bytes+carry,(CC_LONG)n);
        offset+=(size_t)n;
        if(offset>(size_t)a.st_size || xk_interrupted())goto done;
        carry=size<32?size:32;
        memmove(bytes,bytes+size-carry,carry);
    }
    if(offset!=(size_t)a.st_size || fstat(fd,&b) || !regular7(&b) ||
       b.st_size!=a.st_size || b.st_mtimespec.tv_sec!=a.st_mtimespec.tv_sec ||
       b.st_mtimespec.tv_nsec!=a.st_mtimespec.tv_nsec)goto done;
    CC_SHA256_Final(digest,&h);hex7(digest,out);ok=1;
done:
    close(fd);return ok;
}

int32_t xk_hash7(const uint8_t *path,size_t n,int32_t executable,uint8_t *out,size_t length) {
    char p[PATH_MAX];
    return length>=65 && text7(p,sizeof p,path,n) && hash7(p,executable,-1,(char *)out);
}

static const char sandbox7[] =
    "(version 1)(deny default)"
    "(deny process-fork)(deny network*)"
    "(allow process-exec (literal (param \"PROGRAM\")))"
    "(allow sysctl-read (sysctl-name-prefix \"hw.\") (sysctl-name \"kern.osrelease\")"
    " (sysctl-name \"kern.osversion\") (sysctl-name \"kern.ostype\") (sysctl-name \"kern.osproductversion\"))"
    "(allow file-read* (literal \"/\") (literal \"/dev/null\") (literal \"/dev/urandom\")"
    " (literal \"/dev/random\") (subpath \"/usr/lib\") (subpath \"/System/Library\")"
    " (subpath \"/usr/share\") (literal (param \"PROGRAM\")) (literal (param \"TEMP\")))"
    "(allow file-map-executable (subpath \"/System/Library\") (subpath \"/usr/lib\")"
    " (literal (param \"PROGRAM\")))"
    "(allow file-write* (literal \"/dev/null\"))";

static struct {
    int fd,kind,sequence;
    pid_t pid;
    int64_t deadline;
    size_t start,end,total;
    unsigned char input[32768];
    struct stat folder;
    char work[PATH_MAX],program[PATH_MAX],key[65];
} wire7={.fd=-1};

static void clean7(void){
    struct stat current;
    if(wire7.work[0] && !lstat(wire7.work,&current) && current.st_ino==wire7.folder.st_ino &&
       current.st_dev==wire7.folder.st_dev && S_ISDIR(current.st_mode) && current.st_uid==geteuid())
        (void)removefile(wire7.work,NULL,REMOVEFILE_RECURSIVE);
    memset(&wire7,0,sizeof wire7);wire7.fd=-1;
}
void xk_wire_close7(void) {
    if(wire7.fd>=0)close(wire7.fd);
    if(wire7.pid>1){
        pid_t p=wire7.pid;
        int status;
        for(int i=0;i<12;i++){
            pid_t r=waitpid(p,&status,WNOHANG);
            if(r==p || (r<0 && errno==ECHILD)){clean7();return;}
            (void)poll(NULL,0,5);
        }
        // The direct child is still unreaped, so this group cannot be reused.
        (void)kill(-p,SIGKILL);
        while(waitpid(p,&status,0)<0 && errno==EINTR){}
    }
    clean7();
}

static int active7(void){
    if(wire7.pid<=1 || wire7.fd<0)return 0;
    int status;
    pid_t r;
    do{r=waitpid(wire7.pid,&status,WNOHANG);}while(r<0 && errno==EINTR);
    if(r==0)return 1;
    wire7.pid=0;xk_wire_close7();return 0;
}

int32_t xk_wire_kind7(void) {return active7()?wire7.kind:0;}

int32_t xk_wire_open7(int32_t kind,const uint8_t *path,size_t pn,const uint8_t *digest,size_t dn,
                      const uint8_t *arg,size_t an,const uint8_t *key,size_t kn) {
    char file[PATH_MAX],args[16385],actual[65],expected[65];
    if((kind!=1 && kind!=2 && kind!=3) || dn!=64 || kn!=64 ||
       !text7(file,sizeof file,path,pn) || !text7(args,sizeof args,arg,an) ||
       !text7(expected,sizeof expected,digest,dn))return 0;
    if(active7() && kind==wire7.kind && !memcmp(key,wire7.key,64)){
        if(hash7(file,1,-1,actual) && !strcmp(actual,expected))return 2;
        xk_wire_close7();return 0;
    }
    xk_wire_close7();
    char folder[]="/private/tmp/xiaok-svc.XXXXXXXX";
    if(!mkdtemp(folder))return 0;
    if(lstat(folder,&wire7.folder)){rmdir(folder);return 0;}
    strcpy(wire7.work,folder);
    char stage[PATH_MAX],script[PATH_MAX],bundle_sandbox[4096];
    const char *policy=sandbox7;
    snprintf(stage,sizeof stage,"%s",folder);
    if(kind==3){
        char *rest=args,*source=strsep(&rest,"\n"),*runtime=strsep(&rest,"\n"),*server=strsep(&rest,"\n");
        if(!runtime || !server || !rest || strlen(rest)!=64 || strlen(server)>64 ||
           strlen(runtime)>PATH_MAX-70 || !*source || !*runtime || !*server){clean7();return 0;}
        char expected_python[PATH_MAX],calculated[65];
        snprintf(expected_python,sizeof expected_python,"%s/bundled-python/darwin-arm64/python/bin/python3.11",runtime);
        if(strcmp(file,expected_python)){clean7();return 0;}
        int dst=open(folder,O_RDONLY|O_NOFOLLOW|O_DIRECTORY|O_CLOEXEC);
        if(dst<0){clean7();return 0;}
        int ok=!mkdirat(dst,"bin",0700) && !mkdirat(dst,"run",0700) &&
            xk_bundle_prepare7(source,runtime,server,dst,calculated,rest);
        close(dst);
        if(!ok){clean7();return 0;}
        snprintf(stage,sizeof stage,"%s/run",folder);
        snprintf(script,sizeof script,"%s/plugin/mcp-servers/%s/server.py",folder,server);
        snprintf(wire7.program,sizeof wire7.program,"%s/bin/python3.11",folder);
        int size=snprintf(bundle_sandbox,sizeof bundle_sandbox,"%s"
            "(allow file-read* (subpath (param \"TEMP\")))"
            "(allow file-map-executable (subpath (param \"TEMP\")))"
            "(deny file-map-executable (subpath (param \"STAGE\")))"
            "(allow file-write* (subpath (param \"STAGE\")))"
            "(deny file-write* (literal (param \"STAGE\")))(deny file-link)",sandbox7);
        if(size<0 || (size_t)size>=sizeof bundle_sandbox){clean7();return 0;}
        policy=bundle_sandbox;
    } else {
        snprintf(wire7.program,sizeof wire7.program,"%s/service",folder);
        if(kind==2) {
            snprintf(stage,sizeof stage,"%s/documents",folder);
            if(mkdir(stage,0700)){clean7();return 0;}
            int n=snprintf(bundle_sandbox,sizeof bundle_sandbox,
                "%s(allow file-read* (subpath (param \"STAGE\")))",sandbox7);
            if(n<=0 || n>=(int)sizeof bundle_sandbox){clean7();return 0;}
            policy=bundle_sandbox;
        }
    }
    int out=open(wire7.program,O_WRONLY|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0500);
    if(out<0){clean7();return 0;}
    int copied=hash7(file,1,out,actual);
    int closed=close(out);
    if(!copied || closed || strcmp(expected,actual)){clean7();return 0;}
    int sv[2],result=0,one=1;
    if(socketpair(AF_UNIX,SOCK_STREAM,0,sv)){clean7();return 0;}
    if(sv[0]<3 || sv[1]<3 || setsockopt(sv[0],SOL_SOCKET,SO_NOSIGPIPE,&one,sizeof one) ||
       fcntl(sv[0],F_SETFL,O_NONBLOCK))goto done;
    posix_spawn_file_actions_t actions;
    posix_spawnattr_t attrs;
    if(posix_spawn_file_actions_init(&actions))goto done;
    if(posix_spawnattr_init(&attrs))goto free_actions;
    char program[PATH_MAX+16],tmp[PATH_MAX+16],home[PATH_MAX+16],temp[PATH_MAX+16];
    snprintf(program,sizeof program,"PROGRAM=%s",wire7.program);
    snprintf(tmp,sizeof tmp,"TEMP=%s",folder);
    char run[PATH_MAX+16];
    snprintf(run,sizeof run,"STAGE=%s",stage);
    snprintf(home,sizeof home,"HOME=%s",stage);
    snprintf(temp,sizeof temp,"TMPDIR=%s",stage);
    char *env[]={"PATH=",home,temp,"LANG=en_US.UTF-8","LC_ALL=en_US.UTF-8",NULL};
    char *argv[50]={"/usr/bin/sandbox-exec","-D",program,"-D",tmp,"-D",run,"-p",(char *)policy,wire7.program};
    int count=10;
    if(kind==3){argv[count++]="-I";argv[count++]="-B";argv[count++]=script;}
    char *next=an && kind!=3?args:NULL;
    while(next){
        char *word=strsep(&next,"\n");
        if(!*word || count>=44)goto free_attr;
        argv[count++]=word;
    }
    argv[count]=NULL;
    pid_t pid;
    if(posix_spawnattr_setflags(&attrs,POSIX_SPAWN_CLOEXEC_DEFAULT|POSIX_SPAWN_SETPGROUP) ||
       posix_spawnattr_setpgroup(&attrs,0) ||
       posix_spawn_file_actions_adddup2(&actions,sv[1],0) ||
       posix_spawn_file_actions_adddup2(&actions,sv[1],1) ||
       posix_spawn_file_actions_addopen(&actions,2,"/dev/null",O_WRONLY,0) ||
#if __MAC_OS_X_VERSION_MIN_REQUIRED >= 260000
       posix_spawn_file_actions_addchdir(&actions,stage) ||
#else
       posix_spawn_file_actions_addchdir_np(&actions,stage) ||
#endif
       posix_spawn(&pid,argv[0],&actions,&attrs,argv,env))goto free_attr;
    wire7.pid=pid;wire7.fd=sv[0];sv[0]=-1;wire7.kind=kind;
    memcpy(wire7.key,key,64);result=1;
free_attr:
    posix_spawnattr_destroy(&attrs);
free_actions:
    posix_spawn_file_actions_destroy(&actions);
done:
    if(sv[0]>=0)close(sv[0]);
    close(sv[1]);
    if(!result)clean7();
    return result;
}

int32_t xk_wire_begin7(uint64_t timeout) {
    if(!active7() || timeout<50 || timeout>60000 || wire7.sequence>=1000000000)return 0;
    wire7.deadline=millis7()+(int64_t)timeout;
    wire7.total=0;
    return ++wire7.sequence;
}

static int wait_io7(short event) {
    if(wire7.fd<0)return 0;
    for(;;){
        int64_t left=wire7.deadline-millis7();
        if(left<=0 || xk_interrupted())return 0;
        struct pollfd p={.fd=wire7.fd,.events=event};
        int r=poll(&p,1,left>25?25:(int)left);
        if(r>0)return (p.revents&event)!=0;
        if(r<0 && errno!=EINTR)return 0;
    }
}
int32_t xk_wire_send7(const uint8_t *bytes,size_t n) {
    if(!n || n>2*MAXFRAME7)return 0;
    while(n){
        if(!wait_io7(POLLOUT))return 0;
        ssize_t sent=send(wire7.fd,bytes,n,0);
        if(sent<0 && (errno==EINTR || errno==EAGAIN))continue;
        if(sent<=0)return 0;
        n-=(size_t)sent;bytes+=sent;
    }
    return 1;
}

// Read one LF-terminated line, or an exact byte count. Never consume the next
// frame accidentally. Header syntax and JSON validation belong to Blood.
int32_t xk_wire_read7(int32_t exact,uint8_t *out,size_t max) {
    if(!max || max>MAXFRAME7 || wire7.fd<0)return -1;
    size_t have=0;
    while(have<max){
        if(wire7.start==wire7.end){
            if(!wait_io7(POLLIN))return -1;
            ssize_t received=recv(wire7.fd,wire7.input,sizeof wire7.input,0);
            if(received<0 && (errno==EINTR || errno==EAGAIN))continue;
            if(received<=0)return -1;
            wire7.start=0;wire7.end=(size_t)received;
        }
        size_t n=wire7.end-wire7.start;
        if(n>max-have)n=max-have;
        const unsigned char *p=wire7.input+wire7.start;
        const unsigned char *lf=exact?NULL:memchr(p,'\n',n);
        if(lf)n=(size_t)(lf-p)+1;
        if(wire7.total+n>MAXWIRE7)return -1;
        memcpy(out+have,p,n);
        wire7.start+=n;have+=n;wire7.total+=n;
        if(lf)return (int32_t)have;
    }
    return exact?(int32_t)have:-1;
}

// The language server sees only the captured document and approved local
// includes. No project metadata, compile commands, environment or hidden files.
int32_t xk_mirror7(const uint8_t *path,size_t n,const uint8_t *bytes,size_t size,
                   uint8_t *out,size_t cap) {
    if(wire7.kind!=2 || size>1048576 || n>=PATH_MAX || cap<128)return 0;
    char root[PATH_MAX],file[PATH_MAX];
    int count=snprintf(root,sizeof root,"%s/documents",wire7.work);
    if(count<=0 || count>=(int)sizeof root || (size_t)count>=cap || !text7(file,sizeof file,path,n))return 0;
    if(n){
        int dir=open(root,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
        if(dir<0)return 0;
        int ok=xk_mirror_place7(dir,file,bytes,size);
        close(dir);
        if(!ok)return 0;
    }
    memcpy(out,root,(size_t)count);
    return count;
}
