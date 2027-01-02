/* Registry v2 source transport. The only online sources are two fixed
 * HTTPS origins. The registry cannot supply an arbitrary URL or command.
 * Extraction never delegates paths, file metadata or links to libarchive. */
#include <CommonCrypto/CommonDigest.h>
#include <arpa/inet.h>
#include <curl/curl.h>
#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <removefile.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <time.h>
#include <unistd.h>

extern int xk_interrupted(void);
extern int xk_state_open7(const uint8_t *,size_t,int);
extern int xk_dir_source7(const char *);
extern int xk_mirror_place7(int,const char *,const uint8_t *,size_t);
struct archive;
struct archive_entry;
extern struct archive *archive_read_new(void);
extern int archive_read_support_format_tar(struct archive *);
extern int archive_read_support_filter_gzip(struct archive *);
extern int archive_read_open_memory(struct archive *,const void *,size_t);
extern int archive_read_next_header(struct archive *,struct archive_entry **);
extern ssize_t archive_read_data(struct archive *,void *,size_t);
extern int archive_read_free(struct archive *);
extern const char *archive_entry_pathname(struct archive_entry *);
extern const char *archive_entry_hardlink(struct archive_entry *);
extern const char *archive_entry_symlink(struct archive_entry *);
extern mode_t archive_entry_filetype(struct archive_entry *);
extern mode_t archive_entry_perm(struct archive_entry *);
extern int64_t archive_entry_size(struct archive_entry *);

#define REGISTRY7 "https://raw.githubusercontent.com/kaisersong/kai-xiaok-plugins/main/registry-v2.json"
#define TARBALL7 "https://codeload.github.com/kaisersong/kai-xiaok-plugins/tar.gz/"
#define MAX_SOURCE7 (64u*1024*1024)
#define MAX_ENTRIES7 4096
#define SHA_CHARS7 "0123456789abcdef"

static int field7(char *out,size_t cap,const uint8_t *p,size_t n) {
    if(!n || n>=cap || memchr(p,0,n) || memchr(p,'\n',n) || memchr(p,'\r',n))return 0;
    memcpy(out,p,n);out[n]=0;return 1;
}

struct buffer7 { uint8_t *data;size_t used,capacity,limit;int mapped; };

