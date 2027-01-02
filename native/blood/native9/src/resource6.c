/* Resource services for macOS. Model data never selects a program, network
 * credential or an arbitrary configuration path. */
#include <arpa/inet.h>
#include <ctype.h>
#include <curl/curl.h>
#include <dirent.h>
#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <netinet/in.h>
#include <regex.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

extern int xk_interrupted(void);

#define RD (O_RDONLY | O_NOFOLLOW | O_CLOEXEC | O_NONBLOCK)
#define DIRFD (RD | O_DIRECTORY)
#define SAFE_WRITE (O_WRONLY | O_EXCL | O_NOFOLLOW | O_CLOEXEC | O_CREAT)
#define MARKER ".installed-by-blood"
static int copy_text(char *s, size_t cap, const uint8_t *raw, size_t n) {
    if (n>=cap || (n && memchr(raw,0,n))) return 0;
    if (n) memcpy(s, raw, n);
    s[n]=0;
    return 1;
}
static int plain_name(const char *s) {
    if (!*s || *s=='.' || strlen(s)>NAME_MAX || s[strlen(s)-1]=='.') return 0;
    for (const unsigned char *p=(const unsigned char *)s; *p; p++)
        if (*p<32 || *p==127 || *p=='\\' || *p=='/' || *p==':' || *p=='"') return 0;
    return 1;
}
static int safe_owned(const struct stat *st) {
    return st->st_uid==geteuid() && !(st->st_mode & (0022|S_ISUID|S_ISGID)) && !(st->st_flags&UF_HIDDEN);
}
static int next_dir(int parent, const char *name, int create) {
    if (create && mkdirat(parent,name,0700) && errno!=EEXIST) return -1;
    int d=openat(parent,name,DIRFD);
    struct stat st;
    if (d>=0 && (fstat(d,&st) || !safe_owned(&st))) {close(d);return -1;}
    return d;
}
static int regular_file(int d, const char *name, struct stat *st) {
    if (fstatat(d,name,st,AT_SYMLINK_NOFOLLOW) || !S_ISREG(st->st_mode) ||
        !safe_owned(st) || st->st_nlink!=1 || st->st_size<0 || st->st_size>1048576) return -1;
    int fd=openat(d,name,RD);
    struct stat actual;
    if (fd>=0 && (fstat(fd,&actual) || st->st_dev!=actual.st_dev || st->st_ino!=actual.st_ino ||
            !safe_owned(&actual) || st->st_size!=actual.st_size || actual.st_nlink!=1)) {
        close(fd);return -1;
    }
    return fd;
}
static int file_bytes(int dir, const char *name, uint8_t *buf, size_t cap) {
    struct stat st;
    int fd=regular_file(dir,name,&st);
    if (fd<0) return -1;
    int n=-1;
    if (st.st_size<=(off_t)cap) {
        n=(int)read(fd,buf,cap);
        if (n!=st.st_size) n=-1;
    }
    close(fd);
    return n;
}
static int new_file(int parent, const char *name, const uint8_t *data, size_t len) {
    int fd=openat(parent,name,SAFE_WRITE,0600);
    if (fd<0) return -1;
    int success=write(fd,data,len)==(ssize_t)len && !fsync(fd);
    if (close(fd)) success=0;
    return success?0:-1;
}
static int skill_root(int global, int create) {
    int base=-1;
    if (!global) {
        struct stat st;
        int cwd=open(".",DIRFD);
        if (cwd<0) return -1;
        if (!fstat(cwd,&st) && safe_owned(&st)) base=next_dir(cwd,".xiaok",create);
        close(cwd);
    } else {
        const char *config=getenv("XIAOK_CONFIG_DIR"), *home=getenv("HOME");
        int custom=config!=NULL;
        if (custom && home && !strcmp(config,home)) return -1;
        if (!custom) config=home;
        char path[PATH_MAX];
        if (!config || *config!='/' || strlcpy(path,config,sizeof path)>=sizeof path) return -1;
        char *rest=path+1,*s;
        base=open("/",DIRFD);
        while (base>=0 && (s=strsep(&rest,"/"))) {
            int fd=*s && strcmp(s,".") && strcmp(s,"..") ? openat(base,s,DIRFD):-1;
            close(base);
            if (fd<0) return -1;
            struct stat st;
            if (fstat(fd,&st) || (st.st_uid!=0 && st.st_uid!=geteuid()) ||
                ((st.st_mode&0022) && !(st.st_uid==0 && (st.st_mode&S_ISVTX))) ||
                (!rest && !safe_owned(&st))) { close(fd);return -1; }
            base=fd;
        }
        if (!custom && base>=0) {
            int fd=next_dir(base,".xiaok",create);
            close(base);base=fd;
        }
        if (base<0) return -1;
        struct stat st;
        char cwd[PATH_MAX], root[PATH_MAX];
        if (fstat(base,&st) || st.st_uid!=geteuid() ||
            ((st.st_mode&07777)!=0700 && (custom || (st.st_mode&07777)!=0755)) ||
            !getcwd(cwd,sizeof cwd) || fcntl(base,F_GETPATH,root)<0) { close(base); return -1; }
        size_t m=strlen(cwd), r=strlen(root);
        if (m<=1 || (m<=r && !memcmp(cwd,root,m) && (root[m]=='/' || !root[m])) ||
            (r<m && !memcmp(cwd,root,r) && cwd[r]=='/')) { close(base); return -1; }
    }
    if (base<0) return -1;
    int root=next_dir(base,"skills",create);
    close(base);
    return root;
}
struct listing { uint8_t *buf; size_t cap, used; unsigned visited; };
static int list_files(int dir,const char *prefix,int depth,struct listing *out) {
    int copy=dup(dir);
    if (copy<0) return -1;
    DIR *stream=fdopendir(copy);
    if (!stream) { close(copy); return -1; }
    int rc=0;
    struct dirent *ent;
    while ((ent=readdir(stream))) {
        if (++out->visited>1024 || xk_interrupted()) {rc=-1;break;}
        const char *s=ent->d_name;
        if (!plain_name(s)) continue;
        struct stat st;
        if (fstatat(dir,s,&st,AT_SYMLINK_NOFOLLOW) || !safe_owned(&st)) continue;
        if (S_ISDIR(st.st_mode) && depth<8) {
            char child[PATH_MAX];
            int n=snprintf(child,sizeof child,"%s%s/",prefix,s);
            if (n<0 || n>=(int)sizeof child) {rc=-1;break;}
            int fd=next_dir(dir,s,0);
            if (fd<0) continue;
            rc=list_files(fd,child,depth+1,out);
            close(fd);
            if (rc) break;
        } else if (S_ISREG(st.st_mode) && st.st_nlink==1 && st.st_size<=1048576) {
            size_t left=out->cap-out->used;
            int n=snprintf((char *)out->buf+out->used,left,"%lld\t%s%s\n",(long long)st.st_size,prefix,s);
            if (n<0 || (size_t)n>=left) {rc=-1;break;}
            out->used+=(size_t)n;
        }
    }
    closedir(stream);return rc;
}
static int asset(int dir, char *path, uint8_t *out, size_t cap) {
    if (!*path) {
        struct listing list={out,cap,0,0};
        return list_files(dir,"",0,&list)?-1:(int)list.used;
    }
    int d=dup(dir),rc=-1;
    if (d<0) return -1;
    char *part;
    for (int i=0;i<=8 && (part=strsep(&path,"/"));++i) {
        if (!plain_name(part)) break;
        if (!path) {rc=file_bytes(d,part,out,cap);break;}
        int next=next_dir(d,part,0);
        close(d);
        if (next<0) return -1;
        d=next;
    }
    close(d);return rc;
}
/* Only a managed install may be moved. Uninstall is reversible: no recursive
 * deletion, and backups are outside the directory scanned by the skill loader. */
