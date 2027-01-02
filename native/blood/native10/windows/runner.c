/* Measure a bounded, offline tree twice. Only the second pass creates the
 * workspace and a child may run only when both independent digests match. */
#include "workspace.h"
typedef struct {
    BCRYPT_ALG_HANDLE alg;
    BCRYPT_HASH_HANDLE hash;
    unsigned count;
    size_t bytes;
    const wchar_t *folder,*program;
    int wasi,scope;
    Container10 profile;
    Path engine,work,temp,exe;
    Scratch scratch;
} Build;
static int absorb(Build *b,const void *p,size_t n){
    uint64_t size=n;
    return n<=UINT32_MAX&&!BCryptHashData(b->hash,(PUCHAR)&size,sizeof size,0)&&
         (!n||!BCryptHashData(b->hash,(PUCHAR)p,(ULONG)n,0));
}
static int measure_file(Build *b,const wchar_t *name,const uint8_t *content,size_t n,const Path *dest){
    if(++b->count>32000||n>768u*TEXT_LIMIT-b->bytes||xk_interrupted())return 0;
    b->bytes+=n;
    return absorb(b,name,wcslen(name)*sizeof(wchar_t))&&absorb(b,content,n)&&
         (!dest||new_file10(dest,content,n));
}
static int select_tool(Build *b,int scope,const char *cmd){
    const char *space=strchr(cmd,' ');
    size_t len=space?(size_t)(space-cmd):strlen(cmd);
    if(!len||strlen(cmd)>1024)return 0;
    for(const unsigned char *p=(const unsigned char *)cmd;*p;p++)
        if(!((*p>='a'&&*p<='z')||(*p>='A'&&*p<='Z')||(*p>='0'&&*p<='9')||strchr(" ./_-",*p)))return 0;
    const char *name;
    b->scope=scope;
    switch(scope){
        case 2:
            if(!space||strlen(space)<5||space[1]=='-'||space[1]=='.'||space[1]=='/'||
                strchr(space+1,' ')||strstr(space,"..")||strcmp(cmd+strlen(cmd)-3,".py"))return 0;
            /* fall through */
        case 14:name="python3";b->folder=L"python";b->program=L"python.exe";break;
        case 10:name="make";b->folder=L"make";b->program=L"bin\\make.exe";break;
        case 11:name="go";b->folder=L"go";b->program=L"bin\\go.exe";break;
        case 12:name="cargo";b->folder=L"cargo";b->program=L"bin\\cargo.exe";break;
        case 13:name="bun";b->folder=L"bun";b->program=L"bun.exe";break;
        default:return 0;
    }
    return strlen(name)==len&&!memcmp(name,cmd,len);
}
static int cmp_str(const void *x,const void *y){
    return strcmp(*(char *const*)x,*(char *const*)y);
}
static int listing(const char *work,char *raw,char **lines,size_t cap){
    int n=xk_tool_walk(INSTR(work),1,(uint8_t *)raw,TEXT_LIMIT);
    if(n<0)return -1;
    size_t used=0;
    char *p=raw,*end=p+n;
    while(p<end){
        if(used==cap)return -1;
        char *next=memchr(p,'\n',(size_t)(end-p));
        if(!next||next==p)return -1;
        *next=0;lines[used++]=p;p=next+1;
    }
    qsort(lines,used,sizeof *lines,cmp_str);return (int)used;
}
static int project(Build *b,const char *work,int materialize){
    Path dir;
    if(!project_dir10(INSTR(work),&dir)||!absorb(b,dir.s,wcslen(dir.s)*sizeof(wchar_t)))return 0;
    size_t before=b->bytes;
    char *raw=malloc(TEXT_LIMIT),**lines=calloc(8192,sizeof *lines);
    uint8_t *bytes=malloc(TEXT_LIMIT);
    int ok=0;
    if(!raw||!lines||!bytes)goto done;
    int count=listing(work,raw,lines,8192);
    if(count<0||(!count&&b->scope)||!absorb(b,&count,sizeof count))goto done;
    for(int i=0;i<count;i++){
        char *rel=lines[i];
        size_t size=strlen(rel);
        int folder=rel[size-1]=='/';
        if(folder)rel[--size]=0;
        Path dest=b->work,src=dir;
        wchar_t leaf[MAX_PATH10];char file[4*MAX_PATH10];
        if(!utf16((const uint8_t*)rel,size,leaf,COUNT(leaf)))goto done;
        for(wchar_t *v=leaf;*v;v++)if(*v=='/')*v='\\';
        if(materialize&&!join10(&dest,leaf))goto done;
        if(!absorb(b,&folder,sizeof folder))goto done;
        if(folder){
            if(!absorb(b,leaf,wcslen(leaf)*sizeof(wchar_t))||(materialize&&!CreateDirectoryW(dest.s,NULL)))goto done;
            continue;
        }
        uint8_t version[192];
        if(!join10(&src,leaf)||!utf8(src.s,file,sizeof file))goto done;
        int n=xk_tool_read(INSTR(file),bytes,TEXT_LIMIT,version,sizeof version);
        if(n<0||!absorb(b,version,strlen((char*)version))||
           !measure_file(b,leaf,bytes,(size_t)n,materialize?&dest:NULL)||
           b->bytes-before>32u*TEXT_LIMIT)goto done;
    }
    ok=1;
done:
    free(bytes);free(lines);free(raw);return ok;
}
int project_copy10(const Path *dest){
    Build b={0};b.work=*dest;
    int ok=!BCryptOpenAlgorithmProvider(&b.alg,BCRYPT_SHA256_ALGORITHM,NULL,0)&&
           !BCryptCreateHash(b.alg,&b.hash,NULL,0,NULL,0,0)&&project(&b,".",1);
    if(b.hash)BCryptDestroyHash(b.hash);
    if(b.alg)BCryptCloseAlgorithmProvider(b.alg,0);
    return ok;
}
static int regular(Build *b,const Path *file,const wchar_t *name,const char *pin,const Path *dest){
    Stamp before,after;
    HANDLE h=leaf10(file,TRUSTED_BIN,GENERIC_READ,FILE_SHARE_READ,&before);
    if(!VALID(h))return 0;
    uint8_t bytes[64u*1024],sha[32];
    char digest[65];
    HANDLE copy=NULL;
    BCRYPT_HASH_HANDLE member=NULL;
    int ok=0;
    if(before.size>128u*TEXT_LIMIT||before.size>768u*TEXT_LIMIT-b->bytes||
       ++b->count>32000||xk_interrupted())goto done;
    // Match measure_file: a length-prefixed UTF-16 name followed by a single
    // length-prefixed file. Chunk boundaries do not affect either digest.
    b->bytes+=(size_t)before.size;
    if(!absorb(b,name,wcslen(name)*sizeof(wchar_t))||
       BCryptHashData(b->hash,(PUCHAR)&before.size,sizeof before.size,0))goto done;
    if(pin&&BCryptCreateHash(b->alg,&member,NULL,0,NULL,0,0))goto done;
    if(dest){
        copy=CreateFileW(dest->s,GENERIC_WRITE,0,NULL,CREATE_NEW,
                         FILE_ATTRIBUTE_NORMAL|FILE_FLAG_OPEN_REPARSE_POINT,NULL);
        if(!VALID(copy))goto done;
    }
    for(uint64_t left=before.size;left;){
        DWORD want=(DWORD)(left<sizeof bytes?left:sizeof bytes),n=0,written=0;
        if(xk_interrupted()||!ReadFile(h,bytes,want,&n,NULL)||n!=want||
           BCryptHashData(b->hash,bytes,n,0)||(member&&BCryptHashData(member,bytes,n,0))||
           (copy&&(!WriteFile(copy,bytes,n,&written,NULL)||written!=n)))goto done;
        left-=n;
    }
    if(!stamp10(h,&after)||!same10(&before,&after)||!owner10(h,TRUSTED_BIN))goto done;
    if(pin){
        if(BCryptFinishHash(member,sha,sizeof sha,0))goto done;
        hex10(sha,digest);
        if(strcmp(pin,digest))goto done;
    }
    ok=!xk_interrupted();
done:
    if(member)BCryptDestroyHash(member);
    if(VALID(copy)&&!CloseHandle(copy))ok=0;
    CloseHandle(h);return ok;
}
static int wasi_kit(Build *b,Dir *kit,int materialize){
    static const wchar_t *const files[]={L"wasmtime.exe",L"python.wasm",L"python315.zip"};
    static const char *const pins[]={
#ifdef _M_ARM64
        "1332289afd9cd82917d009960a774a6e6c38687394515cbca574b815864d8dd1",
#else
        "3c117c3fa005bd5406b858203dcb7cd3efe0a6d793d586eb9598bd2072eafd83",
#endif
        "2b7e7e868a882c0ab926ff1c08ac0928c1185764267a56076588e6bdbac7c091",
        "f162868bbf7942babe9702fe420cc532e0cc0dd8306ab2a3b50ee542642b7417"
    };
    Path runtime,lib,stdlib,dyn;
    if(materialize&&(!fresh10(&runtime,&b->engine,L"runtime")||!fresh10(&lib,&runtime,L"lib")||
       !fresh10(&stdlib,&lib,L"python3.15")||!fresh10(&dyn,&stdlib,L"lib-dynload")))return 0;
    for(size_t i=0;i<COUNT(files);i++){
        Path p=kit->path,dest=b->engine;
        if(materialize&&i==2)dest=lib;
        if(!join10(&p,files[i])||(materialize&&!join10(&dest,files[i]))||
           !regular(b,&p,files[i],pins[i],materialize?&dest:NULL))return 0;
    }
    return 1;
}
static int native_kit(Build *b,Dir *src,const Path *dest,unsigned depth){
    Path mask=src->path;
    WIN32_FIND_DATAW f;
    if(!join10(&mask,L"*")||depth>24)return 0;
    HANDLE it=FindFirstFileW(mask.s,&f);
    if(!VALID(it))return GetLastError()==ERROR_FILE_NOT_FOUND;
    int ok=0;
    do{
        if(!wcscmp(f.cFileName,L".")||!wcscmp(f.cFileName,L".."))continue;
        if(!name10(f.cFileName,0)||f.dwFileAttributes&FILE_ATTRIBUTE_REPARSE_POINT)goto done;
        if(f.cFileName[0]=='.'||f.dwFileAttributes&(FILE_ATTRIBUTE_SYSTEM|FILE_ATTRIBUTE_HIDDEN))continue;
        Path file=src->path,output={0};
        if(dest)output=*dest;
        if(!join10(&file,f.cFileName)||(dest&&!join10(&output,f.cFileName)))goto done;
        if(f.dwFileAttributes&FILE_ATTRIBUTE_DIRECTORY){
            Dir sub={0};sub.path=src->path;
            if(++b->count>32000||descend10(&sub,f.cFileName,TRUSTED_BIN,0)!=1)goto done;
            int pass=(!dest||CreateDirectoryW(output.s,NULL))&&
               absorb(b,file.s,wcslen(file.s)*sizeof(wchar_t))&&native_kit(b,&sub,dest?&output:NULL,depth+1);
            drop10(&sub);if(!pass)goto done;
        }else if(!regular(b,&file,file.s,NULL,dest?&output:NULL))goto done;
    }while(FindNextFileW(it,&f));
    ok=GetLastError()==ERROR_NO_MORE_FILES;
done:
    FindClose(it);return ok;
}
static int prepare(Build *b,const char *cmd,const char *work,int scope,int real,char *out,size_t cap){
    Path root,cwd,profile;
    DWORD n=GetEnvironmentVariableW(L"XIAOK_BUILD_TOOLS",root.s,COUNT(root.s));
    if(!n||n>=COUNT(root.s)||!cwd10(&cwd)||!profile10(&profile)||!select_tool(b,scope,cmd))return 0;
    for(size_t i=0;i<n;i++)if(root.s[i]=='/')root.s[i]='\\';
    if(n>3&&root.s[n-1]=='\\')root.s[n-1]=0;
    if(in10(cwd.s,root.s)||in10(root.s,cwd.s)||in10(profile.s,root.s)||in10(root.s,profile.s))return 0;
    Dir d={0};
    if(take10(&d,&root,TRUSTED_BIN,0)!=1)return 0;
    int ok=0;
    if(scope==2||scope==14){
        int state=descend10(&d,L"wasi",TRUSTED_BIN,0);
        if(state<0)goto done;
        if(state==1){b->wasi=1;b->program=L"wasmtime.exe";}
        else d.path=root;
    }
    if(!b->wasi){
        if(!native_enabled10()){
            if(!real)snprintf(out,cap,"disabled");
            goto done;
        }
        if(descend10(&d,b->folder,TRUSTED_BIN,0)!=1||!derive10(&b->profile))goto done;
        Path tool=d.path;
        Stamp stamp;
        Dir parent={0};
        if(!join10(&tool,b->program)||parent10(&parent,&tool,TRUSTED_BIN)!=1)goto done;
        HANDLE h=leaf10(&tool,TRUSTED_BIN,GENERIC_READ,FILE_SHARE_READ,&stamp);
        drop10(&parent);
        if(!VALID(h))goto done;
        CloseHandle(h);
        if(stamp.attributes&(FILE_ATTRIBUTE_SYSTEM|FILE_ATTRIBUTE_HIDDEN))goto done;
    }
    if(real){
        const Path *base=&b->scratch.dir;
        if(!scratch10(&b->scratch,b->profile.sid)||!fresh10(&b->engine,base,L"engine"))goto done;
        if(b->wasi){
            if(!fresh10(&b->work,base,L"project")||!fresh10(&b->temp,base,L"cache"))goto done;
        }else if(!native_dirs10(&b->work,&b->temp,base,&b->profile))goto done;
        b->exe=b->engine;
        if(!join10(&b->exe,b->program))goto done;
    }
    if(BCryptOpenAlgorithmProvider(&b->alg,BCRYPT_SHA256_ALGORITHM,NULL,0)||
       BCryptCreateHash(b->alg,&b->hash,NULL,0,NULL,0,0)||
       !absorb(b,&scope,sizeof scope)||!absorb(b,cmd,strlen(cmd))||
       !absorb(b,d.path.s,wcslen(d.path.s)*sizeof(wchar_t)))goto done;
    if(b->wasi?!wasi_kit(b,&d,real):!native_kit(b,&d,real?&b->engine:NULL,0))goto done;
    if(!project(b,work,real)){if(!real)snprintf(out,cap,"snapshot");goto done;}
    uint8_t sha[32];char digest[65];
    if(BCryptFinishHash(b->hash,sha,sizeof sha,0))goto done;
    hex10(sha,digest);
    int len=snprintf(out,cap,"%s %s %s",scope==2?"test10":"build9",b->wasi?"WASI":"LPAC+registryRead",digest);
    ok=len>0&&(size_t)len<cap;
done:
    if(b->hash)BCryptDestroyHash(b->hash);
    if(b->alg)BCryptCloseAlgorithmProvider(b->alg,0);
    drop10(&d);return ok;
}
static int32_t measure(int scope,XIN(command),XIN(path),XOUT(data)){
    char cmd[1025],dir[1024];
    if(!trusted10()||xk_interrupted()||data_n<128||!text10(command,command_n,cmd,sizeof cmd)||
       !text10(path,path_n,dir,sizeof dir))return 0;
    Build b={0};
    int ok=prepare(&b,cmd,dir,scope,0,(char*)data,data_n);
    if(!release_container10(&b.profile))return 0;
    if(!ok&&!*data)snprintf((char*)data,data_n,"compiler");
    return ok;
}
int32_t xk_measure8(XIN(command),XIN(path),XOUT(data)){
    return measure(2,command,command_n,path,path_n,data,data_n);
}
int32_t xk_measure9(int32_t profile,XIN(command),XIN(path),XOUT(data)){
    return profile>=10&&profile<=14?measure(profile,command,command_n,path,path_n,data,data_n):0;
}
static int launch(Build *b,const char *cmd,uint64_t ms,XOUT(buf),XOUT(meta)){
    wchar_t tail[1080]={0},args[32767];
    const char *suffix=strchr(cmd,' ');
    if(suffix&&!utf16(INSTR(suffix),tail,COUNT(tail)))return -8;
    int n;
    if(b->wasi){
        n=swprintf(args,COUNT(args),L"\"%ls\" run -Ccompiler=winch -Oopt-level=0 -Ccache=n"
          L" --dir \"%ls::/\" --dir \"%ls\\runtime::/runtime\" --env PYTHONHOME=/runtime"
          L" --env PYTHONPATH=. \"%ls\\python.wasm\" -B%ls",b->exe.s,b->work.s,b->engine.s,b->engine.s,tail);
    }else{
        n=swprintf(args,COUNT(args),L"\"%ls\"%ls%ls",b->exe.s,b->scope==14||b->scope==2?L" -B -s":L"",tail);
    }
    if(n<1||(size_t)n>=COUNT(args))return -8;
    return isolated10(&b->exe,args,b->wasi?&b->engine:&b->work,&b->temp,&b->engine,b->wasi?NULL:&b->profile,ms,buf,buf_n,meta,meta_n);
}
int project_run10(const char *cmd,const char *path,int32_t scope,uint64_t ms,XIN(ticket),XOUT(buf),XOUT(meta)){
    if(scope==1)return repository10(cmd,path,ms,buf,buf_n,meta,meta_n);
    char digest[256]={0};
    Build b={0};
    int result=-5;
    project_busy10(1);
    if(trusted10()&&prepare(&b,cmd,path,scope,1,digest,sizeof digest)&&strlen(digest)==ticket_n&&
       !memcmp(digest,ticket,ticket_n))result=launch(&b,cmd,ms,buf,buf_n,meta,meta_n);
    int removed=release_container10(&b.profile);
    if(!cleanup10(&b.scratch))result=-6;
    project_busy10(0);
    return removed?result:-9;
}
