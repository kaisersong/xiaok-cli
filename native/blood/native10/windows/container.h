#ifndef XK_CONTAINER10_H
#define XK_CONTAINER10_H
#include "host.h"

/* A single proposal or execution, never a process-wide shared profile.
 * Planning derives only an identity. Ownership starts at S_OK, and is
 * held until all handles in the corresponding Job have been closed. */
typedef struct {
    wchar_t name[64];
    PSID sid;
    SID_AND_ATTRIBUTES read;
    HMODULE userenv;
    HRESULT (WINAPI *remove)(PCWSTR);
    Path root;
    int owned;
} Container10;

int native_enabled10(void);
int derive10(Container10 *);
int start_container10(Container10 *);
int release_container10(Container10 *);
#endif