int32_t xk_resource_skill(int32_t op, int32_t global, int32_t grant,
                         const uint8_t *nr,size_t nl,const uint8_t *kr,size_t kl,
                         const uint8_t *arg,size_t n,uint8_t *out,size_t cap) {
    char name[100],kind[24],path[PATH_MAX],stage[64];
    if (!copy_text(name,sizeof name,nr,nl) || !plain_name(name) ||
        !copy_text(kind,sizeof kind,kr,kl) || op<0 || op>3 || !cap || xk_interrupted()) return -1;
    for (char *p=name;*p;p++) if (!isalnum((unsigned char)*p) && !strchr("_.-",*p)) return -1;
    if (op>=2 && (grant!=1 || !isatty(0) || !isatty(1))) return -1;
    int root=skill_root(global,op==2);
    if (root<0) return -1;
    int d=-1,rc=-1;
    char legacy[104];
    snprintf(legacy,sizeof legacy,"%s.md",name);
    if (op==2) {
        struct stat current;
        if (!fstatat(root,legacy,&current,AT_SYMLINK_NOFOLLOW) || errno!=ENOENT) goto done;
        if (!n || n>65536) goto done;
        snprintf(stage,sizeof stage,".install-%08x%08x",arc4random(),arc4random());
        if (mkdirat(root,stage,0700)) goto done;
        d=next_dir(root,stage,0);
        if (d<0) goto done;
        if (new_file(d,"SKILL.md",arg,n) || new_file(d,MARKER,nr,nl) || xk_interrupted() ||
            renameatx_np(root,stage,root,name,RENAME_EXCL|RENAME_NOFOLLOW_ANY)) {
            unlinkat(d,"SKILL.md",0);unlinkat(d,MARKER,0);unlinkat(root,stage,AT_REMOVEDIR);
            goto done;
        }
        rc=0;
        goto done;
    }
    d=next_dir(root,name,0);
    if (d<0) {
        // 1.6.x profiles may contain a flat name.md alongside managed packages.
        if (errno==ENOENT) {
            if (op==0) rc=file_bytes(root,legacy,out,cap);
            if (op==1 && !n) {
                struct stat st;
                int fd=regular_file(root,legacy,&st);
                if(fd>=0){close(fd);rc=0;}
            }
        }
        goto done;
    }
    if (op==0) rc=file_bytes(d,"SKILL.md",out,cap);
    if (op==1 && (!strcmp(kind,"references") || !strcmp(kind,"scripts") || !strcmp(kind,"assets"))
        && copy_text(path,sizeof path,arg,n)) {
        int sub=next_dir(d,kind,0);
        if (sub>=0) {rc=asset(sub,path,out,cap);close(sub);}
        else if (!n && errno==ENOENT) rc=0;
    }
    if (op==3) {
        uint8_t owned[100];
        if (file_bytes(d,MARKER,owned,sizeof owned)!=(int)nl || memcmp(owned,nr,nl)) goto done;
        struct stat opened,current;
        if (fstat(d,&opened) || fstatat(root,name,&current,AT_SYMLINK_NOFOLLOW) ||
            opened.st_ino!=current.st_ino || opened.st_dev!=current.st_dev) goto done;
        int parent=next_dir(root,"..",0);
        if (parent<0) goto done;
        int stash=next_dir(parent,"blood-skill-backups",1);
        close(parent);
        if (stash<0) goto done;
        snprintf(stage,sizeof stage,"removed-%08x%08x",arc4random(),arc4random());
        if (!xk_interrupted() && !renameatx_np(root,name,stash,stage,RENAME_EXCL|RENAME_NOFOLLOW_ANY)) rc=0;
        close(stash);
    }
done:
    if (d>=0) close(d);
    close(root);
    return rc;
}

