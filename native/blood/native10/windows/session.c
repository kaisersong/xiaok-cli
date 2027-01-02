/* Private per-session leases survive atomic replacements. The lease file is
 * kernel-deleted on close (including crash), never force-unlocked by PID. */
#include "host.h"
#include <time.h>

enum {INVALID=1,MISSING,BUSY,UNSAFE,TOO_LARGE,IO,DENIED};
static int hex_id(XIN(id),int uuid) {
    if(id_n!=(uuid?36:64))return 0;
    for(size_t i=0;i<id_n;i++){
        if(uuid&&(i==8||i==13||i==18||i==23)){
            if(id[i]!='-')return 0;
        }else if(!(id[i]>='0'&&id[i]<='9')&&!(id[i]>='a'&&id[i]<='f'))return 0;
    }
    return !uuid||(id[14]=='4'&&strchr("89ab",id[19])!=NULL);
}
static int state_dir(Dir *d,XIN(base),const wchar_t *bucket,int create) {
    Path p,expected,cwd;
    if(!profile10(&expected)||!cwd10(&cwd)||in10(expected.s,cwd.s)||in10(cwd.s,expected.s)||
       !utf16(base,base_n,p.s,COUNT(p.s)))return -1;
    for(wchar_t *v=p.s;*v;v++)if(*v=='/')*v='\\';
    if(CompareStringOrdinal(p.s,-1,expected.s,-1,TRUE)!=CSTR_EQUAL)return -1;
    int r=take10(d,&p,PROFILE,create>0);
    if(r!=1)return r;
    r=descend10(d,bucket,PRIVATE,create>=0);
    if(r!=1)drop10(d);
    return r;
}
static int db_path(Path *out,const Dir *d,XIN(id),int uuid,const wchar_t *suffix){
    if(!d->count||!hex_id(id,id_n,uuid))return 0;
    wchar_t name[90];
    if(id_n+wcslen(suffix)>=COUNT(name)||!utf16(id,id_n,name,COUNT(name)))return 0;
    wcscat(name,suffix);*out=d->path;
    return join10(out,name);
}
static int problem;
static struct {
    Dir dir;
    Path file;
    HANDLE lease;
    Stamp previous;
    int exists;
} session;
static int fail(int reason){problem=reason;return -1;}
int32_t xk_session_error(int32_t code){if(code)problem=code;return problem;}
void xk_session_close(void){
    DROP(session.lease);drop10(&session.dir);memset(&session,0,sizeof session);
}
int32_t xk_session_root(XIN(base),XIN(scope),int32_t create) {
    if(session.dir.count)return fail(BUSY);
    wchar_t key[65];
    if(!hex_id(scope,scope_n,0)||!utf16(scope,scope_n,key,COUNT(key)))return fail(INVALID);
    int r=state_dir(&session.dir,base,base_n,L"blood-sessions",create);
    if(r==1)r=descend10(&session.dir,key,PRIVATE,create>=0);
    if(r!=1){xk_session_close();return fail(r?UNSAFE:MISSING);}
    problem=0;return 0;
}
int32_t xk_session_lock(XIN(id),int32_t resume) {
    Path lease;
    if(session.lease||!db_path(&session.file,&session.dir,id,id_n,1,L".json")||
        !db_path(&lease,&session.dir,id,id_n,1,L".lock"))return fail(INVALID);
    session.lease=exclusive10(&lease);
    if(!session.lease)return fail(BUSY);
    HANDLE h=leaf10(&session.file,PRIVATE,GENERIC_READ,FILE_SHARE_READ,&session.previous);
    if(h==INVALID_HANDLE_VALUE)return fail(UNSAFE);
    if(resume&&!h)return fail(MISSING);
    session.exists=!!h;
    DROP(h);
    if(!resume&&session.exists)return fail(BUSY);
    return 0;
}
int32_t xk_session_read(XIN(id),XOUT(buf)) {
    Path file;
    if(!db_path(&file,&session.dir,id,id_n,1,L".json"))return fail(INVALID);
    Stamp s;
    if(!buf_n){
        HANDLE h=leaf10(&file,PRIVATE,GENERIC_READ,FILE_SHARE_READ,&s);
        if(!VALID(h))return fail(h?UNSAFE:MISSING);
        CloseHandle(h);
    }else if(snapshot10(&file,PRIVATE,buf,buf_n,&s)<0)return fail(UNSAFE);
    if(!s.size||s.size>8u*TEXT_LIMIT)return fail(TOO_LARGE);
    if(session.exists&&!wcscmp(file.s,session.file.s)&&!same10(&s,&session.previous))return fail(BUSY);
    return (int)s.size;
}
int32_t xk_session_scan(XOUT(buf)){
    if(!session.dir.count)return fail(INVALID);
    Path glob=session.dir.path;
    if(!join10(&glob,L"*.json"))return fail(INVALID);
    WIN32_FIND_DATAW f;
    HANDLE h=FindFirstFileW(glob.s,&f);
    if(!VALID(h))return GetLastError()==ERROR_FILE_NOT_FOUND?0:fail(IO);
    size_t n=0;
    int ok=1;
    do{
        char name[45];
        if(utf8(f.cFileName,name,sizeof name)!=41||strcmp(name+36,".json")||!hex_id((uint8_t*)name,36,1))continue;
        Path file=session.dir.path;
        Stamp s;
        if(!join10(&file,f.cFileName)){ok=0;break;}
        HANDLE leaf=leaf10(&file,PRIVATE,0,RW_SHARE|FILE_SHARE_DELETE,&s);
        if(!VALID(leaf)){ok=0;break;}
        CloseHandle(leaf);
        if(n>=1024u*58||buf_n-n<58){FindClose(h);return fail(TOO_LARGE);}
        char line[59];
        if(s.modified<116444736000000000ULL||
           snprintf(line,sizeof line,"%019llu0 %.36s\n",s.modified-116444736000000000ULL,name)!=58){ok=0;break;}
        memcpy(buf+n,line,58);n+=58;
    }while(FindNextFileW(h,&f));
    if(GetLastError()!=ERROR_NO_MORE_FILES)ok=0;
    FindClose(h);return ok?(int)n:fail(UNSAFE);
}
int32_t xk_session_write(XIN(id),XIN(data)){
    Path file;
    if(!session.lease||!db_path(&file,&session.dir,id,id_n,1,L".json")||
        wcscmp(file.s,session.file.s))return fail(DENIED);
    if(!data_n||data_n>8u*TEXT_LIMIT)return fail(TOO_LARGE);
    HANDLE first=NULL;
    if(!session.exists){
        Path lock=session.dir.path;
        if(!join10(&lock,L".index.lock")||!(first=exclusive10(&lock)))return fail(BUSY);
        uint8_t names[1024*58];
        int n=xk_session_scan(names,sizeof names);
        if(n<0||n==(int)sizeof names){CloseHandle(first);return fail(n<0?UNSAFE:TOO_LARGE);}
    }
    int r=atomic10(&session.dir,&file,PRIVATE,session.exists?&session.previous:NULL,data,data_n);
    DROP(first);
    if(r!=1)return fail(r<0?IO:BUSY);
    HANDLE fresh=leaf10(&file,PRIVATE,0,FILE_SHARE_READ,&session.previous);
    if(!VALID(fresh))return fail(UNSAFE);
    CloseHandle(fresh);
    session.exists=1;return 0;
}

