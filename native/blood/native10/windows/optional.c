/* The Windows catalogue deliberately omits macOS-only capabilities.
 * Blood generates a shared host ABI even for disabled services. Fail closed
 * when a caller attempts any of them outside the catalogue. */
#include "host.h"

int32_t xk_unseal9(XIN(id),XIN(blob),XIN(aad),int32_t interactive,XOUT(data)){return 0;}
int32_t xk_resource_route(XIN(host)){return 0;}
int32_t xk_resource_http(int32_t op,int32_t grant,XIN(address),XIN(body),XOUT(out)){return -1;}
int32_t xk_resource_skill(int32_t op,int32_t global,int32_t grant,XIN(name),XIN(kind),XIN(args),XOUT(out)){return -1;}
int32_t xk_resource_symbols(XIN(text),XOUT(out)){return -1;}
int32_t xk_registry7(int32_t mapped,XOUT(out)){return -1;}
int32_t xk_candidates7(XIN(path),int32_t active,XOUT(out)){return -1;}
int32_t xk_checkout7(XIN(base),XIN(name),XIN(commit),XIN(tree),XIN(local),int32_t mapped,XOUT(out)){return -1;}
int32_t xk_forget7(XIN(base),XIN(path),XIN(tag)){return 0;}
void xk_decide7(int32_t keep){}
int32_t xk_assets7(XIN(root),XIN(kind),XOUT(bytes)){return -1;}
int32_t xk_mirror7(XIN(file),XIN(content),XOUT(root)){return -1;}
int32_t xk_bundle_hash7(XIN(meta),XOUT(data)){return -1;}
int32_t xk_hash7(XIN(path),int32_t exe,XOUT(out)){return -1;}
int32_t xk_wire_open7(int32_t kind,XIN(path),XIN(digest),XIN(args),XIN(key)){return 0;}
int32_t xk_wire_begin7(uint64_t timeout){return 0;}
int32_t xk_wire_kind7(void){return 0;}
void xk_wire_close7(void){}
int32_t xk_wire_send7(XIN(frame)){return 0;}
int32_t xk_wire_read7(int32_t exact,XOUT(data)){return -1;}
int32_t xk_crew_start(XIN(frame),XIN(key)){return -1;}
int32_t xk_crew_token(XOUT(data)){return -1;}
int32_t xk_crew_receive(XOUT(data),int32_t wait){return -1;}
int32_t xk_crew_poll(int32_t slot,int32_t timeout,XOUT(data)){return -1;}
void xk_crew_stop(int32_t slot){}
void xk_crew_close(void){}
int32_t xk_crew_send(int32_t slot,XIN(data)){return -1;}
int32_t xk_lease7(XIN(base),XIN(key),int32_t op){return -1;}
int32_t xk_detach7(XIN(model),int32_t tailnet,uint64_t timeout){return -1;}
void xk_drop7(void){}
int32_t xk_wait7(int32_t timeout){return -1;}
int32_t xk_handshake7(void){return -1;}
/* The phase-five fallback is not authorized. The Agent must pass through
 * shell6_run and consume its exact approval first. */
int32_t xk_tool_bash(XIN(path),XIN(cmd),XIN(arg),XIN(version),uint64_t ms,int32_t grant,XOUT(data),XOUT(child)){return -1;}