/* Fallback for an unconfigured LSP. No execution of project startup hooks. */
int32_t xk_resource_symbols(const uint8_t *input,size_t len,uint8_t *out,size_t cap) {
    static const char *pattern="^[[:space:]]*((export|default|declare|public|private|protected|pub|abstract|async)[[:space:]]+)*(class|interface|enum|struct|trait|impl|type|function|func|def|fn)[[:space:]]+([A-Za-z_$][A-Za-z0-9_$]*)";
    regex_t re;
    if (len>1048576 || memchr(input,0,len) || regcomp(&re,pattern,REG_EXTENDED)) return -1;
    size_t at=0,line=0,used=0;
    while (at<len && ++line<=50000 && !xk_interrupted()) {
        const uint8_t *p=input+at,*end=memchr(p,'\n',len-at);
        size_t n=end?(size_t)(end-p):len-at;
        at+=n+1;
        if (!n || n>8192) continue;
        char text[8193];memcpy(text,p,n);text[n]=0;
        regmatch_t m[5];
        if (regexec(&re,text,5,m,0)) continue;
        text[m[3].rm_eo]=text[m[4].rm_eo]=0;
        const char *kind=text+m[3].rm_so;
        if (!strcmp(kind,"def")||!strcmp(kind,"func")||!strcmp(kind,"fn")) kind="function";
        if (!strcmp(kind,"trait")) kind="interface";
        if (!strcmp(kind,"impl")) kind="class";
        int nr=snprintf((char *)out+used,cap-used,"%s [%s] line %zu\n",text+m[4].rm_so,kind,line);
        if (nr<0 || (size_t)nr>=cap-used) break;
        used+=(size_t)nr;
    }
    regfree(&re);
    return (int)used;
}


/* Some local DNS proxies map public names to 198.18/15. Only a user
 * argument may authorize a single DNS name, never an IP range or URL. */
static char mapped_hosts[16][254];
static size_t mapped_count;

