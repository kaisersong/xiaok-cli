/* Optional extension-only CPython distribution: no Python lookup, pip, Node
 * or shell. Input comes from a plugin explicitly selected at registration.
 * No packages are installed on the machine. */
#include <CommonCrypto/CommonDigest.h>
#include <dirent.h>
#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <stdint.h>
#include <stdlib.h>
#include <stdio.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

/* Only the public sequential reader ABI exposed by the Darwin SDK. Never
 * ask libarchive to extract to a filesystem or apply paths, links or modes. */
struct archive;
struct archive_entry;
extern struct archive *archive_read_new(void);
extern int archive_read_support_format_zip(struct archive *);
extern int archive_read_open_memory(struct archive *,const void *,size_t);
extern int archive_read_next_header(struct archive *,struct archive_entry **);
extern ssize_t archive_read_data(struct archive *,void *,size_t);
extern int archive_read_free(struct archive *);
extern const char *archive_entry_pathname(struct archive_entry *);
extern const char *archive_entry_hardlink(struct archive_entry *);
extern const char *archive_entry_symlink(struct archive_entry *);
extern mode_t archive_entry_filetype(struct archive_entry *);
extern int64_t archive_entry_size(struct archive_entry *);
extern int xk_interrupted(void);
extern int xk_dir_source7(const char *);

static int part7(const char *s) {
    if(!*s || *s=='.' || strlen(s)>255 || strchr(s,'/') || strchr(s,':') || strchr(s,'\\'))return 0;
    for(const unsigned char *p=(const unsigned char *)s;*p;p++)if(*p<32 || *p==127)return 0;
    return 1;
}
static int below7(int parent,const char *path,int create) {
    if(!path || strlen(path)>=PATH_MAX)return -1;
    char copy[PATH_MAX];strcpy(copy,path);
    int fd=dup(parent);
    if(fd<0)return -1;
    char *p=copy;
    while(p){
        char *part=strsep(&p,"/");
        if(!part7(part)){close(fd);errno=EINVAL;return -1;}
        if(create && mkdirat(fd,part,0700) && errno!=EEXIST){close(fd);return -1;}
        int child=openat(fd,part,O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);
        int saved=errno;
        close(fd);fd=child;
        if(fd<0){errno=saved;return -1;}
        struct stat st;
        if(fstat(fd,&st) || (st.st_uid!=geteuid() && st.st_uid!=0) || (st.st_mode&0022)){
            close(fd);errno=EINVAL;return -1;
        }
    }
    return fd;
}
static int put7(int folder,const char *leaf,const unsigned char *bytes,size_t n) {
    if(!part7(leaf))return 0;
    int fd=openat(folder,leaf,O_WRONLY|O_CREAT|O_CLOEXEC|O_EXCL|O_NOFOLLOW,0400);
    if(fd<0)return 0;
    while(n){
        ssize_t w=write(fd,bytes,n);
        if(w<0 && errno==EINTR)continue;
        if(w<=0){close(fd);return 0;}
        bytes+=w;n-=(size_t)w;
    }
    return !close(fd);
}
static unsigned char *get7(int dir,const char *leaf,size_t *n) {
    if(!part7(leaf))return NULL;
    int fd=openat(dir,leaf,O_RDONLY|O_NONBLOCK|O_CLOEXEC|O_NOFOLLOW);
    if(fd<0)return NULL;
    struct stat s;
    unsigned char *bytes=NULL;
    if(fstat(fd,&s) || !S_ISREG(s.st_mode) || (s.st_uid!=geteuid() && s.st_uid!=0) ||
       (s.st_mode&07022) || s.st_nlink!=1 || s.st_size<0 || s.st_size>16777216)goto done;
    *n=(size_t)s.st_size;
    bytes=malloc(*n+1);
    if(!bytes)goto done;
    for(size_t off=0;off<*n;){
        ssize_t r=read(fd,bytes+off,*n-off);
        if(r<0 && errno==EINTR)continue;
        if(r<=0){free(bytes);bytes=NULL;goto done;}
        off+=(size_t)r;
    }
    if(read(fd,bytes+*n,1)!=0){free(bytes);bytes=NULL;}
done:
    close(fd);return bytes;
}

