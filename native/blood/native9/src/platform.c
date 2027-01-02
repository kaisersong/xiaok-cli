/* POSIX-only boundary for the experimental macOS CLI. No subprocesses. */
#include <errno.h>
#include <sys/ioctl.h>
#include <fcntl.h>
#include <poll.h>
#include <signal.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <sys/resource.h>
#include <sys/stat.h>
#include <termios.h>
#include <time.h>
#include <unistd.h>

static struct termios saved;
static volatile sig_atomic_t caught;
static int raw, phase, direct8;
uint64_t xk_monotonic8(void) {
    struct timespec t;
    if (clock_gettime(CLOCK_MONOTONIC,&t)) return 0;
    return (uint64_t)t.tv_sec*1000+t.tv_nsec/1000000;
}

int32_t xk_direct_key8(void) { return direct8; }
/* Only the editor may consume saved draft bytes, never the approval prompt. */
static uint8_t pending[65536];
static size_t head, tail;
static void interrupt(int signo) {
    if (!caught || caught == SIGINT) caught = signo;
}

static int page8;
int32_t xk_screen8(int32_t op) {
    if (!raw) return 0;
    if (!op) {
        struct winsize ws;
        return !ioctl(1,TIOCGWINSZ,&ws)?ws.ws_row:0;
    }
    if (page8==(op>0)) return 1;
    const char *s=op>0?"\033[?1049h":"\033[?1049l";
    if (op>0) page8=1;
    size_t n=strlen(s);
    while (n) {
        ssize_t wrote=write(1,s,n);
        if (wrote<0 && errno==EINTR) continue;
        if (wrote<=0) return 0;
        n-=(size_t)wrote;
        s+=wrote;
    }
    if (op<0) page8=0;
    return 1;
}

void xk_restore(void) {
    if (raw) {
        (void)xk_screen8(-1);
        static const char off[] = "\033[?2004l";
        (void)write(STDOUT_FILENO, off, sizeof off - 1);
        while (tcsetattr(STDIN_FILENO, TCSANOW, &saved) && errno == EINTR) {}
        raw = 0;
    }
}

int32_t xk_setup(int32_t tty) {
    struct rlimit no_core = {0, 0};
    if (setrlimit(RLIMIT_CORE, &no_core) || atexit(xk_restore)) return 0;
    struct sigaction act = {0};
    act.sa_handler = interrupt;
    sigemptyset(&act.sa_mask);
    if (sigaction(SIGINT, &act, NULL) || sigaction(SIGTERM, &act, NULL) ||
        sigaction(SIGHUP, &act, NULL) || sigaction(SIGQUIT, &act, NULL) ||
        signal(SIGCHLD, SIG_DFL) == SIG_ERR || signal(SIGPIPE, SIG_IGN) == SIG_ERR) return 0;
    if (!tty) return 1;
    if (tcgetattr(STDIN_FILENO, &saved)) return 0;
    struct termios t = saved;
    t.c_lflag &= ~(ECHO | ICANON | IEXTEN | ISIG);
    t.c_iflag &= ~(IXON | ICRNL | INLCR | IGNCR);
    t.c_cc[VMIN] = 1;
    t.c_cc[VTIME] = 0;
    if (tcsetattr(STDIN_FILENO, TCSANOW, &t)) return 0;
    raw = 1;
    static const char on[] = "\033[?2004h";
    return write(STDOUT_FILENO, on, sizeof on - 1) == (ssize_t)sizeof on - 1;
}

int32_t xk_signal(void) { return caught; }
int xk_interrupted(void);
void xk_busy(int32_t active) {
    if (phase == 2 && active == 1) (void)xk_interrupted();
    phase = active;
    if (!active && caught == SIGINT) caught = 0;
}

static int getbyte(int ms) {
    struct pollfd fd = { .fd = STDIN_FILENO, .events = POLLIN };
    uint8_t byte;
    while (!caught) {
        int n = poll(&fd, 1, ms);
        if (!n) return -2;
        if (n > 0 && read(STDIN_FILENO, &byte, 1) == 1) return byte;
        if (errno != EINTR || n > 0) return -1;
    }
    return -1;
}

int32_t xk_key(int32_t ms) {
    direct8=0;
    if (head < tail && phase != 3 && !caught) {
        int byte = pending[head++];
        if (head == tail) head = tail = 0;
        return byte;
    }
    direct8 = raw && !phase;
    int k = getbyte(ms);
    if (caught == SIGINT) { caught = 0; return -3; }
    return k == 3 ? -3 : k;
}