int32_t xk_resource_route(const uint8_t *host,size_t n) {
    if (mapped_count==16 || !n || n>253) return 0;
    char *dest=mapped_hosts[mapped_count];
    size_t start=0;
    for(size_t i=0;i<n;i++) {
        unsigned char ch=host[i];
        if(ch>='A'&&ch<='Z') ch+='a'-'A';
        if(ch=='.') {
            if (start==i || i-start>63 || dest[i-1]=='-') return 0;
            start=i+1;
        } else if(ch=='-') {
            if(start==i) return 0;
        } else if(!(ch>='a'&&ch<='z') && !(ch>='0'&&ch<='9')) return 0;
        dest[i]=(char)ch;
    }
    dest[n]=0;
    if(!start || n-start<2 || n-start>63 || dest[n-1]=='-') return 0;
    for(size_t i=start;i<n;i++) if(dest[i]<'a'||dest[i]>'z') return 0;
    const char *deny[]={"lan","local","internal","localhost","arpa","invalid","test","home","onion",NULL};
    for(size_t i=0;deny[i];i++) if(!strcmp(dest+start,deny[i])) return 0;
    mapped_count++;return 1;
}

static int explicit_mapping(const char *url) {
    if(strncmp(url,"https://",8)) return 0;
    const char *host=url+8;
    size_t n=strcspn(host,"/?#");
    for(size_t i=0;i<mapped_count;i++)
        if(strlen(mapped_hosts[i])==n && !strncasecmp(mapped_hosts[i],host,n)) return 1;
    return 0;
}