struct bundle7 {
    CC_SHA256_CTX hash;
    int staging;
    unsigned files,entries,wheels;
    size_t size,inflated;
};
static int suffix7(const char *s,const char *tail){
    size_t n=strlen(s),m=strlen(tail);
    return n>=m && !strcmp(s+n-m,tail);
}
static int wheel7(struct bundle7 *b,int site,const unsigned char *data,size_t size) {
    struct archive *r=archive_read_new();
    if(!r)return 0;
    int ok=0;
    if(archive_read_support_format_zip(r) || archive_read_open_memory(r,data,size))goto done;
    struct archive_entry *e;
    for(;;){
        int status=archive_read_next_header(r,&e);
        if(status==1){ok=1;break;}
        if(status!=0 || ++b->entries>8192 || archive_entry_hardlink(e) ||
           archive_entry_symlink(e) || xk_interrupted())break;
        const char *path=archive_entry_pathname(e);
        if(!path || !*path || strlen(path)>=512 || path[0]=='/' || path[0]=='.' ||
           strstr(path,"/.") || strstr(path,"//") || strchr(path,'\\') || strchr(path,':'))break;
        mode_t type=archive_entry_filetype(e);
        if(type==S_IFDIR)continue;
        if(type!=S_IFREG || suffix7(path,".pth") || suffix7(path,".pyc"))break;
        int64_t n=archive_entry_size(e);
        if(n<0 || n>16777216 || b->inflated+(size_t)n>100663296)break;
        b->inflated+=(size_t)n;
        unsigned char *buf=malloc((size_t)n+1);
        if(!buf)break;
        ssize_t count=archive_read_data(r,buf,(size_t)n+1);
        if(count!=n){free(buf);break;}
        char name[512];strcpy(name,path);
        char *leaf=strrchr(name,'/');
        int parent;
        if(leaf){*leaf++=0;parent=below7(site,name,1);}
        else {leaf=name;parent=dup(site);}
        int placed=parent>=0 && put7(parent,leaf,buf,(size_t)n);
        if(parent>=0)close(parent);
        free(buf);
        if(!placed)break;
    }
done:
    archive_read_free(r);
    return ok;
}

static int compare7(const void *a,const void *b) {
    return strcmp(*(const char *const *)a,*(const char *const *)b);
}

static void bind7(struct bundle7 *b,const void *bytes,size_t size) {
    uint64_t len=(uint64_t)size;
    CC_SHA256_Update(&b->hash,&len,sizeof len);
    CC_SHA256_Update(&b->hash,bytes,(CC_LONG)size);
}

// Deterministic directory walk. The digest binds the final relative path,
// length and every byte visible to the service, including its Python modules.
static int tree7(struct bundle7 *b,int dir,const char *target,int kind,int depth) {
    if(depth>16 || strlen(target)>700 || b->files>=8192)return 0;
    DIR *items=fdopendir(dup(dir));
    if(!items)return 0;
    int ok=0,dest=-1;
    char **names=calloc(2048,sizeof *names);
    size_t count=0;
    if(!names)goto done;
    for(;;){
        errno=0;
        struct dirent *e=readdir(items);
        if(!e){if(errno)goto done;break;}
        char *name=e->d_name;
        if(name[0]=='.' || !strcmp(name,"__pycache__") || !strcmp(name,"tests") ||
           !strcmp(name,"node_modules"))continue;
        if(kind==1 && !suffix7(name,".py"))continue;
        if(kind==2 && (!suffix7(name,".whl") ||
           (!suffix7(name,"-none-any.whl") && !suffix7(name,"-macosx_11_0_arm64.whl"))))continue;
        if(!part7(name) || count==2048 || !(names[count]=strdup(name)))goto done;
        count++;
    }
    qsort(names,count,sizeof *names,compare7);
    if(b->staging>=0){
        dest=below7(b->staging,target,1);
        if(dest<0)goto done;
    }
    for(size_t i=0;i<count;i++){
        if(xk_interrupted() || ++b->files>8192)goto done;
        const char *name=names[i];
        struct stat st;
        if(fstatat(dir,name,&st,AT_SYMLINK_NOFOLLOW))goto done;
        char path[PATH_MAX];
        int length=snprintf(path,sizeof path,"%s/%s",target,name);
        if(length<=0 || length>=(int)sizeof path)goto done;
        if(S_ISDIR(st.st_mode) && !kind){
            int child=below7(dir,name,0);
            if(child<0)goto done;
            int copied=tree7(b,child,path,kind,depth+1);
            close(child);
            if(!copied)goto done;
            continue;
        }
        size_t n=0;
        unsigned char *bytes=get7(dir,name,&n);
        if(!bytes)goto done;
        bind7(b,path,(size_t)length);
        bind7(b,bytes,n);
        if(kind==2)b->wheels++;
        b->size+=n;
        int placed=b->size<=134217728 && (dest<0 || put7(dest,name,bytes,n));
        free(bytes);
        if(!placed)goto done;
    }
    ok=1;
done:
    for(size_t i=0;i<count;i++)free(names[i]);
    free(names);
    closedir(items);
    if(dest>=0)close(dest);
    return ok;
}

