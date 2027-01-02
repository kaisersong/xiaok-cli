#ifndef XK_WINDOWS_H
#define XK_WINDOWS_H
#define WIN32_LEAN_AND_MEAN
#ifndef _WIN32_WINNT
#define _WIN32_WINNT 0x0a00
#endif
#include <windows.h>
#include <aclapi.h>
#include <sddl.h>
#include <bcrypt.h>
#include <stdint.h>
#include <stdbool.h>
#include <stdlib.h>
#include <stdio.h>
#include <wchar.h>
#include <string.h>
#include <limits.h>

#define MAX_PATH10 4096
#define TEXT_LIMIT (1024u*1024u)
#define COUNT(x) (sizeof(x)/sizeof((x)[0]))
#define XIN(name) const uint8_t *name,size_t name##_n
#define XOUT(name) uint8_t *name,size_t name##_n
#define INSTR(s) (const uint8_t *)(s),strlen(s)
#define VALID(h) ((h)!=NULL&&(h)!=INVALID_HANDLE_VALUE)
#define DROP(h) do{if(VALID(h))CloseHandle(h);(h)=NULL;}while(0)
#define RW_SHARE (FILE_SHARE_READ|FILE_SHARE_WRITE)
#define ATTR (READ_CONTROL|FILE_READ_ATTRIBUTES)
#define OFLAGS (FILE_FLAG_OPEN_REPARSE_POINT|FILE_FLAG_BACKUP_SEMANTICS)
typedef struct { wchar_t s[MAX_PATH10]; } Path;
typedef struct {
    Path path;
    HANDLE hold[96];
    unsigned count;
} Dir;
typedef struct {
    uint64_t id, size, modified, changed, created;
    DWORD volume, attributes, links;
} Stamp;
// PROFILE is only the metadata root. All durable children must use PRIVATE.
enum Access10 { NORMAL, PROJECT, PRIVATE, TRUSTED_BIN, PROFILE };
int utf16(XIN(s),wchar_t *dst,size_t cap);
int utf8(const wchar_t *s,char *dst,size_t cap);
int text10(XIN(s),char *dst,size_t capacity);
int join10(Path *path,const wchar_t *leaf);
int canonical10(HANDLE h,const wchar_t *path);
int name10(const wchar_t *name,int project);
int project_path10(XIN(input),Path *out);
int project_dir10(XIN(input),Path *out);
int profile10(Path *base);
int cwd10(Path *out);
int in10(const wchar_t *base,const wchar_t *name);
int owner10(HANDLE h,int mode);
int stamp10(HANDLE h,Stamp *s);
int identical10(const Stamp *a,const Stamp *b);
int same10(const Stamp *a,const Stamp *b);
int secured10(SECURITY_ATTRIBUTES *attr,const wchar_t *extra);
void drop10(Dir *dir);
int take10(Dir *dir,const Path *path,int mode,int create);
int parent10(Dir *dir,const Path *path,int mode);
int descend10(Dir *dir,const wchar_t *leaf,int mode,int create);
HANDLE leaf10(const Path *p,int mode,DWORD flags,DWORD sharing,Stamp *s);
HANDLE exclusive10(const Path *p);
int snapshot10(const Path *p,int mode,uint8_t *bytes,size_t cap,Stamp *st);
int atomic10(Dir *dir,const Path *p,int mode,const Stamp *expected,XIN(data));
int random10(wchar_t *name,size_t count);
int sha10(const void *scope,size_t sn,const void *data,size_t size,uint8_t digest[32]);
void hex10(const uint8_t *digest,char *out);
int trusted10(void);
int xk_interrupted(void);
uint64_t xk_monotonic8(void);
int32_t xk_tool_read(XIN(path),XOUT(data),XOUT(version));
int32_t xk_tool_walk(XIN(path),int32_t recurse,XOUT(buf));
int32_t xk_tool_match(int32_t glob,XIN(pat),XIN(text));
int32_t xk_rule6(XIN(pat),XIN(text));
#endif