static curl_socket_t public7(void *arg,curlsocktype purpose,struct curl_sockaddr *address) {
    struct buffer7 *b=arg;
    if(xk_interrupted() || purpose!=CURLSOCKTYPE_IPCXN || address->family!=AF_INET ||
        address->socktype!=SOCK_STREAM || address->addrlen<sizeof(struct sockaddr_in))return CURL_SOCKET_BAD;
    struct sockaddr_in *addr=(struct sockaddr_in *)(void *)&address->addr;
    if(ntohs(addr->sin_port)!=443)return CURL_SOCKET_BAD;
    uint32_t ip=ntohl(addr->sin_addr.s_addr),a=ip>>24,d=(ip>>16)&255,c=(ip>>8)&255;
    if(!a || a==10 || a==127 || a>=224 || (a==100 && d>=64 && d<=127) ||
        (a==169 && d==254) || (a==172 && d>=16 && d<=31) ||
        (a==192 && (d==0 || d==168 || (d==88 && c==99))) ||
        (a==198 && ((!b->mapped && (d==18 || d==19)) || (d==51 && c==100))) ||
        (a==203 && d==0 && c==113))return CURL_SOCKET_BAD;
    return socket(address->family,address->socktype,address->protocol);
}
static size_t consume7(char *bytes,size_t size,size_t n,void *ctx) {
    struct buffer7 *b=ctx;
    if(size!=1 || n>b->limit-b->used || xk_interrupted())return 0;
    if(n+b->used>b->capacity){
        size_t next=(b->used+n)*2;
        if(next>b->limit)next=b->limit;
        void *data=realloc(b->data,next);
        if(!data)return 0;
        b->data=data;b->capacity=next;
    }
    if(n)memcpy(b->data+b->used,bytes,n);
    b->used+=n;
    return n;
}
static int abort7(void *ud,curl_off_t a,curl_off_t b,curl_off_t c,curl_off_t d){
    (void)ud;(void)a;(void)b;(void)c;(void)d;
    return xk_interrupted();
}
static int download7(const char *url,struct buffer7 *b) {
    const char *blocked[]={"SSLKEYLOGFILE","CURL_CA_BUNDLE","SSL_CERT_FILE","SSL_CERT_DIR","OPENSSL_CONF",NULL};
    for(size_t i=0;blocked[i];i++){
        const char *v=getenv(blocked[i]);if(v && *v)return 0;
    }
    CURL *conn=curl_easy_init();
    if(!conn)return 0;
    int result=0;
    long status=0;
#define OPT7(key,value) do{if(curl_easy_setopt(conn,CURLOPT_##key,value)!=CURLE_OK)goto done;}while(0)
    OPT7(URL,url);
    OPT7(PROTOCOLS_STR,"https");
    OPT7(FOLLOWLOCATION,0L);
    OPT7(PROXY,"");
    OPT7(NETRC,(long)CURL_NETRC_IGNORED);
    OPT7(DISALLOW_USERNAME_IN_URL,1L);
    OPT7(FRESH_CONNECT,1L);
    OPT7(FORBID_REUSE,1L);
    OPT7(IPRESOLVE,(long)CURL_IPRESOLVE_V4);
    OPT7(OPENSOCKETFUNCTION,public7);
    OPT7(OPENSOCKETDATA,b);
    OPT7(SSL_VERIFYPEER,1L);
    OPT7(SSL_VERIFYHOST,2L);
    OPT7(NOSIGNAL,1L);
    OPT7(CONNECTTIMEOUT_MS,8000L);
    OPT7(TIMEOUT_MS,b->limit==MAX_SOURCE7?120000L:12000L);
    OPT7(MAXFILESIZE_LARGE,(curl_off_t)b->limit);
    OPT7(XFERINFOFUNCTION,abort7);
    OPT7(NOPROGRESS,0L);
    OPT7(WRITEFUNCTION,consume7);
    OPT7(WRITEDATA,b);
    OPT7(USERAGENT,"xiaok-blood/0.7");
    if(curl_easy_perform(conn)==CURLE_OK && !curl_easy_getinfo(conn,CURLINFO_RESPONSE_CODE,&status) &&
       status==200 && b->used)result=1;
done:
    curl_easy_cleanup(conn);return result;
#undef OPT7
}
int32_t xk_registry7(int32_t mapped,uint8_t *bytes,size_t cap) {
    if(!cap || cap>1048576)return -1;
    struct buffer7 b={bytes,0,cap,cap,mapped==1};
    return download7(REGISTRY7,&b) && !memchr(bytes,0,b.used)?(int32_t)b.used:-1;
}

static int offline7(const char *folder,const char *commit,struct buffer7 *b) {
    int dir=xk_dir_source7(folder);
    if(dir<0)return 0;
    char file[64];
    snprintf(file,sizeof file,"%s.tar.gz",commit);
    int fd=openat(dir,file,O_RDONLY|O_NONBLOCK|O_NOFOLLOW|O_CLOEXEC);
    close(dir);
    if(fd<0)return 0;
    int ok=0;
    struct stat st;
    if(fstat(fd,&st) || !S_ISREG(st.st_mode) || st.st_uid!=geteuid() || st.st_nlink!=1 ||
        (st.st_mode&07022) || st.st_size<=0 || st.st_size>MAX_SOURCE7)goto done;
    b->capacity=(size_t)st.st_size;
    b->data=malloc(b->capacity);
    if(!b->data)goto done;
    while(b->used<b->capacity){
        ssize_t n=read(fd,b->data+b->used,b->capacity-b->used);
        if(n<=0 || xk_interrupted())goto done;
        b->used+=(size_t)n;
    }
    char extra;
    ok=read(fd,&extra,1)==0;
done:
    close(fd);return ok;
}