extern int xk_stopped7(void);
int xk_interrupted(void) {
    if (xk_stopped7()) return 1;
    if (raw && phase == 2 && !caught) {
        for (int i = 0; i < 256 && tail < sizeof pending; i++) {
            int ch = getbyte(0);
            if (ch == -2) break;
            if (ch < 0) { interrupt(SIGHUP); break; }
            if (ch == 3) { interrupt(SIGINT); break; }
            pending[tail++] = (uint8_t)ch;
        }
    }
    return caught != 0;
}

/* Open exactly once, walk from / without following links, reject FIFOs before
 * reading. Recheck identity, mode and length on the descriptor itself. */
static int32_t checked_read(const uint8_t *p, size_t len, uint8_t *buf, size_t cap, int policy) {
    if (len < 2 || len > 4095 || p[0] != '/' || memchr(p, 0, len) || p[len-1] == '/') return -1;
    char path[4096];
    memcpy(path, p, len);
    path[len] = 0;
    int dir = open("/", O_RDONLY | O_DIRECTORY | O_CLOEXEC);
    if (dir < 0) return -1;
    char *name = path + 1;
    for (;;) {
        char *slash = strchr(name, '/');
        if (slash) *slash = 0;
        if (!*name || !strcmp(name, ".") || !strcmp(name, "..")) { close(dir); return -1; }
        // Validate the directory descriptor used by openat, before accessing
        // any credentials. Only the implicit ~/.xiaok may also be 0755.
        if (!policy) {
            struct stat meta;
            const char *explicit_root=getenv("XIAOK_CONFIG_DIR");
            const char *home=getenv("HOME");
            int profile=!slash && (!explicit_root || !*explicit_root) && home &&
                home[0]=='/' && (size_t)(name-path)==strlen(home)+sizeof("/.xiaok/")-1 &&
                !memcmp(p,home,strlen(home)) && !memcmp(p+strlen(home),"/.xiaok/",8);
            if (fstat(dir,&meta) || !S_ISDIR(meta.st_mode) ||
                (meta.st_uid!=0 && meta.st_uid!=geteuid()) ||
                ((meta.st_mode&0022) && !(meta.st_uid==0 && (meta.st_mode&S_ISVTX))) ||
                (!slash && (meta.st_uid!=geteuid() || ((meta.st_mode&07777)!=0700 &&
                            (!profile || (meta.st_mode&07777)!=0755))))) {
                close(dir);
                return -1;
            }
        }
        int fd = openat(dir, name, O_RDONLY | O_CLOEXEC | O_NOFOLLOW | O_NONBLOCK |
                        (slash ? O_DIRECTORY : 0));
        int err = errno;
        close(dir);
        if (fd < 0) return policy && err == ENOENT ? 0 : -1;
        dir = fd;
        if (!slash) break;
        name = slash + 1;
    }
    struct stat st;
    int32_t result = -1;
    if (!fstat(dir, &st) && S_ISREG(st.st_mode) && st.st_uid == geteuid() &&
        st.st_nlink == 1 && !(st.st_mode & (policy ? 0022 : 0077)) && st.st_size > 0 && st.st_size <= (off_t)cap) {
        size_t have = 0;
        while (have < (size_t)st.st_size) {
            ssize_t n = read(dir, buf + have, (size_t)st.st_size - have);
            if (n <= 0) break;
            have += (size_t)n;
        }
        char extra;
        struct stat after;
        if (have == (size_t)st.st_size && read(dir, &extra, 1) == 0 && !fstat(dir,&after) &&
            after.st_nlink==1 && after.st_size==st.st_size && after.st_mode==st.st_mode &&
            after.st_uid==st.st_uid && !memcmp(&st.st_ctimespec,&after.st_ctimespec,sizeof st.st_ctimespec)) {
            result = (int32_t)have;
        }
    }
    close(dir);
    return result;
}

int32_t xk_columns(void) {
    struct winsize ws;
    if (!ioctl(STDOUT_FILENO, TIOCGWINSZ, &ws) && ws.ws_col > 0) return ws.ws_col;
    return 80;
}

int32_t xk_private_read(const uint8_t *p, size_t len, uint8_t *buf, size_t cap) {
    return checked_read(p, len, buf, cap, 0);
}

int32_t xk_policy_read(const uint8_t *p, size_t len, uint8_t *buf, size_t cap) {
    return checked_read(p, len, buf, cap, 1);
}

/* Pending keystrokes and bracketed paste never count as a new decision. */
int32_t xk_prompt_ready(void) {
    if (!raw || caught || !isatty(0) || !isatty(1)) return 0;
    return tcflush(STDIN_FILENO, TCIFLUSH) == 0;
}
