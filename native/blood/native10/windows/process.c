/* The only Windows process creation site. Never invokes a command processor,
 * never inherits the ambient environment or a directory/credential handle.
 * Native projects require LPAC. The separate WASI backend runs only a pinned
 * runtime and module in an empty host directory with explicit preopens. */
#include "workspace.h"

static int restricted(HANDLE process,const Container10 *profile){
    HANDLE token=NULL;
    if(!OpenProcessToken(process,TOKEN_QUERY,&token))return 0;
    DWORD n,flag=0;
    union { TOKEN_APPCONTAINER_INFORMATION info; unsigned char room[512]; } container;
    union { TOKEN_GROUPS groups; unsigned char room[512]; } caps={0};
    int ok=GetTokenInformation(token,TokenIsAppContainer,&flag,sizeof flag,&n)&&flag&&
       GetTokenInformation(token,TokenAppContainerSid,&container,sizeof container,&n)&&
       container.info.TokenAppContainer&&EqualSid(container.info.TokenAppContainer,profile->sid)&&
       GetTokenInformation(token,TokenCapabilities,&caps,sizeof caps,&n)&&caps.groups.GroupCount==1&&
       EqualSid(caps.groups.Groups[0].Sid,profile->read.Sid)&&
       (caps.groups.Groups[0].Attributes&SE_GROUP_ENABLED);
    CloseHandle(token);return ok;
}
static int environment(wchar_t *block,size_t count,const Path *temp,const Path *tools){
    wchar_t root[MAX_PATH10],system[MAX_PATH10];
    UINT n=GetWindowsDirectoryW(root,COUNT(root)),m=GetSystemDirectoryW(system,COUNT(system));
    if(!n||!m||n>=COUNT(root)||m>=COUNT(system)||wcschr(tools->s,';')||wcschr(temp->s,';'))return 0;
    size_t used=0;
    #define PUT(...) do {int z=swprintf(block+used,count-used,__VA_ARGS__); \
      if(z<=0||used+z+1>=count)return 0;used+=z+1;}while(0)
    PUT(L"CARGO_HOME=%ls",temp->s);
    PUT(L"CARGO_NET_OFFLINE=true");
    PUT(L"CGO_ENABLED=0");
    PUT(L"GIT_CONFIG_NOSYSTEM=1");
    PUT(L"GOCACHE=%ls\\gocache",temp->s);
    PUT(L"GOENV=off");
    PUT(L"GOFLAGS=-p=4");
    PUT(L"GOMAXPROCS=4");
    PUT(L"GOPATH=%ls\\gopath",temp->s);
    PUT(L"GOPROXY=off");
    PUT(L"GOROOT=%ls",tools->s);
    PUT(L"GOSUMDB=off");
    PUT(L"GOTELEMETRY=off");
    PUT(L"GOTMPDIR=%ls",temp->s);
    PUT(L"GOTOOLCHAIN=local");
    PUT(L"GOWORK=off");
    PUT(L"HOME=%ls",temp->s);
    PUT(L"LOCALAPPDATA=%ls",temp->s);
    PUT(L"PATH=%ls\\bin;%ls;%ls",tools->s,tools->s,system);
    PUT(L"PYTHONIOENCODING=utf-8");
    PUT(L"PYTHONUTF8=1");
    PUT(L"SystemRoot=%ls",root);
    PUT(L"TEMP=%ls",temp->s);
    PUT(L"TMP=%ls",temp->s);
    PUT(L"TMPDIR=%ls",temp->s);
    PUT(L"USERPROFILE=%ls",temp->s);
    PUT(L"windir=%ls",root);
    #undef PUT
    block[used]=0;return 1;
}
static int collect(HANDLE pipe,HANDLE child,uint64_t ms,XOUT(buf),size_t *used,DWORD *exit_code){
    uint64_t start=xk_monotonic8();
    for(;;){
        if(xk_interrupted())return -3;
        if(xk_monotonic8()-start>=ms)return -2;
        DWORD pending=0;
        if(!PeekNamedPipe(pipe,NULL,0,NULL,&pending,NULL)&&GetLastError()!=ERROR_BROKEN_PIPE)return -1;
        if(!pending){
            DWORD wait=WaitForSingleObject(child,8);
            if(wait==WAIT_TIMEOUT)continue;
            if(wait!=WAIT_OBJECT_0||!GetExitCodeProcess(child,exit_code))return -1;
            if(!PeekNamedPipe(pipe,NULL,0,NULL,&pending,NULL)&&GetLastError()!=ERROR_BROKEN_PIPE)return -1;
            if(!pending)return *exit_code?1:0;
        }
        if(pending>buf_n-*used)return -4;
        DWORD got=0;
        if(!ReadFile(pipe,buf+*used,pending,&got,NULL)||!got)return -1;
        *used+=got;
    }
}
static int reap(HANDLE job){
    JOBOBJECT_BASIC_ACCOUNTING_INFORMATION info;
    if(!TerminateJobObject(job,1))return 0;
    for(int i=0;i<500;i++){
        if(!QueryInformationJobObject(job,JobObjectBasicAccountingInformation,&info,sizeof info,NULL))return 0;
        if(!info.ActiveProcesses)return 1;
        Sleep(10);
    }
    return 0;
}
int isolated10(const Path *exe,wchar_t *args,const Path *work,const Path *temp,
               const Path *tools,Container10 *profile,uint64_t ms,XOUT(buf),XOUT(meta)){
    PSID sid=profile?profile->sid:NULL;
    if(profile&&!sid)return -10;
    STARTUPINFOEXW s={0}; PROCESS_INFORMATION p={0};
    SECURITY_ATTRIBUTES allow={sizeof(allow),NULL,TRUE};
    HANDLE rd=NULL,wr=NULL,zero=NULL,job=NULL;
    JOBOBJECT_EXTENDED_LIMIT_INFORMATION limits={0};
    limits.BasicLimitInformation.LimitFlags=JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE|
       JOB_OBJECT_LIMIT_ACTIVE_PROCESS|JOB_OBJECT_LIMIT_JOB_MEMORY;
    limits.BasicLimitInformation.ActiveProcessLimit=sid?48:1;
    limits.JobMemoryLimit=(SIZE_T)2*1024*1024*1024;
    DWORD flags=CREATE_SUSPENDED|CREATE_UNICODE_ENVIRONMENT|CREATE_NO_WINDOW|EXTENDED_STARTUPINFO_PRESENT;
    DWORD attrs=sid?3:1,lpac=PROCESS_CREATION_ALL_APPLICATION_PACKAGES_OPT_OUT;
    SIZE_T bytes=0;
    SECURITY_CAPABILITIES sc={sid,profile?&profile->read:NULL,profile?1u:0u,0};
    int init=0,started=0,result=-8;
    DWORD status=1;
    size_t used=0;
    wchar_t *env=calloc(32767,sizeof(wchar_t));
    if(!env||!environment(env,32767,temp,tools)||!CreatePipe(&rd,&wr,&allow,0)||
       !SetHandleInformation(rd,HANDLE_FLAG_INHERIT,0))goto done;
    zero=CreateFileW(L"NUL",GENERIC_READ,RW_SHARE,&allow,OPEN_EXISTING,0,NULL);
    job=CreateJobObjectW(NULL,NULL);
    if(!VALID(zero)||!job||!SetInformationJobObject(job,JobObjectExtendedLimitInformation,&limits,sizeof limits))goto done;
    HANDLE handles[]={zero,wr};
    s.StartupInfo.cb=sizeof(s);s.StartupInfo.dwFlags=STARTF_USESTDHANDLES;
    s.StartupInfo.hStdInput=zero;s.StartupInfo.hStdOutput=wr;s.StartupInfo.hStdError=wr;
    InitializeProcThreadAttributeList(NULL,attrs,0,&bytes);
    s.lpAttributeList=calloc(1,bytes);
    if(!s.lpAttributeList||!InitializeProcThreadAttributeList(s.lpAttributeList,attrs,0,&bytes))goto done;
    init=1;
    if(!UpdateProcThreadAttribute(s.lpAttributeList,0,PROC_THREAD_ATTRIBUTE_HANDLE_LIST,handles,sizeof handles,NULL,NULL))goto done;
    if(profile&&!start_container10(profile)){result=-10;goto done;}
    if(sid&&(!UpdateProcThreadAttribute(s.lpAttributeList,0,PROC_THREAD_ATTRIBUTE_SECURITY_CAPABILITIES,&sc,sizeof sc,NULL,NULL)||
       !UpdateProcThreadAttribute(s.lpAttributeList,0,PROC_THREAD_ATTRIBUTE_ALL_APPLICATION_PACKAGES_POLICY,&lpac,sizeof lpac,NULL,NULL)))goto done;
    if(!trusted10()||xk_interrupted()||!CreateProcessW(exe->s,args,NULL,NULL,TRUE,flags,env,work->s,&s.StartupInfo,&p))goto done;
    DROP(wr);DROP(zero);
    if(!AssignProcessToJobObject(job,p.hProcess))goto done;
    started=1;
    if((sid&&!restricted(p.hProcess,profile))||!trusted10()||xk_interrupted()||ResumeThread(p.hThread)==(DWORD)-1)goto done;
    result=collect(rd,p.hProcess,ms,buf,buf_n,&used,&status);
done:
    if(started){if(!reap(job))result=-6;}
    else if(p.hProcess)TerminateProcess(p.hProcess,1);
    if(p.hProcess&&WaitForSingleObject(p.hProcess,5000)!=WAIT_OBJECT_0)result=-6;
    DROP(p.hThread);DROP(p.hProcess);DROP(wr);DROP(rd);DROP(zero);DROP(job);
    if(init)DeleteProcThreadAttributeList(s.lpAttributeList);
    free(s.lpAttributeList);free(env);
    size_t j=0;
    for(size_t i=0;i<used;i++)if(buf[i]!='\r'||i+1==used||buf[i+1]!='\n')buf[j++]=buf[i];
    int n=snprintf((char*)meta,meta_n,"%lu:%zu:%lu",p.dwProcessId,j,status);
    return n<=0||(size_t)n>=meta_n?-1:result;
}