struct object7 { char *name;char record[73]; };
static int compare_name7(const void *a,const void *b) {
    const struct object7 *x=a,*y=b;
    return strcmp(x->name,y->name);
}
static void hex_digest7(const uint8_t *bytes,char out[65]){
    for(size_t i=0;i<32;i++){
        out[2*i]=SHA_CHARS7[bytes[i]>>4];
        out[2*i+1]=SHA_CHARS7[bytes[i]&15];
    }
    out[64]=0;
}
static int clean_path7(const char *name){
    if(!name || !*name || *name=='/' || strlen(name)>=PATH_MAX || strstr(name,"//"))return 0;
    unsigned depth=0;
    for(const char *p=name;*p;){
        size_t n=strcspn(p,"/");
        if(!n || n>255 || *p=='-' || ++depth>24 ||
            (*p=='.' && (n==1 || (n==2 && p[1]=='.'))))return 0;
        for(size_t i=0;i<n;i++)if((unsigned char)p[i]<32 || p[i]==127 || p[i]==':' || p[i]=='\\')return 0;
        p+=n;
        if(*p)p++;
    }
    return 1;
}
// Only members of the chosen plugin reach this check. Its portable v2
// source paths use ASCII. Non-ASCII is refused instead of guessing whether
// a target filesystem will fold Unicode names onto the same path.
static int allowed_member7(const char *path,mode_t type){
    if(!strcmp(path,".gitignore"))return type==S_IFREG;
    if(!clean_path7(path))return 0;
    for(size_t i=0;path[i];i++){
        if((unsigned char)path[i]>=128 || (path[i]=='.' && (!i || path[i-1]=='/')))return 0;
    }
    return 1;
}
static int compare_fold7(const void *a,const void *b){
    return strcasecmp(*(const char *const *)a,*(const char *const *)b);
}
static int distinct7(char **paths,size_t count){
    qsort(paths,count,sizeof *paths,compare_fold7);
    for(size_t i=1;i<count;i++){
        const char *a=paths[i-1],*b=paths[i];
        if(!strcasecmp(a,b))return 0;
        // Check the spelling of every common directory, even for different
        // files: Docs/first and docs/second must not merge during extraction.
        while(*a && *b){
            size_t n=strcspn(a,"/");
            if(n!=strcspn(b,"/") || strncasecmp(a,b,n))break;
            if(strncmp(a,b,n) || !a[n] || !b[n])return 0;
            a+=n+1;b+=n+1;
        }
    }
    return 1;
}
static int object7(struct archive *r,struct archive_entry *e,int folder,const char *name,struct object7 *entry){
    mode_t type=archive_entry_filetype(e);
    const char *link=archive_entry_symlink(e);
    int64_t bytes=archive_entry_size(e);
    mode_t bits=archive_entry_perm(e);
    if(bytes<0 || bytes>16777216 || (bits&07000) || !clean_path7(name))return 0;
    char sha[65];
    uint8_t digest[32];
    const char *mode=(bits&0111)?"100755":"100644";
    if(type==S_IFLNK && link && !strcmp(name,"SKILL.md") && !strcmp(link,"skills/slide-planner/SKILL.md")){
        // This upstream alias is included in the digest but never created.
        mode="120000";
        CC_SHA256(link,(CC_LONG)strlen(link),digest);
    }else{
        if(type!=S_IFREG || link)return 0;
        size_t n=(size_t)bytes;
        unsigned char *data=malloc(n+1);
        if(!data)return 0;
        int ok=archive_read_data(r,data,n+1)==bytes && !xk_interrupted();
        if(ok){
            CC_SHA256(data,(CC_LONG)n,digest);
            if(folder>=0 && strcmp(name,".gitignore"))ok=xk_mirror_place7(folder,name,data,n);
        }
        free(data);
        if(!ok)return 0;
    }
    hex_digest7(digest,sha);
    if(snprintf(entry->record,sizeof entry->record,"%s %s\t",mode,sha)!=72)return 0;
    entry->name=strdup(name);
    return entry->name!=NULL;
}

