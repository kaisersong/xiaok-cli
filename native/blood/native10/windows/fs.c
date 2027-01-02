#include "host.h"

int random10(wchar_t *name,size_t count) {
    unsigned char bytes[16];
    if(count<33||BCryptGenRandom(NULL,bytes,sizeof bytes,BCRYPT_USE_SYSTEM_PREFERRED_RNG))return 0;
    const wchar_t *hex=L"0123456789abcdef";
    for(int i=0;i<16;i++){name[2*i]=hex[bytes[i]>>4];name[2*i+1]=hex[bytes[i]&15];}
    name[32]=0;return 1;
}
int sha10(const void *scope,size_t sn,const void *data,size_t size,uint8_t digest[32]) {
    BCRYPT_ALG_HANDLE alg=NULL;
    BCRYPT_HASH_HANDLE hash=NULL;
    int ok=sn<=UINT32_MAX&&size<=UINT32_MAX&&!BCryptOpenAlgorithmProvider(&alg,BCRYPT_SHA256_ALGORITHM,NULL,0)&&
        !BCryptCreateHash(alg,&hash,NULL,0,NULL,0,0)&&(!sn||!BCryptHashData(hash,(PUCHAR)scope,(ULONG)sn,0))&&
        (!size||!BCryptHashData(hash,(PUCHAR)data,(ULONG)size,0))&&!BCryptFinishHash(hash,digest,32,0);
    if(hash)BCryptDestroyHash(hash);
    if(alg)BCryptCloseAlgorithmProvider(alg,0);
    return ok;
}
void hex10(const uint8_t *digest,char *out) {
    for(size_t i=0;i<32;i++)snprintf(out+2*i,3,"%02x",digest[i]);
}
HANDLE exclusive10(const Path *p) {
    SECURITY_ATTRIBUTES sa;
    if(!secured10(&sa,NULL))return NULL;
    HANDLE h=CreateFileW(p->s,GENERIC_READ|GENERIC_WRITE|DELETE,0,&sa,CREATE_NEW,
        FILE_ATTRIBUTE_TEMPORARY|FILE_FLAG_DELETE_ON_CLOSE|FILE_FLAG_OPEN_REPARSE_POINT,NULL);
    LocalFree(sa.lpSecurityDescriptor);
    if(!VALID(h))return NULL;
    return h;
}
static int checked(XIN(path),XOUT(buf),int policy) {
    Path file;
    int n=utf16(path,path_n,file.s,COUNT(file.s));
    if(n<4)return -1;
    for(int i=0;i<n;i++)if(file.s[i]=='/')file.s[i]=L'\\';
    Dir parent={0};
    int mode=policy?NORMAL:PRIVATE;
    int r=parent10(&parent,&file,mode);
    if(r!=1)return policy&&r==0?0:-1;
    if(!parent.count||!owner10(parent.hold[parent.count-1],mode)){drop10(&parent);return -1;}
    Stamp st;
    r=snapshot10(&file,mode,buf,buf_n,&st);
    drop10(&parent);
    return policy&&r==-2?0:r<=0?-1:r;
}
int32_t xk_private_read(XIN(path),XOUT(buf)){return checked(path,path_n,buf,buf_n,0);}
int32_t xk_policy_read(XIN(path),XOUT(buf)){return checked(path,path_n,buf,buf_n,1);}

