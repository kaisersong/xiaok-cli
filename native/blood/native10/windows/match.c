/* Bounded pattern evaluation. The same matcher is used for prefiltering and
 * every line returned by Blood. No subprocesses and no backtracking regex. */
#include "host.h"
static const uint8_t *find10(const uint8_t *p,size_t size,const uint8_t *q,size_t n) {
    if(!n)return p;
    while(size>=n) {
        const uint8_t *hit=memchr(p,*q,size-n+1);
        if(!hit)return NULL;
        if(!memcmp(hit,q,n))return hit;
        size-=(size_t)(hit-p)+1;p=hit+1;
    }
    return NULL;
}
#define memmem find10
#include "choices.h"
#undef memmem

// An atom is a byte class. At most four quantifiers and 128 atoms.
// Matching work is O(line length * atom count) and space is independent of line length.
typedef struct { uint8_t set[32],repeat; } Atom;
static void mark(Atom *a,unsigned c,int fold) {
    a->set[c>>3]|=1u<<(c&7);
    if(fold&&((c>='A'&&c<='Z')||(c>='a'&&c<='z'))){
        c^=32;a->set[c>>3]|=1u<<(c&7);
    }
}
static int simple(const char *expr,const uint8_t *s,size_t size,int fold) {
    const uint8_t *p=(const uint8_t*)expr;
    int head=*p=='^',end=0;
    if(head)p++;
    Atom atoms[128]={0};
    unsigned count=0,repeats=0;
    while(*p) {
        if(*p=='$'&&!p[1]){end=1;break;}
        if(count>=128||strchr("(){}|*+?",*p))return -1;
        Atom *a=atoms+count++;
        if(*p=='.'){memset(a->set,255,sizeof a->set);p++;}
        else if(*p=='['){
            p++;
            int invert=*p=='^';
            if(invert)p++;
            if(!*p||*p==']')return -1;
            while(*p&&*p!=']'){
                unsigned lo=*p++,hi=lo;
                if(lo=='\\'&&*p)lo=hi=*p++;
                if(*p=='-'&&p[1]&&p[1]!=']'){hi=p[1];p+=2;}
                if(hi<lo)return -1;
                for(unsigned c=lo;c<=hi;c++)mark(a,c,fold);
            }
            if(*p++!=']')return -1;
            if(invert)for(size_t i=0;i<sizeof a->set;i++)a->set[i]^=255;
        }else{
            if(*p=='\\'&&(!*++p||!strchr(".[]^$*+?(){}\\",*p)))return -1;
            mark(a,*p++,fold);
        }
        if(*p&&strchr("*+?",*p)){
            if(++repeats>4)return -1;
            a->repeat=*p++;
        }
    }
    uint8_t active[129]={1},next[129];
    for(size_t pos=0;;pos++) {
        if(!head)active[0]=1;
        for(unsigned i=0;i<count;i++){
            uint8_t rep=atoms[i].repeat;
            if(rep=='*'||rep=='?')active[i+1]|=active[i];
        }
        if(active[count]&&(!end||pos==size))return 1;
        if(pos==size)return 0;
        unsigned c=s[pos];
        memset(next,0,count+1);
        for(unsigned i=0;i<count;i++)if(active[i]&&(atoms[i].set[c>>3]&(1u<<(c&7)))){
            next[i+1]=1;
            if(atoms[i].repeat=='+'||atoms[i].repeat=='*')next[i]=1;
        }
        memcpy(active,next,count+1);
    }
}
static int wildcard(const char *pattern,const char *s) {
    const char *star=NULL,*base=NULL;
    while(*s){
        if(*pattern=='*'){star=++pattern;base=s;continue;}
        if(*pattern==*s||(*pattern=='?'&&*s!='/')){pattern++;s++;continue;}
        if(!star||*base=='/'||!*base)return 0;
        s=++base;pattern=star;
    }
    while(*pattern=='*')pattern++;
    return !*pattern;
}
int32_t xk_tool_match(int32_t glob,XIN(pattern),XIN(text)) {
    char p[129];
    if(!text10(pattern,pattern_n,p,sizeof p)||text_n>8192||(text_n&&memchr(text,0,text_n)))return -1;
    if(glob){
        char line[8193];
        if(text_n)memcpy(line,text,text_n);
        line[text_n]=0;
        int recursive=!strncmp(p,"**/",3);
        unsigned stars=0,total=0;
        for(const char *v=p+3*recursive;*v;v++){
            if(strchr("[]\\(){}|",*v)||(*v=='*'&&++stars>2)||((*v=='*'||*v=='?')&&++total>8))return -1;
        }
        if(glob==2&&!strchr(p,'/')){
            const char *last=strrchr(line,'/');
            return wildcard(p,last?last+1:line);
        }
        if(glob==2&&!strncmp(p,"./",2))return wildcard(p+2,line);
        if(!recursive)return wildcard(p,line);
        const char *part=line;
        for(;;){
            if(wildcard(p+3,part))return 1;
            part=strchr(part,'/');
            if(!part)return 0;
            ++part;
        }
    }
    int fold=!strncmp(p,"(?i)",4);
    if(fold&&pattern_n==4)return -1;
    if(strchr(p,'|'))return fold?-1:words9(p,text,text_n);
    if(!fold&&!strpbrk(p,"^$[](){}.*+?\\"))return find10(text,text_n,pattern,pattern_n)!=NULL;
    return simple(p+4*fold,text,text_n,fold);
}
