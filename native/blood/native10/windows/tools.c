#include "host.h"

static int revision(const Dir *dir,const Stamp *child,char *out,size_t cap) {
    Stamp d;
    if(!dir->count||!stamp10(dir->hold[dir->count-1],&d))return 0;
    int n=snprintf(out,cap,"%lx/%llx/%llx/",d.volume,d.id,d.created);
    if(n<=0||(size_t)n>=cap)return 0;
    if(!child)return 1;
    int m=snprintf(out+n,cap-n,"%llx/%llx/%llx/%llx/%llx",child->id,child->created,child->size,child->modified,child->changed);
    return m>0&&(size_t)(m+n)<cap;
}
int32_t xk_tool_read(XIN(path),XOUT(data),XOUT(version)) {
    Path file;
    Dir dir={0};
    if(version_n<192||!project_path10(path,path_n,&file)||parent10(&dir,&file,PROJECT)!=1)return -1;
    Stamp st;
    int n=snapshot10(&file,PROJECT,data,data_n<TEXT_LIMIT?data_n:TEXT_LIMIT,&st);
    if(n!=-1&&!revision(&dir,n==-2?NULL:&st,(char*)version,version_n))n=-1;
    drop10(&dir);return n;
}
int32_t xk_tool_commit(XIN(path),XIN(expected),XIN(old),XIN(data),int32_t grant) {
    Path file;
    Dir d={0};
    if(grant!=1||!trusted10()||xk_interrupted()||!expected_n||expected_n>=192||old_n>TEXT_LIMIT||
        data_n>TEXT_LIMIT||!project_path10(path,path_n,&file)||parent10(&d,&file,PROJECT)!=1)return 0;
    char version[192];
    int result=0;
    Stamp before;
    uint8_t *snapshot=malloc(old_n+1);
    if(!snapshot)goto done;
    int n=snapshot10(&file,PROJECT,snapshot,old_n,&before);
    if(n==-1||(n==-2&&old_n)||(n>=0&&((size_t)n!=old_n||(n&&memcmp(snapshot,old,old_n)))))goto done;
    if(!revision(&d,n==-2?NULL:&before,version,sizeof version)||strlen(version)!=expected_n||
       memcmp(expected,version,expected_n))goto done;
    result=atomic10(&d,&file,PROJECT,n==-2?NULL:&before,data,data_n);
done:
    free(snapshot);drop10(&d);return result;
}
typedef struct {
    const uint8_t *pattern,*glob,*kind;
    size_t pn,gn,kn,total;
    uint64_t deadline;
    uint8_t *data;
    int literal;
    uint8_t *out;
    size_t used,cap,count;
    int recurse;
} Walk;
static int consider(Walk *q,const Path *file,const char *rel,size_t len) {
    if(q->gn&&xk_tool_match(2,q->glob,q->gn,INSTR(rel))!=1)return 0;
    if(q->kn&&(len<=q->kn||rel[len-q->kn-1]!='.'||memcmp(rel+len-q->kn,q->kind,q->kn)))return 0;
    Stamp stamp;
    int n=snapshot10(file,PROJECT,q->data,TEXT_LIMIT,&stamp);
    if(n<=0)return 0;
    q->total+=(size_t)n;
    if(q->total>128u*TEXT_LIMIT)return -5;
    if(memchr(q->data,0,(size_t)n))return 0;
    q->data[n]=0;
    if(q->literal)return strstr((char*)q->data,(char*)q->pattern)!=NULL;
    int lines=0;
    uint8_t *end=q->data+n,*s=q->data;
    while(s<end){
        if(++lines>16384)return -7;
        if(!(lines%128)){
            if(xk_interrupted())return -6;
            if(xk_monotonic8()>q->deadline)return -4;
        }
        uint8_t *e=memchr(s,'\n',(size_t)(end-s));
        if(!e)e=end;
        size_t size=(size_t)(e-s);
        if(size&&s[size-1]=='\r')size--;
        if(size>8192)return -8;
        int hit=xk_tool_match(0,q->pattern,q->pn,s,size);
        if(hit!=0)return hit>0?1:-3;
        if(e==end)break;
        s=e+1;
    }
    return 0;
}
static int scan(Dir *dir,Walk *q,const char *prefix,unsigned depth) {
    Path mask=dir->path;
    if(!join10(&mask,L"*"))return -3;
    WIN32_FIND_DATAW f;
    HANDLE it=FindFirstFileExW(mask.s,FindExInfoBasic,&f,FindExSearchNameMatch,NULL,FIND_FIRST_EX_LARGE_FETCH);
    if(!VALID(it))return GetLastError()==ERROR_FILE_NOT_FOUND?1:-3;
    int result=1;
    do{
        if(++q->count>65536){result=-3;break;}
        if(xk_interrupted()){result=-6;break;}
        if(q->pattern&&xk_monotonic8()>q->deadline){result=-4;break;}
        if(!name10(f.cFileName,1)||f.dwFileAttributes&(FILE_ATTRIBUTE_HIDDEN|FILE_ATTRIBUTE_SYSTEM|FILE_ATTRIBUTE_REPARSE_POINT))continue;
        int folder=!!(f.dwFileAttributes&FILE_ATTRIBUTE_DIRECTORY);
        char name[1025],rel[MAX_PATH10];
        if(!utf8(f.cFileName,name,sizeof name))continue;
        int n=snprintf(rel,sizeof rel,"%s%s%s",prefix,name,folder?"/":"");
        if(n<=0||(size_t)n>=sizeof rel){result=-3;break;}
        int emit=1;
        if(folder){
            Dir child={0};child.path=dir->path;
            if(descend10(&child,f.cFileName,PROJECT,0)!=1)continue;
            if(q->recurse)result=depth>=16?-3:scan(&child,q,rel,depth+1);
            drop10(&child);
            if(result<0)break;
            emit=!q->pattern;
        }else{
            Path file=dir->path;
            if(!join10(&file,f.cFileName)){result=-3;break;}
            if(q->pattern){
                emit=consider(q,&file,rel,(size_t)n);
                if(emit<0){result=emit;break;}
            }else{
                Stamp st;
                HANDLE h=leaf10(&file,PROJECT,0,RW_SHARE|FILE_SHARE_DELETE,&st);
                if(!VALID(h))continue;
                CloseHandle(h);
                if(st.size>TEXT_LIMIT)continue;
            }
        }
        if(emit){
            if((size_t)n+1>q->cap-q->used){result=-3;break;}
            memcpy(q->out+q->used,rel,n);q->used+=n;q->out[q->used++]='\n';
        }
    }while(FindNextFileW(it,&f));
    if(result>0&&GetLastError()!=ERROR_NO_MORE_FILES)result=-3;
    FindClose(it);return result;
}
static int walk(XIN(path),Walk *q) {
    Path p;Dir d={0};
    if(!project_dir10(path,path_n,&p)||take10(&d,&p,PROJECT,0)!=1)return -1;
    int result=scan(&d,q,"",0);
    drop10(&d);
    return result<0?result:(int)q->used;
}
int32_t xk_tool_walk(XIN(path),int32_t recurse,XOUT(buf)) {
    Walk q={.out=buf,.cap=buf_n,.recurse=recurse};
    return walk(path,path_n,&q);
}
int32_t xk_candidates8(XIN(path),XIN(pattern),XIN(glob),XIN(kind),XOUT(buf)){
    char pat[129];
    if(!text10(pattern,pattern_n,pat,sizeof pat)||xk_tool_match(0,pattern,pattern_n,NULL,0)<0||
       (glob_n&&xk_tool_match(1,glob,glob_n,NULL,0)<0)||kind_n>1024)return -3;
    Walk q={.pattern=(uint8_t*)pat,.pn=pattern_n,.glob=glob,.gn=glob_n,.kind=kind,.kn=kind_n,
        .deadline=xk_monotonic8()+10000,.out=buf,.cap=buf_n,.recurse=1,
        .literal=!strpbrk(pat,"()^$|.*?+[]\\{}"),.data=malloc(TEXT_LIMIT+1)};
    if(!q.data)return -3;
    int n=walk(path,path_n,&q);
    free(q.data);return n;
}
