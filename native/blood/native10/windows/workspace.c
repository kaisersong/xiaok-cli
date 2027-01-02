/* Scratch directories are never reused. Keep each parent open and never
 * follow a link, including when removing files produced by a compiler. */
#include "workspace.h"

int fresh10(Path *out,const Path *parent,const wchar_t *name){
    *out=*parent;
    return name10(name,0)&&join10(out,name)&&CreateDirectoryW(out->s,NULL);
}
// Native children can modify only their project and cache. The snapshot root
// and engine grant read/execute, and the original files grant no new rights.
static int writable_dir(Path *out,const Path *root,const wchar_t *name,PSID sid){
    *out=*root;
    LPWSTR id=NULL;
    if(!join10(out,name)||!ConvertSidToStringSidW(sid,&id))return 0;
    wchar_t extra[640];
    int n=swprintf(extra,COUNT(extra),
        L"(A;OICI;FRFWFX;;;%ls)(A;OICIIO;SD;;;%ls)S:(ML;OICI;NW;;;LW)",id,id);
    LocalFree(id);
    SECURITY_ATTRIBUTES attr;
    if(n<1||(size_t)n>=COUNT(extra)||!secured10(&attr,extra))return 0;
    int ok=CreateDirectoryW(out->s,&attr);
    LocalFree(attr.lpSecurityDescriptor);
    return ok;
}

int native_dirs10(Path *project,Path *cache,const Path *root,const Container10 *c){
    // Userenv redirects TMP and TEMP inside LOCALAPPDATA on process creation.
    // Create that subtree in our copy, never in the host tools or project.
    Path packages,profile,ac,temp;
    return c->sid&&writable_dir(project,root,L"project",c->sid)&&
        writable_dir(cache,root,L"cache",c->sid)&&
        fresh10(&packages,cache,L"Packages")&&fresh10(&profile,&packages,c->name)&&
        fresh10(&ac,&profile,L"AC")&&fresh10(&temp,&ac,L"Temp");
}

int new_file10(const Path *p,const void *bytes,size_t n){
    if(n>UINT32_MAX)return 0;
    HANDLE h=CreateFileW(p->s,GENERIC_WRITE,0,NULL,CREATE_NEW,
                         FILE_ATTRIBUTE_NORMAL|FILE_FLAG_OPEN_REPARSE_POINT,NULL);
    if(!VALID(h))return 0;
    DWORD used=0;
    int ok=!n||(WriteFile(h,bytes,(DWORD)n,&used,NULL)&&used==n);
    return CloseHandle(h)&&ok;
}
static int erase(const Path *p,HANDLE h,unsigned depth,unsigned *budget){
    FILE_ATTRIBUTE_TAG_INFO tag;
    if(!*budget||!GetFileInformationByHandleEx(h,FileAttributeTagInfo,&tag,sizeof tag))return 0;
    --*budget;
    int ok=1;
    if((tag.FileAttributes&FILE_ATTRIBUTE_DIRECTORY)&&!(tag.FileAttributes&FILE_ATTRIBUTE_REPARSE_POINT)){
        Path mask=*p;
        if(depth>=64||!canonical10(h,p->s)||!join10(&mask,L"*"))return 0;
        WIN32_FIND_DATAW f;
        HANDLE find=FindFirstFileW(mask.s,&f);
        if(!VALID(find)&&GetLastError()!=ERROR_FILE_NOT_FOUND)return 0;
        if(VALID(find)){
            do{
                if(!wcscmp(f.cFileName,L".")||!wcscmp(f.cFileName,L".."))continue;
                Path file=*p;
                if(!name10(f.cFileName,0)||!join10(&file,f.cFileName)||!*budget){ok=0;break;}
                HANDLE next=CreateFileW(file.s,FILE_READ_ATTRIBUTES|DELETE,RW_SHARE,NULL,OPEN_EXISTING,OFLAGS,NULL);
                if(!VALID(next)){ok=0;continue;}
                if(!erase(&file,next,depth+1,budget))ok=0;
                CloseHandle(next);
            }while(FindNextFileW(find,&f));
            if(GetLastError()!=ERROR_NO_MORE_FILES)ok=0;
            FindClose(find);
        }
    }
    FILE_DISPOSITION_INFO_EX ex={FILE_DISPOSITION_FLAG_DELETE|FILE_DISPOSITION_FLAG_IGNORE_READONLY_ATTRIBUTE};
    FILE_DISPOSITION_INFO disposition={TRUE};
    if(!SetFileInformationByHandle(h,FileDispositionInfoEx,&ex,sizeof ex)&&
       !SetFileInformationByHandle(h,FileDispositionInfo,&disposition,sizeof disposition))ok=0;
    return ok;
}
int cleanup10(Scratch *s){
    int ok=1;
    if(VALID(s->root)){
        unsigned budget=100000;
        // NTFS can still have an image section pending at process exit.
        // Keep the original handle and a single bounded traversal budget.
        for(int i=0;i<5;i++){
            if(i)Sleep(50u<<(i-1));
            ok=erase(&s->dir,s->root,0,&budget);
            if(ok||!budget)break;
        }
        DROP(s->root);
        if(GetFileAttributesW(s->dir.s)!=INVALID_FILE_ATTRIBUTES||GetLastError()!=ERROR_FILE_NOT_FOUND)ok=0;
    }
    drop10(&s->parent);
    return ok;
}
int scratch10(Scratch *s,PSID sandbox){
    Path temp,project,config;
    DWORD n=GetTempPathW(COUNT(temp.s),temp.s);
    if(n<5||n>=COUNT(temp.s)||!cwd10(&project)||!profile10(&config))return 0;
    if(temp.s[n-1]=='\\')temp.s[n-1]=0;
    if(in10(project.s,temp.s)||in10(config.s,temp.s)||take10(&s->parent,&temp,NORMAL,0)!=1)return 0;
    int ok=0;
    wchar_t name[64]=L"xk-snapshot-",extra[512]={0};
    s->dir=s->parent.path;
    if(!random10(name+12,COUNT(name)-12)||!join10(&s->dir,name))goto done;
    SECURITY_ATTRIBUTES attr;
    if(sandbox){
        LPWSTR id=NULL;
        if(!ConvertSidToStringSidW(sandbox,&id))goto done;
        int len=swprintf(extra,COUNT(extra),L"(A;OICI;FRFX;;;%ls)",id);
        LocalFree(id);
        if(len<1||(size_t)len>=COUNT(extra))goto done;
    }
    if(!secured10(&attr,extra))goto done;
    int made=CreateDirectoryW(s->dir.s,&attr);
    LocalFree(attr.lpSecurityDescriptor);
    if(!made)goto done;
    s->root=CreateFileW(s->dir.s,ATTR|DELETE,RW_SHARE,NULL,OPEN_EXISTING,OFLAGS,NULL);
    Stamp st;
    ok=VALID(s->root)&&stamp10(s->root,&st)&&canonical10(s->root,s->dir.s)&&
        (st.attributes&FILE_ATTRIBUTE_DIRECTORY)&&(sandbox||owner10(s->root,PRIVATE));
done:
    if(!ok)cleanup10(s);
    return ok;
}
