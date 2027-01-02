/* The single-threaded CLI drives one easy handle at a time. The multi owns
 * the connection cache across turns. No callbacks access Blood-owned buffers. */
#include <curl/curl.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <time.h>

extern int xk_interrupted(void);

enum { HEAD_LIMIT = 65536, READ_LIMIT = 65536, BODY_LIMIT = 128 * 1024 * 1024 };
enum { FAILED = -1, CANCELLED = -2, TIMED_OUT = -3, STILL_OPEN = -4 };
static CURLM *pool;
static struct {
    CURL *easy;
    struct curl_slist *headers;
    int attached, started, paused, finished, result, framed;
    size_t header_bytes, fields, received, len;
    uint8_t bytes[READ_LIMIT];
} req;

static uint64_t now_ms(void) {
#ifdef _WIN32
    extern uint64_t xk_monotonic8(void);
    return xk_monotonic8();
#else
    struct timespec ts;
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return (uint64_t)ts.tv_sec * 1000 + (uint64_t)ts.tv_nsec / 1000000;
#endif
}

/* Even a stale reused connection must not cause a second POST. */
static int before_connect(void *arg, curl_socket_t fd, curlsocktype purpose) {
    (void)arg; (void)fd; (void)purpose;
    return req.started || xk_interrupted() ? CURL_SOCKOPT_ERROR : CURL_SOCKOPT_OK;
}

static int before_send(void *arg, char *remote, char *local, int rport, int lport) {
    (void)arg; (void)remote; (void)local; (void)rport; (void)lport;
    if (req.started || xk_interrupted()) return CURL_PREREQFUNC_ABORT;
    req.started = 1;
    return CURL_PREREQFUNC_OK;
}

static size_t header(char *p, size_t size, size_t n, void *arg) {
    (void)arg;
    if (size != 1 || n > HEAD_LIMIT - req.header_bytes || xk_interrupted()) return 0;
    req.header_bytes += n;
    if (n == 2 && !memcmp(p, "\r\n", 2)) return n;
    if (n >= 12 && !memcmp(p, "HTTP/1.", 7)) {
        if (p[8] != ' ' || p[9] < '1' || p[9] > '5' || !memcmp(p+9, "101", 3)) return 0;
        req.framed = 0;
        return n;
    }
    const char *colon = memchr(p, ':', n);
    if (!colon || colon == p || ++req.fields > 128) return 0;
    for (const char *s = p; s < colon; s++) {
        if ((*s >= 'a' && *s <= 'z') || (*s >= 'A' && *s <= 'Z') ||
            (*s >= '0' && *s <= '9') || (*s && strchr("!#$%&'*+-.^_`|~", *s))) continue;
        return 0;
    }
    const char *value = colon + 1, *end = p + n;
    while (value < end && (*value == ' ' || *value == '\t')) value++;
    while (end > value && strchr(" \t\r\n", end[-1])) end--;
    if (colon - p == 16 && !strncasecmp(p, "Content-Encoding", 16) &&
        (end - value != 8 || strncasecmp(value, "identity", 8))) return 0;
    int transfer = colon - p == 17 && !strncasecmp(p, "Transfer-Encoding", 17);
    if (transfer && (end - value != 7 || strncasecmp(value, "chunked", 7))) return 0;
    if (transfer || (colon - p == 14 && !strncasecmp(p, "Content-Length", 14))) {
        if (req.framed) return 0;
        req.framed = 1;
    }
    return n;
}

static size_t receive(char *p, size_t size, size_t n, void *arg) {
    (void)arg;
    if (size != 1 || n > READ_LIMIT || n > BODY_LIMIT - req.received || xk_interrupted()) return 0;
    if (n > READ_LIMIT - req.len) {
        /* libcurl redelivers this entire, unconsumed segment on resume. */
        req.paused = 1;
        return CURL_WRITEFUNC_PAUSE;
    }
    memcpy(req.bytes + req.len, p, n);
    req.received += n;
    req.len += n;
    return n;
}

static void wipe(char *p, size_t n) {
    volatile char *dest = p;
    while (n--) *dest++ = 0;
}

void xk_net_end(void) {
    if (req.attached) curl_multi_remove_handle(pool, req.easy);
    if (req.easy) curl_easy_cleanup(req.easy);
    for (struct curl_slist *h = req.headers; h; h = h->next) {
        if (h->data) wipe(h->data, strlen(h->data));
    }
    curl_slist_free_all(req.headers);
    memset(&req, 0, sizeof req);
}

void xk_net_close(void) {
    xk_net_end();
    if (pool) {
        curl_multi_cleanup(pool);
        pool = NULL;
        curl_global_cleanup();
    }
}

static int add(const char *value) {
    struct curl_slist *list = curl_slist_append(req.headers, value);
    if (!list) return 0;
    req.headers = list;
    return 1;
}