// As in the original CLI's integrity.ts, sort UTF-8 paths bytewise. Hash the
// tracked mode, raw blob SHA-256, tab, path and a terminating zero per file.
static int source_pass7(struct buffer7 *b,int folder,const char *name,const char *commit,const char *expected) {
    if(b->used<20 || b->data[0]!=0x1f || b->data[1]!=0x8b)return 0;
    struct archive *r=archive_read_new();
    if(!r)return 0;
    struct object7 *entries=calloc(MAX_ENTRIES7,sizeof *entries);
    char **paths=calloc(MAX_ENTRIES7,sizeof *paths);
    int ok=0;
    size_t count=0,total=0,files=0,names=0;
    if(!paths || !entries || archive_read_support_filter_gzip(r) || archive_read_support_format_tar(r) ||
       archive_read_open_memory(r,b->data,b->used))goto done;
    char root[90],prefix[192];
    snprintf(root,sizeof root,"kai-xiaok-plugins-%s/",commit);
    snprintf(prefix,sizeof prefix,"%splugins/%s/",root,name);
    struct archive_entry *e;
    while(!xk_interrupted()){
        int rc=archive_read_next_header(r,&e);
        if(rc==1)break;
        if(rc || ++files>16384 || archive_entry_hardlink(e))goto done;
        const char *path=archive_entry_pathname(e);
        int64_t size=archive_entry_size(e);
        if(!clean_path7(path) || strncmp(path,root,strlen(root)) || size<0 ||
            size>MAX_SOURCE7 || (total+=(size_t)size)>167772160)goto done;
        if(strncmp(path,prefix,strlen(prefix)))continue;
        const char *relative=path+strlen(prefix);
        mode_t type=archive_entry_filetype(e);
        if(!*relative && type==S_IFDIR)continue;
        if(!allowed_member7(relative,type) || names>=MAX_ENTRIES7 || !(paths[names]=strdup(relative)))goto done;
        names++;
        if(type==S_IFDIR)continue;
        if(count>=MAX_ENTRIES7 || !object7(r,e,folder,relative,entries+count))goto done;
        count++;
    }
    if(!count || xk_interrupted() || !distinct7(paths,names))goto done;
    qsort(entries,count,sizeof *entries,compare_name7);
    CC_SHA256_CTX hash;
    uint8_t digest[32];char tree[65];
    CC_SHA256_Init(&hash);
    for(size_t i=0;i<count;i++){
        if(i && !strcmp(entries[i-1].name,entries[i].name))goto done;
        CC_SHA256_Update(&hash,entries[i].record,72);
        CC_SHA256_Update(&hash,entries[i].name,(CC_LONG)(strlen(entries[i].name)+1));
    }
    CC_SHA256_Final(digest,&hash);hex_digest7(digest,tree);
    ok=!strcmp(tree,expected);
done:
    if(archive_read_free(r))ok=0;
    for(size_t i=0;i<count;i++)free(entries[i].name);
    free(entries);
    for(size_t i=0;i<names;i++)free(paths[i]);
    free(paths);
    return ok;
}

