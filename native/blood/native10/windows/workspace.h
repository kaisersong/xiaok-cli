#ifndef XIAOK_WORKSPACE_H
#define XIAOK_WORKSPACE_H
#include "container.h"

typedef struct {
    Dir parent;
    Path dir;
    HANDLE root;
    unsigned entries;
    size_t bytes;
} Scratch;
void project_busy10(int active);
int scratch10(Scratch *,PSID sandbox);
int cleanup10(Scratch *);
int fresh10(Path *out,const Path *parent,const wchar_t *leaf);
int new_file10(const Path *p,const void *bytes,size_t n);
int native_dirs10(Path *project,Path *cache,const Path *root,const Container10 *c);
int isolated10(const Path *exe,wchar_t *args,const Path *work,const Path *temp,
               const Path *tools,Container10 *profile,uint64_t ms,XOUT(buf),XOUT(meta));
int project_copy10(const Path *dest);
int repository10(const char *cmd,const char *relative,uint64_t ms,XOUT(buf),XOUT(meta));
#endif
