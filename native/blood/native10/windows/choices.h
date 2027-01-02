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