struct fetch { uint8_t *out; size_t cap,used; int local,mapped; };
static int public_ip(uint32_t ip) {
    /* IPv4 only for untrusted URLs. Reject address ranges before connect,
     * including shared, documentation, benchmarking and multicast space. */
    uint32_t a=ip>>24,b=(ip>>16)&255,c=(ip>>8)&255;
    return a && a!=10 && a!=127 && a<224 &&
        !(a==100 && b>=64 && b<=127) && !(a==169 && b==254) &&
        !(a==172 && b>=16 && b<=31) && !(a==192 && (b==0 || b==168 || (b==88 && c==99))) &&
        !(a==198 && (b==18 || b==19 || (b==51 && c==100))) &&
        !(a==203 && b==0 && c==113);
}
static curl_socket_t checked_socket(void *user,curlsocktype purpose,struct curl_sockaddr *address) {
    struct fetch *s=user;
    if (purpose!=CURLSOCKTYPE_IPCXN || address->socktype!=SOCK_STREAM ||
        xk_interrupted()) return CURL_SOCKET_BAD;
    if (address->family==AF_INET && address->addrlen>=sizeof(struct sockaddr_in)) {
        struct sockaddr_in *v4=(struct sockaddr_in *)(void *)&address->addr;
        uint32_t ip=ntohl(v4->sin_addr.s_addr);
        int mapped=s->mapped && (ip>>17)==(0xc6120000u>>17);
        if (s->local ? ip!=INADDR_LOOPBACK : (!public_ip(ip) && !mapped) || ntohs(v4->sin_port)!=443)
            return CURL_SOCKET_BAD;
    } else if (s->local && address->family==AF_INET6 && address->addrlen>=sizeof(struct sockaddr_in6)) {
        struct sockaddr_in6 *v6=(struct sockaddr_in6 *)(void *)&address->addr;
        if (!IN6_IS_ADDR_LOOPBACK(&v6->sin6_addr)) return CURL_SOCKET_BAD;
    } else return CURL_SOCKET_BAD;
    return socket(address->family,address->socktype,address->protocol);
}
static size_t consume(char *ptr,size_t size,size_t n,void *user) {
    struct fetch *s=user;
    if (size!=1 || n>s->cap-s->used || xk_interrupted()) return 0;
    memcpy(s->out+s->used,ptr,n);
    s->used+=n;return n;
}
static int progress(void *unused,curl_off_t a,curl_off_t b,curl_off_t c,curl_off_t d) {
    (void)unused;(void)a;(void)b;(void)c;(void)d;return xk_interrupted();
}
static int kim_url(char *dest,size_t cap,const char *src,int op) {
    const char *hosts[]={"http://127.0.0.1","http://localhost","http://[::1]"};
    for (int i=0;i<3;i++) {
        size_t prefix=strlen(hosts[i]);
        if (strncasecmp(src,hosts[i],prefix)) continue;
        const char *rest=src+prefix;
        unsigned port=80;
        if (*rest==':') {
            rest++;
            size_t n=strspn(rest,"0123456789");
            if (!n || n>5) return 0;
            port=(unsigned)strtoul(rest,NULL,10);
            rest+=n;
        }
        if (!port || port>65535 || (*rest && strcmp(rest,"/"))) return 0;
        int n=snprintf(dest,cap,"%s:%u/%s",hosts[i==1?0:i],port,op==0?"health":"decide_batch");
        return n>0 && (size_t)n<cap;
    }
    return 0;
}
/* 0 K-IM status, 1 local batch, 2 public GET, 3 Bing RSS search. */
int32_t xk_resource_http(int32_t op,int32_t grant,const uint8_t *arg,size_t len,
                        const uint8_t *body,size_t count,uint8_t *out,size_t cap) {
    char value[8193],url[25000];
    if (op<0 || op>3 || !copy_text(value,sizeof value,arg,len) || !len ||
        (op!=0 && (grant!=1 || !isatty(0) || !isatty(1))) || xk_interrupted() ||
        (op==1 ? !count || count>262144 : count!=0)) return -1;
    if (op==2 && (strncmp(value,"https://",8) || strchr(value,'@') ||
        strchr(value,'\\') || strpbrk(value,"\n\r\t "))) return -1;
    if (op<2 && !kim_url(url,sizeof url,value,op)) return -1;
    const char *unsafe[]={"SSLKEYLOGFILE","SSL_CERT_FILE","SSL_CERT_DIR","OPENSSL_CONF","CURL_CA_BUNDLE",NULL};
    for (size_t i=0;unsafe[i];i++) {
        const char *v=getenv(unsafe[i]);if (v && *v) return -1;
    }
    CURL *e=curl_easy_init();
    if (!e) return -1;
    int result=-1;
    long status=0;
    struct curl_slist *headers=NULL;
    struct fetch data={out,cap,0,op<2,0};
    if (op==3) {
        char *q=curl_easy_escape(e,value,(int)len);
        if (!q) goto done;
        int n=snprintf(url,sizeof url,"https://www.bing.com/search?format=rss&q=%s",q);
        curl_free(q);
        if (n<=0 || (size_t)n>=sizeof url) goto done;
    }
#define RES_OPT(opt, val) do { if (curl_easy_setopt(e,CURLOPT_##opt,val)!=CURLE_OK) goto done; } while (0)
    if(op>=2) data.mapped=explicit_mapping(op==2?value:url);
    RES_OPT(URL,op==2?value:url);
    RES_OPT(PROTOCOLS_STR,op<2?"http":"https");
    RES_OPT(FOLLOWLOCATION,0L);
    RES_OPT(PROXY,"");
    RES_OPT(NETRC,(long)CURL_NETRC_IGNORED);
    RES_OPT(DISALLOW_USERNAME_IN_URL,1L);
    RES_OPT(FRESH_CONNECT,1L);
    RES_OPT(FORBID_REUSE,1L);
    RES_OPT(OPENSOCKETFUNCTION,checked_socket);
    RES_OPT(OPENSOCKETDATA,&data);
    RES_OPT(SSL_VERIFYPEER,1L);
    RES_OPT(SSL_VERIFYHOST,2L);
    RES_OPT(NOSIGNAL,1L);
    RES_OPT(CONNECTTIMEOUT_MS,op<2?2000L:5000L);
    RES_OPT(TIMEOUT_MS,op<2?6000L:15000L);
    RES_OPT(XFERINFOFUNCTION,progress);
    RES_OPT(NOPROGRESS,0L);
    RES_OPT(WRITEFUNCTION,consume);
    RES_OPT(WRITEDATA,&data);
    RES_OPT(USERAGENT,"xiaok-blood/0.6");
    if (op>=2) RES_OPT(IPRESOLVE,(long)CURL_IPRESOLVE_V4);
    if (op==1) {
        headers=curl_slist_append(NULL,"Content-Type: application/json");
        if (!headers) goto done;
        RES_OPT(HTTPHEADER,headers);
        RES_OPT(POSTFIELDSIZE,(long)count);
        RES_OPT(POSTFIELDS,(const char *)body);
    }
    if (curl_easy_perform(e)==CURLE_OK && !curl_easy_getinfo(e,CURLINFO_RESPONSE_CODE,&status) &&
        status==200 && data.used && !memchr(out,0,data.used)) result=(int)data.used;
done:
    curl_easy_cleanup(e);
    curl_slist_free_all(headers);
    return result;
#undef RES_OPT
}