static int directory7(struct bundle7 *b,int root,const char *from,const char *to,int kind,int optional) {
    int dir=below7(root,from,0);
    if(dir<0)return optional && errno==ENOENT;
    int ok=tree7(b,dir,to,kind,0);
    close(dir);
    return ok;
}

static int unpack7(struct bundle7 *b) {
    int site=below7(b->staging,"lib/python3.11/site-packages",1);
    if(site<0)return 0;
    int wheels=below7(b->staging,"wheels",0);
    DIR *list=wheels<0?NULL:fdopendir(wheels);
    if(!list){close(site);if(wheels>=0)close(wheels);return 0;}
    unsigned accepted=0;
    struct dirent *e;
    while((e=readdir(list))){
        const char *name=e->d_name;
        if(name[0]=='.')continue;
        size_t n=0;
        unsigned char *data=get7(wheels,name,&n);
        int ok=data && wheel7(b,site,data,n);
        free(data);
        if(!ok)break;
        accepted++;
    }
    closedir(list);
    close(site);
    return accepted==b->wheels;
}

int xk_bundle_prepare7(const char *root,const char *runtime,const char *server,
                       int dest,char *hex,const char *expected) {
    if(!part7(server) || strlen(server)>64)return 0;
    int source=xk_dir_source7(root),lib=xk_dir_source7(runtime);
    int ok=0;
    if(source<0 || lib<0)goto done;
    struct bundle7 b={.staging=dest};
    CC_SHA256_Init(&b.hash);
    char subdir[96],target[128];
    snprintf(subdir,sizeof subdir,"mcp-servers/%s",server);
    snprintf(target,sizeof target,"plugin/%s",subdir);
    if(!directory7(&b,source,subdir,target,1,0) ||
       !directory7(&b,source,"references","plugin/references",0,1) ||
       !directory7(&b,source,"themes","plugin/themes",0,1) ||
       !directory7(&b,source,"schemas","plugin/schemas",0,1) ||
       !directory7(&b,lib,"bundled-python/darwin-arm64/python/lib/python3.11","lib/python3.11",0,0) ||
       !directory7(&b,lib,"bundled-wheels","wheels",2,0) || !b.wheels || b.wheels>128)goto done;
    unsigned char digest[32];CC_SHA256_Final(digest,&b.hash);
    for(int i=0;i<32;i++)snprintf(hex+2*i,3,"%02x",digest[i]);
    if(dest<0)ok=1;
    else if(expected && !strcmp(expected,hex))ok=unpack7(&b);
done:
    if(source>=0)close(source);
    if(lib>=0)close(lib);
    return ok;
}

int32_t xk_bundle_hash7(const uint8_t *input,size_t len,uint8_t *hex,size_t cap) {
    if(!len || len>2*PATH_MAX+80 || memchr(input,0,len) || cap<65)return 0;
    char copy[2*PATH_MAX+81];memcpy(copy,input,len);copy[len]=0;
    char *p=copy,*root=strsep(&p,"\n"),*runtime=strsep(&p,"\n");
    if(!runtime || !p || strchr(p,'\n'))return 0;
    return xk_bundle_prepare7(root,runtime,p,-1,(char *)hex,NULL);
}

// Only names are returned. Never follow a plugin directory, pointer or alias
// during discovery. Manifest validation is a separate explicit operation.
int32_t xk_candidates7(const uint8_t *path,size_t len,int32_t active,uint8_t *out,size_t cap) {
    if(!len || len>=PATH_MAX || memchr(path,0,len))return -1;
    char folder[PATH_MAX];memcpy(folder,path,len);folder[len]=0;
    int root=xk_dir_source7(folder);
    if(root<0)return 0;
    DIR *d=fdopendir(root);
    if(!d){close(root);return -1;}
    size_t n=0;
    struct dirent *e;
    unsigned count=0;
    while((e=readdir(d))){
        if(++count>2048){closedir(d);return -1;}
        const char *name=e->d_name;
        if(!part7(name))continue;
        size_t bytes=strlen(name);
        struct stat meta;
        if(fstatat(root,name,&meta,AT_SYMLINK_NOFOLLOW))continue;
        if(active){
            if(!S_ISREG(meta.st_mode) || !suffix7(name,".json") || bytes<=5)continue;
            bytes-=5;
        }else if(!S_ISDIR(meta.st_mode))continue;
        if(bytes>64 || n+bytes+1>cap)continue;
        memcpy(out+n,name,bytes);n+=bytes;out[n++]='\n';
    }
    closedir(d);return (int32_t)n;
}