static char staging7[PATH_MAX],identity7[128];
static int marker7(const char *root,char tag[128]) {
    struct stat st;
    if(lstat(root,&st) || !S_ISDIR(st.st_mode) || st.st_uid!=geteuid() || (st.st_mode&07777)!=0700)return 0;
    int n=snprintf(tag,128,"%d-%llu-%lld-%ld",st.st_dev,(unsigned long long)st.st_ino,
        (long long)st.st_birthtimespec.tv_sec,st.st_birthtimespec.tv_nsec);
    return n>0 && n<128;
}
static int cleanup7(const char *dir,const char *identity){
    char tag[128];
    if(!marker7(dir,tag) || strcmp(identity,tag))return 0;
    return removefile(dir,NULL,REMOVEFILE_RECURSIVE)==0;
}
void xk_decide7(int32_t keep) {
    if(!keep && staging7[0] && identity7[0])(void)cleanup7(staging7,identity7);
    staging7[0]=identity7[0]=0;
}
int32_t xk_forget7(const uint8_t *base,size_t bn,const uint8_t *path,size_t pn,const uint8_t *id,size_t in) {
    char folder[PATH_MAX],root[PATH_MAX],tag[128];
    if(!field7(root,sizeof root,path,pn) || !field7(tag,sizeof tag,id,in))return 0;
    int parent=xk_state_open7(base,bn,0);
    if(parent<0)return 0;
    int ok=fcntl(parent,F_GETPATH,folder)==0;
    close(parent);
    size_t n=ok?strlen(folder):0;
    if(!n || n+8+16!=pn || strncmp(folder,root,n) || strncmp("/source.",root+n,8) ||
        strspn(root+n+8,SHA_CHARS7)!=16)return 0;
    return cleanup7(root,tag);
}

int32_t xk_checkout7(const uint8_t *base,size_t bn,const uint8_t *plugin,size_t nn,
                     const uint8_t *commit,size_t cn,const uint8_t *tree,size_t tn,
                     const uint8_t *local,size_t ln,int32_t mapped,uint8_t *out,size_t cap) {
    char name[64],sha[41],digest[65],offline[PATH_MAX],url[256],directory[PATH_MAX];
    if(staging7[0] || cn!=40 || tn!=64 || !field7(name,sizeof name,plugin,nn) ||
        strspn(name,"abcdefghijklmnopqrstuvwxyz0123456789-_")!=nn || name[0]=='-' ||
        !field7(sha,sizeof sha,commit,cn) || strspn(sha,SHA_CHARS7)!=cn ||
        !field7(digest,sizeof digest,tree,tn) || strspn(digest,SHA_CHARS7)!=tn ||
        (ln && !field7(offline,sizeof offline,local,ln)))return -1;
    struct buffer7 buf={NULL,0,0,MAX_SOURCE7,mapped==1};
    int result=-1,folder=-1,parent=-1;
    snprintf(url,sizeof url,TARBALL7 "%s",sha);
    if(ln?!offline7(offline,sha,&buf):!download7(url,&buf))goto done;
    // First pass authenticates every path, blob and tree, with no filesystem
    // output. Second pass reads the same private, immutable in-memory bytes.
    if(!source_pass7(&buf,-1,name,sha,digest))goto done;
    parent=xk_state_open7(base,bn,1);
    if(parent<0 || fcntl(parent,F_GETPATH,directory)<0)goto done;
    char key[32];
    snprintf(key,sizeof key,"source.%08x%08x",arc4random(),arc4random());
    int n=snprintf(staging7,sizeof staging7,"%s/%s",directory,key);
    if(n<=0 || n>=(int)sizeof staging7 || mkdirat(parent,key,0700))goto done;
    folder=openat(parent,key,O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);
    if(folder<0 || !marker7(staging7,identity7) || !source_pass7(&buf,folder,name,sha,digest))goto done;
    char current[128];
    if(!marker7(staging7,current) || strcmp(current,identity7))goto done;
    int count=snprintf((char *)out,cap,"%s\n%s",staging7,identity7);
    if(count>0 && (size_t)count<cap)result=count;
done:
    if(folder>=0)close(folder);
    if(parent>=0)close(parent);
    if(result<=0)xk_decide7(0);
    free(buf.data);
    return result;
}
