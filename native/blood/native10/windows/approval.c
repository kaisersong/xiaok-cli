/* An approval is a single-use receipt for the exact invocation. Long-lived
 * grants store only a SHA-256 digest under a private per-user directory. */
#include "host.h"

static uint8_t remembered[256][32],armed[32];
static int count,ready;
static int roots(Dir *root,Stamp *project) {
    Path base,cwd;
    Dir check={0};
    if(!profile10(&base)||!project_path10(INSTR("."),&cwd)||take10(&check,&cwd,PROJECT,0)!=1)return 0;
    int ok=stamp10(check.hold[check.count-1],project);
    drop10(&check);
    return ok&&take10(root,&base,PROFILE,0)==1;
}
static int permanent(Dir *root,const uint8_t digest[32],int save) {
    Dir dir={0};
    dir.path=root->path;
    int r=0;
    if(descend10(&dir,L"blood-approvals-v1",PRIVATE,save)==1){
        char name[65];hex10(digest,name);
        wchar_t leaf[65];
        Path file=dir.path;
        if(utf16(INSTR(name),leaf,COUNT(leaf))&&join10(&file,leaf)){
            uint8_t data[32];
            Stamp stamp;
            int n=snapshot10(&file,PRIVATE,data,sizeof data,&stamp);
            if(n==-2&&save)r=atomic10(&dir,&file,PRIVATE,NULL,digest,32)==1;
            else r=n==32&&!memcmp(data,digest,32);
        }
    }
    drop10(&dir);return r;
}
static int exists(Dir *d,const uint8_t *local,const uint8_t *all) {
    for(int i=0;i<count;i++)if(!memcmp(remembered[i],local,32))return 1;
    return permanent(d,local,0)||permanent(d,all,0);
}
int32_t xk_approval6(int32_t op,XIN(identity),XIN(invocation)) {
    Dir root={0};
    Stamp project;
    if(op==-3){int ok=roots(&root,&project);drop10(&root);return ok;}
    int was=ready;ready=0;
    if(op==-2){count=0;SecureZeroMemory(remembered,sizeof remembered);SecureZeroMemory(armed,sizeof armed);return 1;}
    if(op==-1)return trusted10();
    if(!identity_n||identity_n>TEXT_LIMIT||!invocation_n||invocation_n>2u*TEXT_LIMIT)return 0;
    uint8_t receipt[32];
    if(!sha10("exact",6,invocation,invocation_n,receipt))return 0;
    if(op==6)return (was==2||(was==1&&trusted10()))&&!memcmp(armed,receipt,32);
    if(op==7){memcpy(armed,receipt,32);ready=2;return 1;}
    if(op<0||op>5||!trusted10()||!roots(&root,&project))return 0;
    int result=0;
    Path cwd;
    uint8_t local[32],global[32];
    char path[4*MAX_PATH10],scope[4*MAX_PATH10+128];
    if(!cwd10(&cwd)||!utf8(cwd.s,path,sizeof path))goto done;
    int n=snprintf(scope,sizeof scope,"windows:%lu:%llu:%llu:%s",project.volume,project.id,project.created,path);
    if(n<=0||(size_t)n>=sizeof scope||!sha10(scope,n+1,identity,identity_n,local)||!sha10("global",7,identity,identity_n,global))goto done;
    if(op==0){result=exists(&root,local,global);goto done;}
    if(op==5&&!exists(&root,local,global))goto done;
    result=1;
    if(op==2){if(count==256)result=2;else memcpy(remembered[count++],local,32);}
    if((op==3||op==4)&&!permanent(&root,op==3?local:global,1))result=2;
    memcpy(armed,receipt,32);ready=1;
done:
    drop10(&root);return result;
}
// At most two wildcards. Backslashes are normalized in path rules only.
int32_t xk_rule6(XIN(pattern),XIN(text)) {
    if(!pattern_n||pattern_n>1024||text_n>8192||memchr(pattern,0,pattern_n)||(text_n&&memchr(text,0,text_n)))return -1;
    unsigned stars=0;
    for(size_t i=0;i<pattern_n;i++)
        if(strchr("?[]\\",pattern[i])||(pattern[i]=='*'&&++stars>2))return -1;
    size_t i=0,j=0,star=0,matched=0;
    while(j<text_n){
        if(i<pattern_n&&pattern[i]=='*'){star=++i;matched=j;continue;}
        if(i<pattern_n&&pattern[i]==text[j]){i++;j++;continue;}
        if(!star)return 0;
        i=star;j=++matched;
    }
    while(i<pattern_n&&pattern[i]=='*')i++;
    return i==pattern_n;
}
