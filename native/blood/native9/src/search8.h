/* Called only after Blood validates the pattern and the normal permission
 * service approves grep. The directory walk never opens a sibling through a
 * string path. Use the same checked descriptors and snapshots as read/edit.
 * A hit is just a candidate; Blood still reads and verifies the whole file
 * before exposing anything and applies pagination to sorted results. */
#ifndef XK_SEARCH8_H
#define XK_SEARCH8_H

static int64_t now_ms(void);
int32_t xk_tool_match(int32_t,const uint8_t *,size_t,const uint8_t *,size_t);

/* No general regex alternation. Compile at most eight choices into a bounded
 * set of literal pieces. Leading and trailing anchors belong to one branch;
 * ".*" separates pieces on a single line. No recursion or backtracking. */
struct piece9 { unsigned start, length; };
struct choice9 {
    unsigned count, head, tail;
    struct piece9 pieces[3];
};
struct alternatives9 {
    uint8_t bytes[128];
    unsigned count, by_line;
    struct choice9 choices[8];
};

static int parse_choices9(struct alternatives9 *out,const char *p) {
    unsigned used=0;
    *out=(struct alternatives9){0};
    if (strlen(p)>sizeof out->bytes) return 0;
    for (;;) {
        if (out->count>=8) return 0;
        struct choice9 *c=&out->choices[out->count++];
        if (*p=='^') { c->head=1; p++; }
        unsigned start=used;
        struct piece9 *word=&c->pieces[c->count++];
        word->start=used;
        while (*p && *p!='|') {
            if (*p=='$' && (!p[1] || p[1]=='|')) { c->tail=1; p++; break; }
            if (*p=='.' && p[1]=='*') {
                if (!word->length || c->count>=3) return 0;
                word=&c->pieces[c->count++];
                word->start=used;
                p+=2;
                continue;
            }
            if (*p=='\\') {
                p++;
                if (!*p || !strchr(".[]^$*+?(){}\\",*p)) return 0;
            } else if (strchr("^$.[]*+?(){}",*p)) return 0;
            if (*p=='\r' || *p=='\n' || used>=sizeof out->bytes) return 0;
            out->bytes[used++]=(uint8_t)*p++;
            word->length++;
        }
        if (!word->length || used-start<2) return 0;
        if (c->head || c->tail || c->count>1) out->by_line=1;
        if (!*p) return 1;
        p++;
    }
}

static int choices_match9(const struct alternatives9 *a,const uint8_t *line,size_t size) {
    for (unsigned i=0;i<a->count;i++) {
        const struct choice9 *c=&a->choices[i];
        size_t pos=0;
        unsigned k=0;
        for (;k<c->count;k++) {
            size_t n=c->pieces[k].length;
            const uint8_t *token=a->bytes+c->pieces[k].start;
            if (n>size-pos) break;
            if (!k && c->head) {
                if (memcmp(line,token,n)) break;
                pos=n;
            } else if (k+1==c->count && c->tail) {
                if (memcmp(line+size-n,token,n)) break;
                pos=size;
            } else {
                const uint8_t *hit=memmem(line+pos,size-pos,token,n);
                if (!hit) break;
                pos=(size_t)(hit-line)+n;
            }
        }
        if (k==c->count && (!c->tail || pos==size)) return 1;
    }
    return 0;
}

static int words9(const char *pattern,const uint8_t *text,size_t size) {
    struct alternatives9 parsed;
    return parse_choices9(&parsed,pattern) ? choices_match9(&parsed,text,size) : -1;
}

struct filter8 {
    char pattern[129], glob[129], kind[1025];
    int literal,error;
    struct alternatives9 alternatives;
    size_t prefix;
    regex_t re;
    size_t total;
    uint8_t *scratch;
    int64_t deadline;
};

static int stopped8(struct filter8 *q) {
    if (xk_interrupted()) q->error=-6;
    else if (now_ms()>q->deadline) q->error=-4;
    return q->error!=0;
}

static int candidate8(int dir,const char *name,const char *relative,struct filter8 *q) {
    if (q->glob[0] && xk_tool_match(2,(uint8_t *)q->glob,strlen(q->glob),
                                   (const uint8_t *)relative,strlen(relative))!=1) return 0;
    size_t nl=strlen(name),kl=strlen(q->kind);
    if (kl && (nl<=kl || name[nl-kl-1]!='.' || strcmp(name+nl-kl,q->kind))) return 0;
    if (stopped8(q)) return -1;
    struct stat st;
    int fd=open_file(dir,name,&st);
    if (fd<0) return 0;  /* Changed or not visible through the normal boundary. */
    size_t size=st.st_size;
    q->total+=size;
    if (q->total>128ULL*1024*1024) { close(fd); q->error=-5; return -1; }
    int ok=snapshot(fd,&st,q->scratch,MAX_FILE,NULL) && located(fd);
    close(fd);
    uint8_t *text=q->scratch;
    if (!ok || !size || memchr(text,0,size)) return 0;
    if (q->literal==2) {
        if (!q->alternatives.by_line) return choices_match9(&q->alternatives,text,size);
    } else if (q->literal) return memmem(text,size,q->pattern,strlen(q->pattern))!=NULL;
    text[size]=0;
    for (size_t offset=0,lines=0;offset<size;lines++) {
        if (lines>=16384) { q->error=-7; return -1; }
        if (!(lines%128) && stopped8(q)) return -1;
        uint8_t *line=text+offset;
        uint8_t *end=memchr(line,'\n',size-offset);
        if (!end) end=text+size;
        offset=(size_t)(end-text)+1;
        if (end>line && end[-1]=='\r') end--;
        if (q->literal==2) {
            if (choices_match9(&q->alternatives,line,(size_t)(end-line))) return 1;
            continue;
        }
        // Skip a long non-match only when a mandatory anchored literal
        // proves it cannot match. Never run an unbounded regular expression.
        if (end-line>8192) {
            if (q->prefix && memcmp(line,q->pattern+1,q->prefix)) continue;
            q->error=-8;
            return -1;
        }
        *end=0;
        int code=regexec(&q->re,(char *)line,0,NULL,0);
        if (code==0) return 1;
        if (code!=REG_NOMATCH) return -1;
    }
    return 0;
}

#endif