int xk_mirror_place7(int root,const char *name,const uint8_t *body,size_t count) {
    if(!name || !*name || name[0]=='/' || strlen(name)>=PATH_MAX)return 0;
    char path[PATH_MAX];strcpy(path,name);
    char *part=strrchr(path,'/');
    int parent;
    if(part){*part++=0;parent=below7(root,path,1);}
    else {parent=dup(root);part=path;}
    if(parent<0)return 0;
    int ok=put7(parent,part,body,count);
    close(parent);
    return ok;
}

// Files are inventoried under an explicitly installed skill. Text is read
// on demand in Blood and compared to this exact digest before disclosure.
static int inventory7(int dir,const char *prefix,unsigned depth,uint8_t *out,size_t cap,
                      size_t *used,size_t *total,unsigned *visited) {
    if(depth>12)return 0;
    int copy=dup(dir);
    if(copy<0)return 0;
    DIR *items=fdopendir(copy);
    if(!items){close(copy);return 0;}
    int ok=0;
    while(!xk_interrupted()){
        errno=0;
        struct dirent *e=readdir(items);
        if(!e){ok=!errno;break;}
        const char *name=e->d_name;
        if(*name=='.' || !strcmp(name,"__pycache__") || !strcmp(name,"node_modules"))continue;
        struct stat st;
        if(!part7(name) || ++*visited>1024 || fstatat(dir,name,&st,AT_SYMLINK_NOFOLLOW))break;
        char path[PATH_MAX];
        int n=snprintf(path,sizeof path,"%s%s%s",prefix,*prefix?"/":"",name);
        if(n<=0 || n>=(int)sizeof path)break;
        if(S_ISDIR(st.st_mode)){
            int child=below7(dir,name,0);
            if(child<0)break;
            int rc=inventory7(child,path,depth+1,out,cap,used,total,visited);
            close(child);
            if(!rc)break;
            continue;
        }
        if(!S_ISREG(st.st_mode) || st.st_nlink!=1 || (st.st_mode&07022))break;
        if(st.st_size<=0 || st.st_size>1048576)continue;
        const char *skip[]={"secret","token","passwd","password","credential","keychain","id_rsa","cookie",
            ".p12",".pfx",".key",".pem",NULL};
        int sensitive=0;
        for(unsigned i=0;skip[i];i++)if(strcasestr(name,skip[i]))sensitive=1;
        if(sensitive)continue;
        size_t size=0;
        unsigned char *bytes=get7(dir,name,&size);
        if(!bytes)break;
        *total+=size;
        if(*total>16777216 || size>1048576){free(bytes);break;}
        if(memchr(bytes,0,size)){free(bytes);continue;}
        unsigned char digest[32];
        CC_SHA256(bytes,(CC_LONG)size,digest);
        free(bytes);
        char sha[65];
        for(int i=0;i<32;i++)snprintf(sha+2*i,3,"%02x",digest[i]);
        int bytes_out=snprintf((char *)out+*used,cap-*used,"%s\t%zu\t%s\n",sha,size,path);
        if(bytes_out<=0 || (size_t)bytes_out>=cap-*used)break;
        *used+=(size_t)bytes_out;
    }
    closedir(items);return ok;
}

int32_t xk_assets7(const uint8_t *root,size_t rn,const uint8_t *type,size_t tn,uint8_t *out,size_t cap) {
    char base[PATH_MAX],kind[16];
    if(!rn || rn>=sizeof base || memchr(root,0,rn) || !tn || tn>=sizeof kind || memchr(type,0,tn))return -1;
    memcpy(base,root,rn);base[rn]=0;
    memcpy(kind,type,tn);kind[tn]=0;
    if(strcmp(kind,"scripts") && strcmp(kind,"references") && strcmp(kind,"assets"))return -1;
    int directory=xk_dir_source7(base);
    if(directory<0)return -1;
    int folder=below7(directory,kind,0),error=errno;
    close(directory);
    if(folder<0)return error==ENOENT?0:-1;
    size_t used=0,total=0;
    unsigned visited=0;
    int rc=inventory7(folder,"",0,out,cap,&used,&total,&visited);
    close(folder);
    return rc?(int32_t)used:-1;
}
