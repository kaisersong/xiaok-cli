#include "host.h"
#include <io.h>
#include <fcntl.h>

/* Waitable console records keep cancellation responsive while a tool is running.
 * Queued editor bytes must never cross into the approval reader. */
static HANDLE in,out;
static DWORD saved_in,saved_out;
static UINT input_cp,output_cp;
static int raw,phase,direct,alternate,native_build;
static volatile LONG caught,project_active;
static int esc_interrupt,pasting;
static BYTE pending[65536],keys[16];
static size_t head,tail,kpos,kn;
static wchar_t lead;
static unsigned repeat;
uint64_t xk_monotonic8(void){return GetTickCount64();}
int32_t xk_direct_key8(void){return direct;}
int32_t xk_signal(void){return (int32_t)caught;}
void project_busy10(int active){InterlockedExchange(&project_active,active);}
static BOOL WINAPI on_break(DWORD type) {
    if(type==CTRL_C_EVENT||type==CTRL_BREAK_EVENT){
        InterlockedCompareExchange(&caught,2,0);return TRUE;
    }
    InterlockedExchange(&caught,15);
    // A normal terminal close has a short OS grace period. Let the owning
    // thread terminate its Job and release Userenv storage, never call CRT
    // or perform competing cleanup on this control-handler thread.
    for(int i=0;i<400&&InterlockedCompareExchange(&project_active,0,0);i++)Sleep(10);
    return TRUE;
}
int trusted10(void) {
    DWORD a,b;
    return raw&&in==GetStdHandle(STD_INPUT_HANDLE)&&out==GetStdHandle(STD_OUTPUT_HANDLE)&&
        GetConsoleMode(in,&a)&&GetConsoleMode(out,&b)&&!(a&(ENABLE_ECHO_INPUT|ENABLE_LINE_INPUT));
}
static int output(const char *s){
    DWORD n;
    return WriteFile(out,s,(DWORD)strlen(s),&n,NULL)&&n==strlen(s);
}
static int dimension(int rows) {
    CONSOLE_SCREEN_BUFFER_INFO state;
    if(!raw||!GetConsoleScreenBufferInfo(out,&state))return rows?0:80;
    return rows?state.srWindow.Bottom-state.srWindow.Top+1:state.srWindow.Right-state.srWindow.Left+1;
}
int32_t xk_columns(void){return dimension(0);}
int32_t xk_screen8(int32_t op){
    if(!raw)return 0;
    if(!op)return dimension(1);
    if(alternate==(op>0))return 1;
    if(!output(op>0?"\033[?1049h":"\033[?1049l"))return 0;
    alternate=op>0;return 1;
}
int native_enabled10(void){return native_build&&trusted10();}
void xk_restore(void){
    native_build=0;
    if(raw){
        xk_screen8(-1);output("\033[?2004l");
        SetConsoleMode(in,saved_in);SetConsoleMode(out,saved_out);
        if(input_cp)SetConsoleCP(input_cp);
        if(output_cp)SetConsoleOutputCP(output_cp);
        raw=0;
    }
    SetConsoleCtrlHandler(on_break,FALSE);
}
int32_t xk_setup(int32_t tty){
    in=GetStdHandle(STD_INPUT_HANDLE);out=GetStdHandle(STD_OUTPUT_HANDLE);
    SetErrorMode(SEM_FAILCRITICALERRORS|SEM_NOGPFAULTERRORBOX|SEM_NOOPENFILEERRORBOX);
    if(atexit(xk_restore)||!SetConsoleCtrlHandler(on_break,TRUE))return 0;
    native_build=0;
    if(!tty)return 1;
    if(tty!=1&&tty!=2)return 0;
    if(!GetConsoleMode(in,&saved_in)||!GetConsoleMode(out,&saved_out))return 0;
    input_cp=GetConsoleCP();output_cp=GetConsoleOutputCP();
    raw=1;
    DWORD flags=(saved_in&~(ENABLE_ECHO_INPUT|ENABLE_LINE_INPUT|ENABLE_PROCESSED_INPUT|
        ENABLE_MOUSE_INPUT|ENABLE_WINDOW_INPUT|ENABLE_QUICK_EDIT_MODE))|ENABLE_EXTENDED_FLAGS|ENABLE_VIRTUAL_TERMINAL_INPUT;
    if(!SetConsoleMode(in,flags)||!SetConsoleMode(out,saved_out|ENABLE_PROCESSED_OUTPUT|ENABLE_VIRTUAL_TERMINAL_PROCESSING)||
       !SetConsoleCP(CP_UTF8)||!SetConsoleOutputCP(CP_UTF8)||!output("\033[?2004h")){
        xk_restore();return 0;
    }
    wchar_t esc_policy[3];
    esc_interrupt=GetEnvironmentVariableW(L"XIAOK_NO_ESC_INTERRUPT",esc_policy,COUNT(esc_policy))!=1||
                  esc_policy[0]!=L'1';
    native_build=tty==2;
    return 1;
}
static int encode(KEY_EVENT_RECORD k){
    const char *seq=NULL;
    int shift=!!(k.dwControlKeyState&SHIFT_PRESSED);
    int ctrl=!!(k.dwControlKeyState&(LEFT_CTRL_PRESSED|RIGHT_CTRL_PRESSED));
    switch(k.wVirtualKeyCode){
        case VK_UP:seq="\033[A";break;
        case VK_DOWN:seq="\033[B";break;
        case VK_RIGHT:seq=ctrl?"\033[1;5C":"\033[C";break;
        case VK_LEFT:seq=ctrl?"\033[1;5D":"\033[D";break;
        case VK_HOME:seq="\033[H";break;
        case VK_END:seq="\033[F";break;
        case VK_PRIOR:seq="\033[5~";break;
        case VK_NEXT:seq="\033[6~";break;
        case VK_DELETE:seq="\033[3~";break;
        case VK_BACK:seq="\177";break;
        case VK_TAB:seq=shift?"\033[Z":"\t";break;
        case VK_RETURN:seq=shift?"\n":"\r";break;
    }
    if(seq){kn=strlen(seq);memcpy(keys,seq,kn);lead=0;return 1;}
    wchar_t c=k.uChar.UnicodeChar;
    if(!c)return 0;
    if(c>=0xd800&&c<=0xdbff){lead=c;return 0;}
    wchar_t pair[2]={lead,c};
    int count=lead?2:1;
    lead=0;
    int n=WideCharToMultiByte(CP_UTF8,WC_ERR_INVALID_CHARS,pair+2-count,count,(char*)keys,sizeof keys,NULL,NULL);
    if(n<=0)return 0;
    kn=(size_t)n;return 1;
}
static int getbyte(int ms){
    if(!raw){
        BYTE ch;
        DWORD n;
        return ReadFile(in,&ch,1,&n,NULL)&&n?ch:-1;
    }
    uint64_t deadline=GetTickCount64()+(ms>0?ms:0);
    for(;;){
        if(caught)return -1;
        if(kpos<kn)return keys[kpos++];
        if(repeat){repeat--;kpos=0;continue;}
        kn=kpos=0;
        uint64_t now=GetTickCount64();
        DWORD wait=ms<0?60:deadline>now?(DWORD)(deadline-now):0;
        DWORD r=WaitForSingleObject(in,wait);
        if(r==WAIT_TIMEOUT){if(ms<0)continue;return -2;}
        INPUT_RECORD record;
        DWORD n;
        if(r!=WAIT_OBJECT_0||!ReadConsoleInputW(in,&record,1,&n)||!n)return -1;
        if(record.EventType!=KEY_EVENT||!record.Event.KeyEvent.bKeyDown)continue;
        if(!encode(record.Event.KeyEvent))continue;
        unsigned times=record.Event.KeyEvent.wRepeatCount;
        repeat=times>0?times-1:0;
    }
}
int32_t xk_key(int32_t ms){
    direct=0;
    if(head<tail&&phase!=3&&!caught){
        int ch=pending[head++];
        if(head==tail){head=tail=0;pasting=0;}
        return ch;
    }
    direct=raw&&!phase;
    int ch=getbyte(ms);
    if(InterlockedCompareExchange(&caught,0,2)==2)return -3;
    return ch==3?-3:ch;
}
static void queue_byte(int c){
    pending[tail++]=(BYTE)c;
    if(tail>=6&&pending[tail-6]==27){
        if(!memcmp(pending+tail-6,"\033[200~",6))pasting=1;
        else if(!memcmp(pending+tail-6,"\033[201~",6))pasting=0;
    }
}
int xk_interrupted(void){
    if(raw&&phase==2&&!caught){
        // Reserve enough room for the two bytes consumed by the Esc probe.
        for(int i=0;i<256&&tail+1<sizeof pending;i++){
            int c=getbyte(0);
            if(c==-2)break;
            if(c==27&&!pasting){
                int next=getbyte(45); // Same timeout as the Blood line editor.
                if(next==-2){
                    if(!esc_interrupt)continue;
                    InterlockedCompareExchange(&caught,2,0);
                    break;
                }
                if(next>=0&&next!=3)queue_byte(27);
                c=next;
            }
            if(c<0||c==3){
                InterlockedCompareExchange(&caught,c==3?2:15,0);
                break;
            }
            queue_byte(c);
        }
    }
    return caught!=0;
}
void xk_busy(int32_t active){
    if(phase==2&&active==1)xk_interrupted();
    phase=active;
    if(!active)InterlockedCompareExchange(&caught,0,2);
}
int32_t xk_prompt_ready(void){
    if(!trusted10()||caught)return 0;
    lead=0;repeat=0;kpos=kn=0;
    return FlushConsoleInputBuffer(in)!=0;
}
