/* Literal operations never invoke a command interpreter or perform expansion. */
#include "host.h"
static int response(XOUT(meta),size_t n,int exitcode){
    int wrote=snprintf((char*)meta,meta_n,"0:%zu:%d",n,exitcode);
    return wrote<0||(size_t)wrote>=meta_n?-1:exitcode;
}
static int literal(char *cmd,const char *work,const Path *dir,uint64_t timeout,XOUT(buf),XOUT(meta)){
    if(strpbrk(cmd,"\r\n\t|><&;\x60$%!*?"))return -8;
    if(!strcmp(cmd,"pwd")){
        int n=utf8(dir->s,(char*)buf,buf_n);
        if(n<=0)return -8;
        buf[n++]='\n';return response(meta,meta_n,n,0);
    }
    if(!strcmp(cmd,"ls")){
        int n=xk_tool_walk(INSTR(work),0,buf,buf_n);
        return n<0?-8:response(meta,meta_n,n,0);
    }
    if(!strncmp(cmd,"echo ",5)||!strncmp(cmd,"printf ",7)){
        int newline=cmd[0]=='e';
        char *v=cmd+(newline?5:7);
        size_t n=strlen(v);
        if(n+1>buf_n)return -4;
        memcpy(buf,v,n);
        if(newline)buf[n++]='\n';
        return response(meta,meta_n,n,0);
    }
    if(!strncmp(cmd,"sleep ",6)&&strlen(cmd)==7&&cmd[6]>='0'&&cmd[6]<='5'){
        uint64_t start=xk_monotonic8(),delay=1000u*(cmd[6]-'0');
        response(meta,meta_n,0,0);
        while(xk_monotonic8()-start<delay){
            if(xk_interrupted())return -3;
            if(xk_monotonic8()-start>=timeout)return -2;
            Sleep(10);
        }
        return 0;
    }
    char *arg=strchr(cmd,' ');
    if(!arg)return -8;
    *arg++=0;
    if(strcmp(cmd,"cat")&&strcmp(cmd,"head")&&strcmp(cmd,"tail")&&strcmp(cmd,"wc"))return -8;
    int wc=!strcmp(cmd,"wc"),bytes=wc&&!strncmp(arg,"-c ",3);
    if(wc&&(bytes||!strncmp(arg,"-l ",3)))arg+=3;
    if(!*arg||*arg=='-'||*arg=='/'||*arg=='\\'||strchr(arg,':'))return -8;
    Path target=*dir;
    wchar_t leaf[MAX_PATH10];
    char path[4*MAX_PATH10];
    if(!utf16(INSTR(arg),leaf,COUNT(leaf))||!join10(&target,leaf)||!utf8(target.s,path,sizeof path))return -8;
    uint8_t version[192];
    int n=xk_tool_read(INSTR(path),buf,buf_n,version,sizeof version);
    if(n<0||memchr(buf,0,n))return -8;
    if(wc){
        int lines=0;
        for(int i=0;i<n;i++)if(buf[i]=='\n')lines++;
        n=snprintf((char*)buf,buf_n,"%d %s\n",bytes?n:lines,arg);
        if(n<0||(size_t)n>=buf_n)return -8;
    }
    if(!strcmp(cmd,"head")){
        for(int i=0,lines=0;i<n;i++)if(buf[i]=='\n'&&++lines==10){n=i+1;break;}
    }else if(!strcmp(cmd,"tail")){
        int start=0;
        for(int i=n-2,lines=0;i>=0;i--)if(buf[i]=='\n'&&++lines==10){start=i+1;break;}
        memmove(buf,buf+start,n-start);n-=start;
    }
    int used=0;
    for(int i=0;i<n;i++)if(!(buf[i]=='\r'&&i+1<n&&buf[i+1]=='\n'))buf[used++]=buf[i];
    return response(meta,meta_n,used,0);
}
int project_run10(const char *cmd,const char *path,int32_t scope,uint64_t ms,XIN(ticket),XOUT(buf),XOUT(meta));
int32_t xk_shell6(XIN(command),XIN(path),uint64_t ms,int32_t scope,XIN(ticket),XOUT(buf),XOUT(meta)){
    Path work;
    char cmd[8193],relative[1024];
    if(!ms||ms>INT_MAX||!text10(command,command_n,cmd,sizeof cmd)||!text10(path,path_n,relative,sizeof relative)||
       !project_dir10(path,path_n,&work)||!buf_n||meta_n<64||xk_interrupted())return -8;
    Dir directory={0};
    if(take10(&directory,&work,PROJECT,0)!=1)return -8;
    int result=-8;
    if(scope==1&&!ticket_n&&strncmp(cmd,"git ",4)){
        result=literal(cmd,relative,&work,ms,buf,buf_n,meta,meta_n);
    }else if((scope==1&&!ticket_n)||(scope>=2&&trusted10()&&ticket_n)){
        result=project_run10(cmd,relative,scope,ms,ticket,ticket_n,buf,buf_n,meta,meta_n);
    }
    drop10(&directory);
    return result;
}