static struct {
    Dir dir;
    HANDLE lease;
    Stamp original;
    Path file;
    int exists,loaded;
} store;
void xk_s6_end(void){DROP(store.lease);drop10(&store.dir);memset(&store,0,sizeof store);}
int32_t xk_s6_begin(XIN(base),XIN(key),int32_t create){
    if(store.dir.count)return -1;
    int r=state_dir(&store.dir,base,base_n,L"blood-state",create?0:-1);
    if(r!=1)return r;
    Path lock;
    if(!db_path(&store.file,&store.dir,key,key_n,0,L".json")||
       !db_path(&lock,&store.dir,key,key_n,0,L".lock")||!(store.lease=exclusive10(&lock)))return -1;
    HANDLE h=leaf10(&store.file,PRIVATE,0,FILE_SHARE_READ,&store.original);
    if(!h)return 0;
    if(!VALID(h))return -1;
    CloseHandle(h);
    store.exists=1;
    return store.original.size&&store.original.size<=4*TEXT_LIMIT?(int)store.original.size:-1;
}
int32_t xk_s6_load(XOUT(buf)){
    if(!store.lease||!store.exists||!buf_n||buf_n!=store.original.size||buf_n>4*TEXT_LIMIT)return -1;
    Stamp s;
    int n=snapshot10(&store.file,PRIVATE,buf,buf_n,&s);
    if(n<0||!same10(&s,&store.original))return -1;
    store.loaded=1;return n;
}
int32_t xk_s6_save(XIN(base),XIN(data),int32_t source){
    if(source<1||source>3||!data_n||data_n>4u*TEXT_LIMIT||!store.lease||(store.exists&&!store.loaded))return 0;
    Dir check={0};
    if(state_dir(&check,base,base_n,L"blood-state",-1)!=1)return 0;
    int valid=!wcscmp(check.path.s,store.dir.path.s);
    drop10(&check);
    if(!valid)return 0;
    return atomic10(&store.dir,&store.file,PRIVATE,store.exists?&store.original:NULL,data,data_n);
}
int32_t xk_identity7(XIN(base),XOUT(out)){
    Dir d={0},root={0};
    Path cwd;
    Stamp a,b;
    int n=0;
    if(state_dir(&d,base,base_n,L"blood-state",-1)==1&&cwd10(&cwd)&&take10(&root,&cwd,PROJECT,0)==1&&
       stamp10(d.hold[d.count-1],&a)&&stamp10(root.hold[root.count-1],&b))
       n=snprintf((char*)out,out_n,"%lu:%llu:%llu:%lu:%llu:%llu",a.volume,a.id,a.created,b.volume,b.id,b.created);
    drop10(&d);drop10(&root);return n>0&&(size_t)n<out_n?n:0;
}
uint64_t xk_tomorrow7(uint64_t now,uint64_t hour,uint64_t minute){
    if(hour>23||minute>59||now>9000000000000ULL)return 0;
    time_t base=(time_t)(now/1000);
    struct tm wall;
    if(localtime_s(&wall,&base))return 0;
    wall.tm_mday++;wall.tm_hour=(int)hour;wall.tm_min=(int)minute;wall.tm_sec=0;wall.tm_isdst=-1;
    time_t result=mktime(&wall);
    return result>base&&wall.tm_hour==(int)hour&&wall.tm_min==(int)minute?(uint64_t)result*1000:0;
}