int32_t xk_net_start(const uint8_t *url, size_t url_size, const uint8_t *token,
                     size_t token_size, const uint8_t *body, size_t n, uint64_t timeout_ms,int32_t messages) {
    const char *logfile = getenv("SSLKEYLOGFILE");
    if (req.easy || !url_size || url[url_size-1] || (logfile && *logfile)) return 0;
    if (!pool) {
        if (curl_global_init(CURL_GLOBAL_DEFAULT) != CURLE_OK) return 0;
        pool = curl_multi_init();
        if (!pool) { curl_global_cleanup(); return 0; }
    }
    req.easy = curl_easy_init();
    if (!req.easy || !add("Content-Type: application/json") || !add("Accept: text/event-stream") ||
        !add("Expect:") || !add("Accept-Encoding: identity")) goto fail;
    if (messages && !add("anthropic-version: 2023-06-01")) goto fail;
    if (token_size) {
        const char *prefix=messages?"x-api-key: ":"Authorization: Bearer ";
        size_t length=strlen(prefix);
        if (token_size > HEAD_LIMIT) goto fail;
        char *line = malloc(length + token_size + 1);
        if (!line) goto fail;
        memcpy(line, prefix, length);
        memcpy(line + length, token, token_size);
        line[length + token_size] = 0;
        int ok = add(line);
        wipe(line, length + token_size + 1);
        free(line);
        if (!ok) goto fail;
    }

#define SET(key, val) do { if (curl_easy_setopt(req.easy, CURLOPT_##key, (val)) != CURLE_OK) goto fail; } while (0)
    SET(URL, (const char *)url);
    SET(PROTOCOLS_STR, "http,https");
    SET(PATH_AS_IS, 1L);
    SET(PROXY, "");
    SET(NETRC, (long)CURL_NETRC_IGNORED);
    SET(DISALLOW_USERNAME_IN_URL, 1L);
    SET(FOLLOWLOCATION, 0L);
    SET(SSL_VERIFYPEER, 1L);
    SET(SSL_VERIFYHOST, 2L);
    SET(HTTP_VERSION, (long)CURL_HTTP_VERSION_1_1);
    SET(HTTP_CONTENT_DECODING, 0L);
    SET(NOSIGNAL, 1L);
    SET(CONNECTTIMEOUT_MS, 15000L);
    SET(TIMEOUT_MS, (long)timeout_ms);
    SET(MAXFILESIZE_LARGE, (curl_off_t)BODY_LIMIT);
    SET(SOCKOPTFUNCTION, before_connect);
    SET(PREREQFUNCTION, before_send);
    SET(HTTPHEADER, req.headers);
    SET(POST, 1L);
    SET(POSTFIELDSIZE_LARGE, (curl_off_t)n);
    SET(COPYPOSTFIELDS, n ? (const char *)body : "");
    SET(HEADERFUNCTION, header);
    SET(WRITEFUNCTION, receive);
#undef SET
    if (curl_multi_add_handle(pool, req.easy) != CURLM_OK) goto fail;
    req.attached = 1;
    return 1;
fail:
    xk_net_end();
    return 0;
}

int32_t xk_net_status(void) {
    long code = 0;
    if (req.easy) curl_easy_getinfo(req.easy, CURLINFO_RESPONSE_CODE, &code);
    return (int32_t)code;
}

int32_t xk_net_sse(void) {
    char *type = NULL;
    if (req.easy) curl_easy_getinfo(req.easy, CURLINFO_CONTENT_TYPE, &type);
    return type && !strncasecmp(type, "text/event-stream", 17) &&
           (!type[17] || strchr("; \t", type[17]));
}

static int next_chunk(uint64_t deadline) {
    req.len = 0;
    if (!req.easy) return FAILED;
    for (;;) {
        if (xk_interrupted()) return CANCELLED;
        if (req.finished) return req.result;
        if (deadline && now_ms() >= deadline) return STILL_OPEN;
        if (req.paused) {
            req.paused = 0;
            if (curl_easy_pause(req.easy, CURLPAUSE_CONT) != CURLE_OK) return FAILED;
            if (req.len) return (int)req.len;
        }
        int running = 0;
        if (curl_multi_perform(pool, &running) != CURLM_OK) return FAILED;
        int left;
        CURLMsg *msg;
        while ((msg = curl_multi_info_read(pool, &left))) {
            if (msg->msg != CURLMSG_DONE || msg->easy_handle != req.easy) continue;
            req.finished = 1;
            CURLcode code = msg->data.result;
            if (code == CURLE_OPERATION_TIMEDOUT) req.result = TIMED_OUT;
            else if (code != CURLE_OK || xk_net_status() < 200) req.result = FAILED;
        }
        if (xk_interrupted()) return CANCELLED;
        /* Return any bytes preceding a truncation before reporting the failure. */
        if (req.len) return (int)req.len;
        if (req.finished) return req.result;
        if (!running) return FAILED;
        int wait_ms = 25;
        if (deadline) {
            uint64_t now = now_ms();
            if (now >= deadline) return STILL_OPEN;
            if (deadline - now < (uint64_t)wait_ms) wait_ms = (int)(deadline - now);
        }
        if (curl_multi_poll(pool, NULL, 0, wait_ms, NULL) != CURLM_OK) return FAILED;
    }
}

int32_t xk_net_read(int32_t tty) { return next_chunk(tty ? now_ms() + 25 : 0); }

uint64_t xk_net_chunk(uint8_t *out, size_t capacity) {
    if (req.len && capacity >= req.len) memcpy(out, req.bytes, req.len);
    return req.len;
}

int32_t xk_net_framed9(void) { return req.framed; }
