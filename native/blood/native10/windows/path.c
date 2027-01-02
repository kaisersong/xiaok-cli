/* Wide-character Windows filesystem boundary. Only anchored, local DOS drive
 * paths enter the OS. No resolution of links, device namespaces or streams. */
#include "host.h"
#include "paths8.h"

int utf16(XIN(s),wchar_t *dst,size_t cap) {
    if(!s_n||s_n>INT_MAX||cap<2||cap>INT_MAX||memchr(s,0,s_n))return 0;
    int n=MultiByteToWideChar(CP_UTF8,MB_ERR_INVALID_CHARS,(const char*)s,(int)s_n,dst,(int)cap-1);
    if(n<=0)return 0;
    dst[n]=0;return n;
}
int utf8(const wchar_t *s,char *dst,size_t cap) {
    if(!cap||cap>INT_MAX)return 0;
    int n=WideCharToMultiByte(CP_UTF8,WC_ERR_INVALID_CHARS,s,-1,dst,(int)cap,NULL,NULL);
    return n>0?n-1:0;
}
int text10(XIN(s),char *dst,size_t cap) {
    if(!s_n||s_n>=cap||memchr(s,0,s_n))return 0;
    memcpy(dst,s,s_n);dst[s_n]=0;return 1;
}
static int abs10(wchar_t *s) {
    for(wchar_t *p=s;*p;p++)if(*p==L'/')*p=L'\\';
    if(!((*s>=L'a'&&*s<=L'z')||(*s>=L'A'&&*s<=L'Z'))||s[1]!=L':'||s[2]!=L'\\'||!s[3])return 0;
    wchar_t disk[4]={*s,':','\\',0};
    // Check before touching a file. Even a mapped drive can be a remote UNC.
    return GetDriveTypeW(disk)==DRIVE_FIXED;
}
static int equal10(const wchar_t *a,const wchar_t *b) {
    return CompareStringOrdinal(a,-1,b,-1,TRUE)==CSTR_EQUAL;
}
int in10(const wchar_t *root,const wchar_t *file) {
    size_t n=wcslen(root);
    return n&&wcslen(file)>=n&&CompareStringOrdinal(root,(int)n,file,(int)n,TRUE)==CSTR_EQUAL&&
        (!file[n]||file[n]==L'\\');
}
int join10(Path *p,const wchar_t *leaf) {
    size_t a=wcslen(p->s),b=wcslen(leaf);
    if(!a||!b||a+b+2>COUNT(p->s)||*leaf==L'\\'||*leaf=='/')return 0;
    if(p->s[a-1]!=L'\\')p->s[a++]=L'\\';
    memcpy(p->s+a,leaf,(b+1)*sizeof(wchar_t));
    return 1;
}
int cwd10(Path *out) {
    DWORD n=GetCurrentDirectoryW(COUNT(out->s),out->s);
    return n&&n<COUNT(out->s)&&abs10(out->s);
}
static int home10(Path *out) {
    DWORD n=GetEnvironmentVariableW(L"USERPROFILE",out->s,COUNT(out->s));
    if(!n||n>=COUNT(out->s)||!abs10(out->s))return 0;
    if(n>3&&out->s[n-1]=='\\')out->s[n-1]=0;
    return 1;
}
int profile10(Path *p) {
    DWORD n=GetEnvironmentVariableW(L"XIAOK_CONFIG_DIR",p->s,COUNT(p->s));
    if(!n)return home10(p)&&join10(p,L".xiaok");
    if(n>=COUNT(p->s)||!abs10(p->s))return 0;
    if(n>3&&p->s[n-1]==L'\\')p->s[n-1]=0;
    return 1;
}
int canonical10(HANDLE h,const wchar_t *path) {
    wchar_t full[MAX_PATH10+5];
    DWORD n=GetFinalPathNameByHandleW(h,full,COUNT(full),VOLUME_NAME_DOS|FILE_NAME_NORMALIZED);
    return n>4&&n<COUNT(full)&&!wcsncmp(full,L"\\\\?\\",4)&&equal10(full+4,path);
}
static int device10(const wchar_t *s) {
    size_t n=wcscspn(s,L".");
    while(n&&s[n-1]==' ')n--;
    if(n<3||n>7)return 0;
    wchar_t leaf[8]={0};
    memcpy(leaf,s,n*sizeof(wchar_t));
    if(equal10(leaf,L"NUL")||equal10(leaf,L"CON")||equal10(leaf,L"PRN")||equal10(leaf,L"AUX")||
       equal10(leaf,L"CONIN$")||equal10(leaf,L"CONOUT$"))return 1;
    if(n!=4||!wcschr(L"0123456789\u00b9\u00b2\u00b3",leaf[3]))return 0;
    leaf[3]=0;return equal10(leaf,L"COM")||equal10(leaf,L"LPT");
}
int name10(const wchar_t *s,int project) {
    size_t n=wcslen(s);
    if(!n||n>255||s[n-1]=='.'||s[n-1]==' '||wcspbrk(s,L"<>:\"/\\|?*")||device10(s))return 0;
    for(size_t i=0;i<n;i++)if(s[i]<32||s[i]==127)return 0;
    if(!project)return 1;
    if(*s=='.'||wcschr(s,L'~'))return 0;
    #define WIDE_PART(x) L##x,
    static const wchar_t *const denied[]={XK_DENIED8(WIDE_PART)};
    #undef WIDE_PART
    for(size_t i=0;i<COUNT(denied);i++){
        size_t len=wcslen(denied[i]);
        for(size_t j=0;j+len<=n;j++)
            if(CompareStringOrdinal(s+j,(int)len,denied[i],(int)len,TRUE)==CSTR_EQUAL)return 0;
    }
    return 1;
}
int project_path10(XIN(input),Path *out) {
    Path root,home,config,arg;
    if(!cwd10(&root)||!home10(&home)||!profile10(&config)||in10(root.s,home.s)||
       in10(root.s,config.s)||in10(config.s,root.s)||!utf16(input,input_n,arg.s,COUNT(arg.s)))return 0;
    wchar_t *value=arg.s;
    for(wchar_t *s=value;*s;s++)if(*s=='/')*s=L'\\';
    if(*value=='\\')return 0;
    if(value[1]==':') {
        if(!in10(root.s,value))return 0;
        value+=wcslen(root.s);
        if(*value=='\\')value++;
        if(!*value){*out=root;return 1;}
    } else if(!wcsncmp(value,L".\\",2))value+=2;
    *out=root;
    if(!wcscmp(value,L"."))return 1;
    for(int depth=0;depth<=16;depth++){
        wchar_t *end=wcschr(value,L'\\');
        if(end)*end=0;
        if(!name10(value,1)||!join10(out,value))return 0;
        if(!end)return 1;
        value=end+1;
    }
    return 0;
}
// A trailing slash designates a directory only. File reads and commits use
// project_path10 directly, so no invalid filename ever becomes writable.
int project_dir10(XIN(input),Path *out) {
    if(input_n>1&&(input[input_n-1]=='/'||input[input_n-1]=='\\')){
        if(input[input_n-2]=='/'||input[input_n-2]=='\\')return 0;
        input_n--;
    }
    return project_path10(input,input_n,out);
}
static unsigned char token_user[sizeof(TOKEN_USER)+SECURITY_MAX_SID_SIZE] __attribute__((aligned(16)));
static PSID user10(void) {
    static PSID sid;
    if(!sid){
        HANDLE token;
        DWORD n=0;
        if(!OpenProcessToken(GetCurrentProcess(),TOKEN_QUERY,&token))return NULL;
        BOOL result=GetTokenInformation(token,TokenUser,token_user,sizeof token_user,&n);
        CloseHandle(token);
        if(!result)return NULL;
        sid=((TOKEN_USER*)token_user)->User.Sid;
    }
    return sid;
}
static int allowed_sid(PSID s) {
    return s&&IsValidSid(s)&&(EqualSid(s,user10())||IsWellKnownSid(s,WinLocalSystemSid)||
        IsWellKnownSid(s,WinBuiltinAdministratorsSid));
}
// Credentials and private state cannot be read by another ordinary principal.
// Normal project files may be readable but never modifiable by other accounts.
int owner10(HANDLE h,int mode) {
    if(!user10())return 0;
    PACL acl=NULL;
    PSID owner=NULL;
    PSECURITY_DESCRIPTOR sd=NULL;
    if(GetSecurityInfo(h,SE_FILE_OBJECT,OWNER_SECURITY_INFORMATION|DACL_SECURITY_INFORMATION,
        &owner,NULL,&acl,NULL,&sd)!=ERROR_SUCCESS)return 0;
    int ok=allowed_sid(owner)&&acl&&IsValidAcl(acl);
    DWORD mask=FILE_GENERIC_WRITE&~(READ_CONTROL|SYNCHRONIZE);
    mask|=GENERIC_ALL|GENERIC_WRITE|WRITE_DAC|WRITE_OWNER|DELETE|FILE_DELETE_CHILD;
    if(mode==PRIVATE)mask|=GENERIC_READ|GENERIC_EXECUTE|FILE_READ_DATA|FILE_READ_EA|FILE_EXECUTE;
    for(unsigned i=0;ok&&i<acl->AceCount;i++){
        ACCESS_ALLOWED_ACE *ace=NULL;
        if(!GetAce(acl,i,(void**)&ace)){ok=0;break;}
        if(ace->Header.AceFlags&INHERIT_ONLY_ACE)continue;
        if(ace->Header.AceType==ACCESS_DENIED_ACE_TYPE)continue;
        // S-1-3-4 (OWNER RIGHTS) denotes only the already checked owner.
        // Windows directories created with mode 0700 use this inherited ACE.
        if(ace->Header.AceType!=ACCESS_ALLOWED_ACE_TYPE){ok=0;break;}
        if((ace->Mask&mask)&&!allowed_sid(&ace->SidStart)&&
           !IsWellKnownSid(&ace->SidStart,WinCreatorOwnerRightsSid))ok=0;
    }
    LocalFree(sd);return ok;
}
int secured10(SECURITY_ATTRIBUTES *attr,const wchar_t *extra) {
    LPWSTR id=NULL;
    if(!user10()||!ConvertSidToStringSidW(user10(),&id))return 0;
    wchar_t buf[1200];
    int n=swprintf(buf,COUNT(buf),L"O:%lsD:P(A;OICI;FA;;;%ls)(A;OICI;FA;;;SY)(A;OICI;FA;;;BA)%ls",id,id,extra?extra:L"");
    LocalFree(id);
    *attr=(SECURITY_ATTRIBUTES){sizeof(*attr),NULL,FALSE};
    return n>0&&(size_t)n<COUNT(buf)&&ConvertStringSecurityDescriptorToSecurityDescriptorW(buf,SDDL_REVISION_1,&attr->lpSecurityDescriptor,NULL);
}
int stamp10(HANDLE h,Stamp *s) {
    BY_HANDLE_FILE_INFORMATION i;
    FILE_BASIC_INFO b;
    if(!VALID(h)||GetFileType(h)!=FILE_TYPE_DISK||!GetFileInformationByHandle(h,&i)||
       !GetFileInformationByHandleEx(h,FileBasicInfo,&b,sizeof b)||(b.FileAttributes&FILE_ATTRIBUTE_REPARSE_POINT))return 0;
    *s=(Stamp){
        ((uint64_t)i.nFileIndexHigh<<32)|i.nFileIndexLow,
        ((uint64_t)i.nFileSizeHigh<<32)|i.nFileSizeLow,
        b.LastWriteTime.QuadPart,b.ChangeTime.QuadPart,b.CreationTime.QuadPart,
        i.dwVolumeSerialNumber,b.FileAttributes,i.nNumberOfLinks
    };
    return 1;
}
int identical10(const Stamp *a,const Stamp *b) {
    return a->volume==b->volume&&a->id==b->id&&a->created==b->created;
}
int same10(const Stamp *a,const Stamp *b) {
    return identical10(a,b)&&a->size==b->size&&a->modified==b->modified&&
        a->changed==b->changed&&a->links==b->links&&a->attributes==b->attributes;
}
void drop10(Dir *d) {
    while(d->count)CloseHandle(d->hold[--d->count]);
}
int descend10(Dir *d,const wchar_t *leaf,int mode,int create) {
    if(d->count>=COUNT(d->hold)||!name10(leaf,mode==PROJECT)||!join10(&d->path,leaf))return -1;
    HANDLE h=CreateFileW(d->path.s,ATTR,RW_SHARE,NULL,OPEN_EXISTING,OFLAGS,NULL);
    if(!VALID(h)&&GetLastError()==ERROR_FILE_NOT_FOUND&&create&&(mode==PRIVATE||mode==PROFILE)){
        SECURITY_ATTRIBUTES attr;
        if(!secured10(&attr,NULL))return -1;
        int ok=CreateDirectoryW(d->path.s,&attr)||GetLastError()==ERROR_ALREADY_EXISTS;
        LocalFree(attr.lpSecurityDescriptor);
        if(!ok)return -1;
        h=CreateFileW(d->path.s,ATTR,RW_SHARE,NULL,OPEN_EXISTING,OFLAGS,NULL);
    }
    if(!VALID(h))return GetLastError()==ERROR_FILE_NOT_FOUND?0:-1;
    Stamp t;
    if(!stamp10(h,&t)||!(t.attributes&FILE_ATTRIBUTE_DIRECTORY)||!canonical10(h,d->path.s)||
       (mode==PROJECT&&(t.attributes&(FILE_ATTRIBUTE_SYSTEM|FILE_ATTRIBUTE_HIDDEN)))||
       (mode!=NORMAL&&!owner10(h,mode))){
        CloseHandle(h);return -1;
    }
    d->hold[d->count++]=h;return 1;
}
// Retain every component without FILE_SHARE_DELETE for the entire operation.
// Each step is only one component beyond an already validated handle.
int take10(Dir *d,const Path *p,int mode,int create) {
    Path path=*p,project;
    memset(d,0,sizeof(*d));
    if(!abs10(path.s)||(mode==PROJECT&&(!cwd10(&project)||!in10(project.s,path.s))))return -1;
    memcpy(d->path.s,path.s,3*sizeof(wchar_t));
    wchar_t *part=path.s+3;
    while(*part){
        wchar_t *slash=wcschr(part,L'\\');
        if(slash)*slash=0;
        int kind=slash?NORMAL:mode;
        if(mode==PROJECT&&wcslen(d->path.s)>=wcslen(project.s))kind=PROJECT;
        int r=descend10(d,part,kind,!slash&&create);
        if(r!=1){drop10(d);return r;}
        if(mode==PROJECT&&equal10(d->path.s,project.s)&&!owner10(d->hold[d->count-1],PROJECT)){drop10(d);return -1;}
        if(!slash)return 1;
        part=slash+1;
    }
    drop10(d);return -1;
}
int parent10(Dir *dir,const Path *p,int mode) {
    Path copy=*p;
    wchar_t *slash=wcsrchr(copy.s,L'\\');
    if(!slash||!name10(slash+1,mode==PROJECT))return -1;
    *slash=0;return take10(dir,&copy,mode,0);
}
HANDLE leaf10(const Path *p,int mode,DWORD access,DWORD sharing,Stamp *st) {
    HANDLE h=CreateFileW(p->s,access|ATTR,sharing,NULL,OPEN_EXISTING,OFLAGS,NULL);
    if(!VALID(h))return GetLastError()==ERROR_FILE_NOT_FOUND?NULL:INVALID_HANDLE_VALUE;
    if(!stamp10(h,st)||st->links!=1||(st->attributes&FILE_ATTRIBUTE_DIRECTORY)||
        (mode==PROJECT&&(st->attributes&(FILE_ATTRIBUTE_HIDDEN|FILE_ATTRIBUTE_SYSTEM)))||
        !canonical10(h,p->s)||!owner10(h,mode)){
        CloseHandle(h);return INVALID_HANDLE_VALUE;
    }
    return h;
}
int snapshot10(const Path *p,int mode,uint8_t *bytes,size_t cap,Stamp *st) {
    HANDLE h=leaf10(p,mode,GENERIC_READ,FILE_SHARE_READ,st);
    if(!h)return -2;
    if(!VALID(h))return -1;
    int result=-1;
    Stamp after;
    if(st->size<=cap&&st->size<=INT_MAX){
        DWORD n=0;
        if((!st->size||ReadFile(h,bytes,(DWORD)st->size,&n,NULL))&&n==st->size&&
           stamp10(h,&after)&&same10(st,&after)&&owner10(h,mode))result=(int)n;
    }
    CloseHandle(h);return result;
}
