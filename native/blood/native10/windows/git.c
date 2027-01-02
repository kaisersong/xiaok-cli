/* Offline read-only Git. libgit2 sees a private, bounded view. It never
 * opens the live repository, local configuration, hooks, alternates, remotes
 * or attributes. No command processor or Git installation is involved. */
#include "workspace.h"
#include <git2.h>
#include <stdarg.h>
typedef struct {
    uint8_t *buf;
    size_t used,cap,bytes;
    unsigned count;
    uint64_t deadline;
    git_repository *repo;
    git_index *index;
} View;

static int available(View *v){return !xk_interrupted()&&xk_monotonic8()<v->deadline;}
static int append(View *v,const char *fmt,...){
    if(!available(v)||v->used>=v->cap)return 0;
    va_list args;va_start(args,fmt);
    int n=vsnprintf((char*)v->buf+v->used,v->cap-v->used,fmt,args);
    va_end(args);
    if(n<0||(size_t)n>=v->cap-v->used)return 0;
    v->used+=n;return 1;
}
static int copy_entry(View *v,const Dir *src,const Path *dest,const wchar_t *name,int optional){
    Path from=src->path,to=*dest;
    if(!name10(name,0)||!join10(&from,name)||!join10(&to,name)||++v->count>60000||!available(v))return 0;
    Stamp before,after;
    HANDLE f=leaf10(&from,NORMAL,GENERIC_READ,FILE_SHARE_READ,&before);
    if(!f)return optional;
    if(!VALID(f))return 0;
    HANDLE out=NULL;
    uint8_t data[65536];
    int ok=0;
    if(before.size>256u*TEXT_LIMIT-v->bytes)goto done;
    out=CreateFileW(to.s,GENERIC_WRITE,0,NULL,CREATE_NEW,FILE_FLAG_OPEN_REPARSE_POINT,NULL);
    if(!VALID(out))goto done;
    for(uint64_t left=before.size;left;){
        DWORD n=0,w=0;
        if(!available(v)||!ReadFile(f,data,sizeof data,&n,NULL)||!n||n>left||
           !WriteFile(out,data,n,&w,NULL)||w!=n)goto done;
        left-=n;
    }
    v->bytes+=before.size;
    ok=stamp10(f,&after)&&same10(&before,&after)&&owner10(f,NORMAL);
done:
    DROP(out);CloseHandle(f);return ok;
}
static int hex(const wchar_t *s,size_t n){
    return wcslen(s)==n&&wcsspn(s,L"0123456789abcdef")==n;
}
enum Part {OBJECTS,LOOSE,PACK,HEADS};
static int mirror(View *v,Dir *src,const Path *dest,enum Part kind,unsigned depth){
    Path mask=src->path;
    WIN32_FIND_DATAW f;
    if(depth>16||!join10(&mask,L"*"))return 0;
    HANDLE it=FindFirstFileW(mask.s,&f);
    if(!VALID(it))return GetLastError()==ERROR_FILE_NOT_FOUND;
    int ok=0;
    do{
        const wchar_t *s=f.cFileName;
        if(s[0]=='.')continue;
        if(!available(v)||!name10(s,0)||++v->count>60000)goto done;
        int folder=(f.dwFileAttributes&FILE_ATTRIBUTE_DIRECTORY)!=0;
        enum Part child=kind;
        if(kind==OBJECTS){
            if(hex(s,2))child=LOOSE;
            else if(!wcscmp(s,L"pack"))child=PACK;
            else continue;
            if(!folder)goto done;
        }
        if(kind==LOOSE&&(folder||!hex(s,38)))continue;
        if(kind==PACK){
            size_t n=wcslen(s);
            if(folder||n<49||wcsncmp(s,L"pack-",5)||wcsspn(s+5,L"0123456789abcdef")!=40||
               (wcscmp(s+45,L".idx")&&wcscmp(s+45,L".pack")))continue;
        }
        if(folder){
            Dir sub={0};sub.path=src->path;
            Path out;
            if(descend10(&sub,s,TRUSTED_BIN,0)!=1)goto done;
            int pass=fresh10(&out,dest,s)&&mirror(v,&sub,&out,child,depth+1);
            drop10(&sub);if(!pass)goto done;
        }else if(!copy_entry(v,src,dest,s,0))goto done;
    }while(FindNextFileW(it,&f));
    ok=GetLastError()==ERROR_NO_MORE_FILES;
done:
    FindClose(it);return ok;
}
static int metadata(View *v,const Path *root,const Path *work){
    Dir src={0},objects={0},refs={0};
    Path repo,odb,branches,heads,config;
    int ok=0;
    if(take10(&src,root,PROJECT,0)!=1||!copy_entry(v,&src,work,L".gitignore",1)||
       descend10(&src,L".git",TRUSTED_BIN,0)!=1||!fresh10(&repo,work,L".git")||
       !copy_entry(v,&src,&repo,L"HEAD",0)||!copy_entry(v,&src,&repo,L"index",1)||
       !copy_entry(v,&src,&repo,L"packed-refs",1))goto done;
    config=repo;
    const char text[]="[core]\nrepositoryformatversion = 0\nfilemode = false\nsymlinks = false\nignorecase = true\nautocrlf = true\n";
    if(!join10(&config,L"config")||!new_file10(&config,text,sizeof text-1))goto done;
    objects.path=refs.path=src.path;
    if(descend10(&objects,L"objects",TRUSTED_BIN,0)!=1||!fresh10(&odb,&repo,L"objects")||
       !mirror(v,&objects,&odb,OBJECTS,0)||descend10(&refs,L"refs",TRUSTED_BIN,0)!=1||
       !fresh10(&branches,&repo,L"refs")||!fresh10(&heads,&branches,L"heads"))goto done;
    int r=descend10(&refs,L"heads",TRUSTED_BIN,0);
    ok=r==0||(r==1&&mirror(v,&refs,&heads,HEADS,0));
done:
    drop10(&objects);drop10(&refs);drop10(&src);return ok;
}
/* Reject aliases before asking the diff engine to touch the working copy.
 * A regular hidden path may exist in the index but is never displayed. */
