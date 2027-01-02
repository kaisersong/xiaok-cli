/* Test-only ConPTY harness. Starts the unmodified application under conhost. */
#define _WIN32_WINNT 0x0a00
#include <windows.h>
#include <stdio.h>
#include <psapi.h>
static HANDLE rd,wr;
static HPCON console;
static int close_on_eof;
static void close_console(void){
    HPCON h=InterlockedExchangePointer(&console,NULL);
    if(h)ClosePseudoConsole(h);
}
static DWORD WINAPI pump(void *mode) {
    HANDLE src=mode?rd:GetStdHandle(STD_INPUT_HANDLE), dst=mode?GetStdHandle(STD_OUTPUT_HANDLE):wr;
    DWORD n,w;
    BYTE data[8192];
    while (ReadFile(src,data,sizeof data,&n,NULL)&&n) {
        for (DWORD i=0;i<n;i+=w)
            if(!WriteFile(dst,data+i,n-i,&w,NULL)||!w)return 1;
    }
    if(!mode&&close_on_eof)close_console();
    return 0;
}
int wmain(int argc,wchar_t **argv) {
    // Direct approvals need one intact JSON line. Keep the ordinary 140-column
    // settings for every interactive, startup and observer-backed test.
    int capture=argc==3&&(!wcscmp(argv[2],L"--capture")||!wcscmp(argv[2],L"--capture-continue"));
    int baseline=argc==5&&!wcscmp(argv[2],L"--baseline");
    close_on_eof=argc==3&&!wcscmp(argv[2],L"--native-close");
    int native=argc==3&&(close_on_eof||!wcscmp(argv[2],L"--native")||!wcscmp(argv[2],L"--native-auto")||!wcscmp(argv[2],L"--native-yolo"));
    if(!capture&&!native&&!baseline&&argc!=2&&(argc!=3||(wcscmp(argv[2],L"-c")&&wcscmp(argv[2],L"--local-continue"))))return 2;
    HANDLE in,out;
    STARTUPINFOEXW s={0};
    PROCESS_INFORMATION p={0};
    SIZE_T bytes=0;
    s.StartupInfo.cb=sizeof(s);
    if(!CreatePipe(&in,&wr,NULL,0)||!CreatePipe(&rd,&out,NULL,0)||
       FAILED(CreatePseudoConsole((COORD){capture?8192:140,40},in,out,0,&console)))return 3;
    CloseHandle(in);CloseHandle(out);
    InitializeProcThreadAttributeList(NULL,1,0,&bytes);
    s.lpAttributeList=calloc(1,bytes);
    if(!s.lpAttributeList||!InitializeProcThreadAttributeList(s.lpAttributeList,1,0,&bytes)||
        !UpdateProcThreadAttribute(s.lpAttributeList,0,PROC_THREAD_ATTRIBUTE_PSEUDOCONSOLE,console,sizeof(console),NULL,NULL))return 4;
    wchar_t cmd[32767]=L"xiaok.exe";
    if(baseline){
        // The Node entry is used ONLY for timing an existing original 2.0.0.
        if(wcsncmp(argv[3],L"file:///",8)||wcschr(argv[3],L'"')||wcschr(argv[4],L'"'))return 2;
        int n=swprintf(cmd,32767,L"node.exe --import \"%ls\" \"%ls\" chat",argv[3],argv[4]);
        if(n<1||n>=32767)return 2;
    }
    if(capture){
        if(!wcscmp(argv[2],L"--capture-continue"))wcscat(cmd,L" --allow-tailnet-http -c");
    }else if(native){
        wcscat(cmd,L" --windows-native-build");
        if(!wcscmp(argv[2],L"--native-auto"))wcscat(cmd,L" --auto");
        if(!wcscmp(argv[2],L"--native-yolo"))wcscat(cmd,L" --yolo");
    }
    else if(argc==3)wcscat(cmd,wcscmp(argv[2],L"-c")?L" -c":L" --allow-tailnet-http -c");
    HANDLE job=CreateJobObjectW(NULL,NULL);
    JOBOBJECT_EXTENDED_LIMIT_INFORMATION lim={0};
    lim.BasicLimitInformation.LimitFlags=JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
    if(!job||!SetInformationJobObject(job,JobObjectExtendedLimitInformation,&lim,sizeof lim))return 5;
    // Prevent inherited redirected handles of this harness from replacing
    // those assigned by conhost. Restore them before starting the pumps.
    HANDLE keep[3]={GetStdHandle(STD_INPUT_HANDLE),GetStdHandle(STD_OUTPUT_HANDLE),GetStdHandle(STD_ERROR_HANDLE)};
    for(int i=0;i<3;i++)if(!SetStdHandle(STD_INPUT_HANDLE-i,NULL))return 6;
    BOOL started=CreateProcessW(argv[1],cmd,NULL,NULL,FALSE,EXTENDED_STARTUPINFO_PRESENT|CREATE_SUSPENDED,NULL,NULL,&s.StartupInfo,&p);
    DWORD err=GetLastError();
    for(int i=0;i<3;i++)if(!SetStdHandle(STD_INPUT_HANDLE-i,keep[i])){if(started)TerminateProcess(p.hProcess,1);return 6;}
    if(!started||!AssignProcessToJobObject(job,p.hProcess)) {
        if(started)err=GetLastError();
        if(p.hProcess)TerminateProcess(p.hProcess,1);
        fprintf(stderr,"launch error %lu\n",err);return 6;
    }
    fprintf(stderr,"client pid %lu\n",p.dwProcessId);fflush(stderr);
    HANDLE reader=CreateThread(NULL,0,pump,(void*)1,0,NULL);
    HANDLE input=CreateThread(NULL,0,pump,NULL,0,NULL);
    if(!reader||!input||ResumeThread(p.hThread)==(DWORD)-1)return 7;
    WaitForSingleObject(p.hProcess,INFINITE);
    DWORD ret=1;
    GetExitCodeProcess(p.hProcess,&ret);
    PROCESS_MEMORY_COUNTERS mem={0};
    mem.cb=sizeof(mem);
    if(GetProcessMemoryInfo(p.hProcess,&mem,sizeof mem)&&
       QueryInformationJobObject(job,JobObjectExtendedLimitInformation,&lim,sizeof lim,NULL)){
        fprintf(stderr,"peak working set %zu job peak commit %zu\n",(size_t)mem.PeakWorkingSetSize,(size_t)lim.PeakJobMemoryUsed);
    }
    CloseHandle(job);close_console();
    WaitForSingleObject(reader,5000);
    CloseHandle(p.hProcess);CloseHandle(p.hThread);
    CloseHandle(rd);CloseHandle(wr);
    DeleteProcThreadAttributeList(s.lpAttributeList);free(s.lpAttributeList);
    return (int)ret;
}