static int durable10(HANDLE h,XIN(data)) {
    if(data_n>INT_MAX)return 0;
    DWORD n=0;
    if(data_n&&(!WriteFile(h,data,(DWORD)data_n,&n,NULL)||n!=data_n))return 0;
    return FlushFileBuffers(h)!=0;
}
static int publish10(HANDLE h,const wchar_t *path,int overwrite) {
    size_t len=wcslen(path)*sizeof(wchar_t);
    size_t size=sizeof(FILE_RENAME_INFO)+len;
    FILE_RENAME_INFO *rename=calloc(1,size);
    if(!rename)return 0;
    rename->Flags=overwrite?FILE_RENAME_FLAG_REPLACE_IF_EXISTS|FILE_RENAME_FLAG_POSIX_SEMANTICS:0;
    rename->FileNameLength=(DWORD)len;
    memcpy(rename->FileName,path,len);
    int ok=SetFileInformationByHandle(h,overwrite?FileRenameInfoEx:FileRenameInfo,rename,(DWORD)size);
    free(rename);
    return ok;
}
// Keep both handles pinned. NTFS may preserve the replaced name's creation
// time during rename. Across this rename compare the full volume and file ID.
// The stricter Stamp comparison still applies to every pre-approval snapshot.
static int pinned_id(HANDLE h,const FILE_ID_INFO *expected) {
    FILE_ID_INFO current;
    return GetFileInformationByHandleEx(h,FileIdInfo,&current,sizeof current)&&
        current.VolumeSerialNumber==expected->VolumeSerialNumber&&
        !memcmp(&current.FileId,&expected->FileId,sizeof current.FileId);
}
// A successful rename followed by a failed identity check is ambiguous.
// Never stage over a live user path or delete a replacement by name.
int atomic10(Dir *dir,const Path *p,int mode,const Stamp *expected,XIN(data)) {
    size_t parent=wcslen(dir->path.s);
    if(!dir->count||!in10(dir->path.s,p->s)||p->s[parent]!='\\'||
       !name10(p->s+parent+1,mode==PROJECT)||
       !owner10(dir->hold[dir->count-1],mode))return 0;
    Path tmp=dir->path;
    wchar_t name[48]=L".xk-";
    if(!random10(name+4,COUNT(name)-4)||!join10(&tmp,name))return 0;
    SECURITY_ATTRIBUTES sa;
    if(!secured10(&sa,NULL))return 0;
    HANDLE h=CreateFileW(tmp.s,GENERIC_READ|GENERIC_WRITE|DELETE,FILE_SHARE_READ,&sa,CREATE_NEW,
        FILE_ATTRIBUTE_NORMAL|FILE_FLAG_OPEN_REPARSE_POINT,NULL);
    LocalFree(sa.lpSecurityDescriptor);
    if(!VALID(h))return 0;
    Stamp before,after,live;
    FILE_ID_INFO staged;
    int result=0;
    HANDLE previous=NULL,verify=NULL;
    if(!durable10(h,data,data_n)||!GetFileInformationByHandleEx(h,FileIdInfo,&staged,sizeof staged)||
       !stamp10(h,&before)||!canonical10(h,tmp.s)||before.links!=1||
       before.size!=data_n||!owner10(h,PRIVATE))goto done;
    if(expected){
        previous=leaf10(p,mode,GENERIC_READ,FILE_SHARE_READ|FILE_SHARE_DELETE,&live);
        if(!VALID(previous)||!same10(expected,&live)||(live.attributes&FILE_ATTRIBUTE_READONLY))goto done;
    }
    if(!owner10(dir->hold[dir->count-1],mode)||!canonical10(dir->hold[dir->count-1],dir->path.s))goto done;
    if(mode==PROJECT&&(!trusted10()||xk_interrupted()))goto done;
    // Keep the approved target and every parent pinned through publication.
    // Unsupported volumes must never fall back to delete-then-create.
    if(previous&&(!canonical10(previous,p->s)||!stamp10(previous,&live)||
       !same10(expected,&live)||!owner10(previous,mode)))goto done;
    if(!publish10(h,p->s,expected!=NULL))goto done;
    result=-1;
    if(previous){
        FILE_STANDARD_INFO old;
        if(!GetFileInformationByHandleEx(previous,FileStandardInfo,&old,sizeof old)||
           (old.NumberOfLinks&&!old.DeletePending))goto done;
    }
    if(!stamp10(h,&after)||!pinned_id(h,&staged)||after.links!=1||after.size!=data_n||
       !canonical10(h,p->s)||!owner10(h,PRIVATE))goto done;
    verify=leaf10(p,mode,0,RW_SHARE|FILE_SHARE_DELETE,&live);
    if(VALID(verify)&&identical10(&live,&after)&&live.size==data_n&&pinned_id(verify,&staged))result=1;
done:
    DROP(previous); DROP(verify);
    if(!result){
        FILE_DISPOSITION_INFO delete_file={TRUE};
        SetFileInformationByHandle(h,FileDispositionInfo,&delete_file,sizeof delete_file);
    }
    CloseHandle(h);
    return result;
}