static int inspect_path(const char *path){
    wchar_t text[MAX_PATH10];
    if(!path||!*path||strchr(path,'\\')||!utf16(INSTR(path),text,COUNT(text)))return -1;
    int visible=1;
    wchar_t *part=text;
    for(int depth=0;depth<=32;depth++){
        wchar_t *end=wcschr(part,L'/');
        if(end)*end=0;
        if(!name10(part,0)||wcschr(part,'~'))return -1;
        if(!name10(part,1))visible=0;
        if(!end)return visible;
        part=end+1;
    }
    return -1;
}
static int visible(const git_diff_delta *d){
    if(!d)return 1;
    if(d->old_file.mode==GIT_FILEMODE_LINK||d->new_file.mode==GIT_FILEMODE_LINK||
       d->old_file.mode==GIT_FILEMODE_COMMIT||d->new_file.mode==GIT_FILEMODE_COMMIT)return 0;
    return inspect_path(d->old_file.path)==1&&inspect_path(d->new_file.path)==1;
}
static int missing(const char *name){
    /* An omitted, blocked or oversized live file must not appear deleted. */
    Path root;
    wchar_t path[MAX_PATH10];
    Dir d={0};
    if(!cwd10(&root)||!utf16(INSTR(name),path,COUNT(path))||take10(&d,&root,PROJECT,0)!=1)return -1;
    int ok=0;
    wchar_t *leaf=path,*end;
    while((end=wcschr(leaf,'/'))!=NULL){
        *end=0;
        int r=descend10(&d,leaf,PROJECT,0);
        if(r!=1){ok=!r;goto done;}
        leaf=end+1;
    }
    Path p=d.path;
    if(join10(&p,leaf))ok=GetFileAttributesW(p.s)==INVALID_FILE_ATTRIBUTES&&GetLastError()==ERROR_FILE_NOT_FOUND;
done:
    drop10(&d);return ok;
}
static int status(View *v){
    git_status_options opts;
    if(git_status_options_init(&opts,GIT_STATUS_OPTIONS_VERSION))return 0;
    opts.flags=GIT_STATUS_INCLUDE_UNTRACKED|GIT_STATUS_RECURSE_UNTRACKED_DIRS|GIT_STATUS_EXCLUDE_SUBMODULES;
    git_status *s=NULL;
    if(git_status_workdir(&s,v->repo,&opts))return 0;
    int ok=1;
    for(size_t i=0;ok&&i<git_status_entrycount(s);i++){
        const git_status_entry *e=git_status_byindex(s,i);
        if(!e||e->status&(GIT_STATUS_CONFLICTED|GIT_STATUS_WORKDIR_UNREADABLE)){ok=0;break;}
        if(!visible(e->head_to_index)||!visible(e->index_to_workdir))continue;
        git_diff_delta *d=e->index_to_workdir?e->index_to_workdir:e->head_to_index;
        if(!d){ok=0;break;}
        const char *path=d->new_file.path;
        unsigned code=e->status;
        char x=code&GIT_STATUS_INDEX_NEW?'A':code&GIT_STATUS_INDEX_DELETED?'D':code&GIT_STATUS_INDEX_MODIFIED?'M':
            code&GIT_STATUS_INDEX_TYPECHANGE?'T':' ';
        char y=code&GIT_STATUS_WORKDIR_NEW?'?':code&GIT_STATUS_WORKDIR_DELETED?'D':code&GIT_STATUS_WORKDIR_MODIFIED?'M':
            code&GIT_STATUS_WORKDIR_TYPECHANGE?'T':' ';
        if(y=='D'&&missing(path)!=1){ok=0;break;}
        if(y=='?'&&x==' ')x='?';
        ok=append(v,"%c%c %s\n",x,y,path);
    }
    git_status_free(s);return ok;
}
static int whitespace(View *v,git_patch *patch,const char *path,int *bad){
    for(size_t i=0;i<git_patch_num_hunks(patch);i++){
        size_t count=0;
        if(git_patch_get_hunk(NULL,&count,patch,i))return 0;
        for(size_t j=0;j<count;j++){
            const git_diff_line *line=NULL;
            if(git_patch_get_line_in_hunk(&line,patch,i,j))return 0;
            if(line->origin!=GIT_DIFF_LINE_ADDITION)continue;
            size_t n=line->content_len;
            while(n&&(line->content[n-1]=='\n'||line->content[n-1]=='\r'))n--;
            if(n&&(line->content[n-1]==' '||line->content[n-1]=='\t')){
                *bad=1;
                if(!append(v,"%s:%d: trailing whitespace\n",path,line->new_lineno))return 0;
            }
        }
    }
    return 1;
}
static int diff(View *v,int staged,int stat,int check,int *bad){
    git_diff *delta=NULL;git_tree *tree=NULL;git_commit *head=NULL;
    git_reference *ref=NULL;
    git_diff_options opts=GIT_DIFF_OPTIONS_INIT;
    opts.flags=GIT_DIFF_IGNORE_SUBMODULES;
    opts.max_size=TEXT_LIMIT;
    int ok=0;
    if(staged){
        int r=git_repository_head(&ref,v->repo);
        if(r!=GIT_EUNBORNBRANCH&&(r||git_commit_lookup(&head,v->repo,git_reference_target(ref))||
            git_commit_tree(&tree,head)))goto done;
        if(git_diff_tree_to_index(&delta,v->repo,tree,v->index,&opts))goto done;
    }else if(git_diff_index_to_workdir(&delta,v->repo,v->index,&opts))goto done;
    for(size_t i=0;i<git_diff_num_deltas(delta);i++){
        const git_diff_delta *d=git_diff_get_delta(delta,i);
        if(!available(v)||!d)goto done;
        if(!visible(d))continue;
        const char *name=d->new_file.path;
        if(!staged&&d->status==GIT_DELTA_DELETED&&missing(name)!=1)goto done;
        git_patch *patch=NULL;
        if(git_patch_from_diff(&patch,delta,i))goto done;
        if(!patch){if(!append(v,"%s | binary\n",name))goto done;continue;}
        int pass;
        if(stat){
            size_t added=0,removed=0;
            pass=!git_patch_line_stats(NULL,&added,&removed,patch)&&append(v,"%s | +%zu -%zu\n",name,added,removed);
        }else if(check)pass=whitespace(v,patch,name,bad);
        else {
            git_buf text=GIT_BUF_INIT;
            pass=!git_patch_to_buf(&text,patch)&&text.size<v->cap-v->used&&
                 !memchr(text.ptr,0,text.size);
            if(pass&&text.size){memcpy(v->buf+v->used,text.ptr,text.size);v->used+=text.size;}
            git_buf_dispose(&text);
        }
        git_patch_free(patch);
        if(!pass)goto done;
    }
    ok=1;
done:
    git_reference_free(ref);git_commit_free(head);git_tree_free(tree);git_diff_free(delta);return ok;
}
static int branches(View *v){
    git_branch_iterator *it=NULL;
    if(git_branch_iterator_new(&it,v->repo,GIT_BRANCH_LOCAL))return 0;
    git_branch_t type;
    git_reference *ref=NULL;
    int r;
    while(!(r=git_branch_next(&ref,&type,it))){
        const char *name=NULL;
        int ok=!git_branch_name(&name,ref)&&append(v,"%s %s\n",git_branch_is_head(ref)==1?"*":" ",name);
        git_reference_free(ref);
        if(!ok){r=-1;break;}
    }
    git_branch_iterator_free(it);return r==GIT_ITEROVER;
}
static int history(View *v){
    git_reference *ref=NULL;git_commit *commit=NULL;
    int ok=!git_repository_head(&ref,v->repo)&&!git_commit_lookup(&commit,v->repo,git_reference_target(ref));
    git_reference_free(ref);
    for(int i=0;i<20&&ok;i++){
        char hash[12];git_oid_tostr(hash,sizeof hash,git_commit_id(commit));
        const char *summary=git_commit_summary(commit);
        ok=summary&&append(v,"%.7s %s\n",hash,summary);
        if(!ok||!git_commit_parentcount(commit))break;
        git_commit *prior=NULL;
        ok=!git_commit_parent(&prior,commit,0);git_commit_free(commit);commit=prior;
    }
    git_commit_free(commit);return ok;
}
static int query(View *v,const char *cmd,const Path *root,int *bad){
    if(!strcmp(cmd,"git status")||!strcmp(cmd,"git status --short")||!strcmp(cmd,"git status -s"))return status(v);
    if(!strcmp(cmd,"git branch"))return branches(v);
    if(!strcmp(cmd,"git log --oneline"))return history(v);
    if(!strcmp(cmd,"git rev-parse --is-inside-work-tree"))return append(v,"true\n");
    if(!strcmp(cmd,"git rev-parse --show-toplevel")){
        char path[4*MAX_PATH10];return utf8(root->s,path,sizeof path)&&append(v,"%s\n",path);
    }
    if(!strcmp(cmd,"git ls-files")){
        for(size_t i=0;i<git_index_entrycount(v->index);i++){
            const git_index_entry *e=git_index_get_byindex(v->index,i);
            if(!e||(inspect_path(e->path)==1&&!append(v,"%s\n",e->path)))return 0;
        }
        return 1;
    }
    if(strncmp(cmd,"git diff",8))return 0;
    const char *rest=cmd+8;
    int staged=!strncmp(rest," --cached",9)||!strncmp(rest," --staged",9);
    if(staged)rest+=9;
    if(*rest&&strcmp(rest," --stat")&&strcmp(rest," --check"))return 0;
    return diff(v,staged,!strcmp(rest," --stat"),!strcmp(rest," --check"),bad);
}
int repository10(const char *cmd,const char *relative,uint64_t ms,XOUT(buf),XOUT(meta)){
    if(strncmp(cmd,"git ",4)||strcmp(relative,"."))return -8;
    Scratch s={0};Path root,work;
    char cwd[4*MAX_PATH10],empty[4*MAX_PATH10];
    View v={.buf=buf,.cap=buf_n,.deadline=xk_monotonic8()+ms};
    int result=-7,init=0,bad=0;
    if(!project_path10(INSTR("."),&root)||!scratch10(&s,NULL)||!fresh10(&work,&s.dir,L"view")||
       !metadata(&v,&root,&work)||!project_copy10(&work)||!utf8(work.s,cwd,sizeof cwd)||
       !utf8(s.dir.s,empty,sizeof empty)||git_libgit2_init()<1)goto done;
    init=1;
    if(git_libgit2_opts(GIT_OPT_SET_HOMEDIR,empty)||
       git_libgit2_opts(GIT_OPT_SET_SEARCH_PATH,GIT_CONFIG_LEVEL_SYSTEM,empty)||
       git_libgit2_opts(GIT_OPT_SET_SEARCH_PATH,GIT_CONFIG_LEVEL_XDG,empty)||
       git_libgit2_opts(GIT_OPT_SET_SEARCH_PATH,GIT_CONFIG_LEVEL_GLOBAL,empty)||
       git_repository_open_ext(&v.repo,cwd,GIT_REPOSITORY_OPEN_NO_SEARCH,NULL)||
       git_repository_index(&v.index,v.repo)||git_index_entrycount(v.index)>65536)goto done;
    for(size_t i=0;i<git_index_entrycount(v.index);i++){
        const git_index_entry *e=git_index_get_byindex(v.index,i);
        if(!e||inspect_path(e->path)<0||git_index_entry_stage(e))goto done;
    }
    if(query(&v,cmd,&root,&bad))result=bad;
done:
    git_index_free(v.index);git_repository_free(v.repo);
    if(init)git_libgit2_shutdown();
    if(xk_interrupted())result=-3;
    else if(!available(&v))result=-2;
    if(!cleanup10(&s))result=-6;
    snprintf((char*)meta,meta_n,"0:%zu:%d",result>=0?v.used:0,result<0?1:bad);
    return result;
}
