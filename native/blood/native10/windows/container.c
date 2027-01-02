/* Temporary LPAC profiles for explicitly requested native builds only.
 * WASI never enters this code. No registry writes outside Userenv's
 * create/delete pair, and no capability names accepted from model input. */
#include "container.h"
#include <winsvc.h>
#include <objbase.h>

typedef HRESULT (WINAPI *DeriveName)(PCWSTR,PSID *);
typedef HRESULT (WINAPI *CreateProfile)(PCWSTR,PCWSTR,PCWSTR,PSID_AND_ATTRIBUTES,DWORD,PSID *);
typedef HRESULT (WINAPI *Folder)(PCWSTR,PWSTR *);
typedef BOOL (WINAPI *DeriveCaps)(PCWSTR,PSID **,DWORD *,PSID **,DWORD *);

static int filtering(void){
    SC_HANDLE manager=OpenSCManagerW(NULL,NULL,SC_MANAGER_CONNECT);
    if(!manager)return 0;
    SC_HANDLE service=OpenServiceW(manager,L"BFE",SERVICE_QUERY_STATUS);
    SERVICE_STATUS state;
    int running=service&&QueryServiceStatus(service,&state)&&state.dwCurrentState==SERVICE_RUNNING;
    if(service)CloseServiceHandle(service);
    CloseServiceHandle(manager);
    return running;
}

int derive10(Container10 *c){
    if(!native_enabled10()||!filtering()||c->userenv||c->sid)return 0;
    static const wchar_t prefix[]=L"xiaok.build.";
    memcpy(c->name,prefix,sizeof prefix);
    if(!random10(c->name+COUNT(prefix)-1,COUNT(c->name)-COUNT(prefix)+1))return 0;
    c->userenv=LoadLibraryExW(L"userenv.dll",NULL,LOAD_LIBRARY_SEARCH_SYSTEM32);
    if(!c->userenv)return 0;
    DeriveName derive=(DeriveName)GetProcAddress(c->userenv,"DeriveAppContainerSidFromAppContainerName");
    c->remove=(HRESULT (WINAPI *)(PCWSTR))GetProcAddress(c->userenv,"DeleteAppContainerProfile");
    return c->remove&&derive&&derive(c->name,&c->sid)==S_OK&&c->sid&&IsValidSid(c->sid);
}

static int capability(Container10 *c){
    HMODULE dll=LoadLibraryExW(L"kernelbase.dll",NULL,LOAD_LIBRARY_SEARCH_SYSTEM32);
    if(!dll)return 0;
    DeriveCaps derive=(DeriveCaps)GetProcAddress(dll,"DeriveCapabilitySidsFromName");
    PSID *groups=NULL,*caps=NULL;
    DWORD ng=0,nc=0;
    int ok=derive&&derive(L"registryRead",&groups,&ng,&caps,&nc)&&
           caps&&nc==1&&caps[0]&&IsValidSid(caps[0]);
    if(ok){
        c->read.Sid=caps[0];
        c->read.Attributes=SE_GROUP_ENABLED;
        caps[0]=NULL;
    }
    if(groups)for(DWORD i=0;i<ng;i++)LocalFree(groups[i]);
    if(caps)for(DWORD i=0;i<nc;i++)LocalFree(caps[i]);
    LocalFree(groups);
    LocalFree(caps);
    FreeLibrary(dll);
    return ok;
}

static int remember_root(Container10 *c,Folder folder){
    /* Userenv returns the AC subdirectory. Remember the package root for
     * verification only. Never recursively remove it by path. */
    LPWSTR id=NULL,path=NULL;
    if(!ConvertSidToStringSidW(c->sid,&id))return 0;
    int ok=folder(id,&path)==S_OK&&path;
    LocalFree(id);
    if(ok){
        wchar_t suffix[96];
        int k=swprintf(suffix,COUNT(suffix),L"\\Packages\\%ls\\AC",c->name);
        size_t n=wcslen(path);
        while(n&&path[n-1]=='\\')n--;
        ok=k>0&&(size_t)k<COUNT(suffix)&&n>(size_t)k&&n<COUNT(c->root.s)&&
             CompareStringOrdinal(path+n-k,k,suffix,k,TRUE)==CSTR_EQUAL;
        if(ok){
            memcpy(c->root.s,path,(n-3)*sizeof(wchar_t));
            c->root.s[n-3]=0;
        }
    }
    CoTaskMemFree(path);
    return ok;
}

int start_container10(Container10 *c){
    if(!native_enabled10()||!c->userenv||!c->sid||!c->remove||c->owned||c->read.Sid||
       xk_interrupted()||!filtering()||!capability(c))return 0;
    CreateProfile make=(CreateProfile)GetProcAddress(c->userenv,"CreateAppContainerProfile");
    Folder folder=(Folder)GetProcAddress(c->userenv,"GetAppContainerFolderPath");
    if(!make||!folder)return 0;
    PSID issued=NULL;
    HRESULT hr=make(c->name,c->name,L"Xiaok temporary project build",NULL,0,&issued);
    // Never reuse or delete a pre-existing package, even when its SID matches.
    if(hr!=S_OK)return 0;
    c->owned=1;
    int ok=issued&&IsValidSid(issued)&&EqualSid(issued,c->sid);
    if(issued)FreeSid(issued);
    return ok&&remember_root(c,folder);
}

static int removed(const Path *p){
    if(!p->s[0]||GetFileAttributesW(p->s)!=INVALID_FILE_ATTRIBUTES)return 0;
    DWORD error=GetLastError();
    return error==ERROR_FILE_NOT_FOUND||error==ERROR_PATH_NOT_FOUND;
}

int release_container10(Container10 *c){
    int ok=1;
    if(c->owned){
        ok=0;
        // Retry failed Userenv operations, never the user's command. After
        // success only check the path, never issue a second delete by name.
        int deleted=0;
        for(int i=0;i<5;i++){
            if(i)Sleep(50u<<(i-1));
            if(!deleted)deleted=c->remove(c->name)==S_OK;
            if(deleted&&removed(&c->root)){ok=1;break;}
        }
        if(!ok){
            wchar_t msg[192];
            DWORD sent=0;
            int n=swprintf(msg,COUNT(msg),L"\r\n未确认清理本次 Windows 临时配置 %ls，请核实。勿重复执行。\r\n",c->name);
            if(n>0&&(size_t)n<COUNT(msg))WriteConsoleW(GetStdHandle(STD_ERROR_HANDLE),msg,(DWORD)n,&sent,NULL);
        }
    }
    if(c->sid)FreeSid(c->sid);
    if(c->read.Sid)LocalFree(c->read.Sid);
    if(c->userenv)FreeLibrary(c->userenv);
    SecureZeroMemory(c,sizeof(*c));
    return ok;
}
