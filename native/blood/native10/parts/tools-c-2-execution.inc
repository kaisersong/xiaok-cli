
static int authorized(int grant) {
    return grant == 1 && isatty(STDIN_FILENO) && isatty(STDOUT_FILENO) && !xk_interrupted();
}

static int still_at(int dir, const char *name, const struct stat *expected) {
    struct stat now;
    return !fstatat(dir, name, &now, AT_SYMLINK_NOFOLLOW) && regular(&now) && identical(&now, expected);
}

/* Create without overwrite or atomically exchange with the approved snapshot.
 * Never truncate a destination in place and never unlink a substituted entry. */
int32_t xk_tool_commit(const uint8_t *path, size_t len, const uint8_t *expected, size_t exp_len,
                       const uint8_t *old, size_t old_len, const uint8_t *replacement,
                       size_t new_len, int32_t grant) {
    if (!authorized(grant) || !exp_len || exp_len >= REV || old_len > MAX_FILE || new_len > MAX_FILE)
        return 0;
    char name[NAME_MAX+1], version[REV], tmp[64];
    int dir = directory(path, len, name);
    if (dir < 0) return 0;
    struct stat st, created, now;
    int fd = open_file(dir, name, &st), out = -1, ok = 0, cleanup = 0;
    if (fd == -1 || (fd == -2 && old_len) ||
        !revision(dir, fd >= 0 ? &st : NULL, version) ||
        strlen(version) != exp_len || memcmp(version, expected, exp_len)) goto done;
    if (fd >= 0 && (flock(fd, LOCK_EX | LOCK_NB) || (off_t)old_len != st.st_size ||
                    !snapshot(fd, &st, NULL, old_len, old) || !located(fd))) goto done;
    snprintf(tmp, sizeof tmp, ".xk-%08x%08x%08x%08x", arc4random(), arc4random(),
             arc4random(), arc4random());
    out = openat(dir, tmp, O_CREAT | O_EXCL | O_NOFOLLOW | O_WRONLY | O_CLOEXEC, 0600);
    if (out < 0 || fstat(out, &created)) goto done;
    cleanup = 1;
    if (!regular(&created)) goto done;
    for (size_t wrote = 0; wrote < new_len;) {
        ssize_t n = write(out, replacement + wrote, new_len - wrote);
        if (n <= 0) goto done;
        wrote += (size_t)n;
    }
    /* Keep a preexisting file's mode. Never inherit executable bits on creation. */
    if ((fd >= 0 && fchmod(out, st.st_mode & 0777)) || fsync(out) ||
        !still_at(dir, tmp, &created) || !located(dir) || !authorized(grant)) goto done;
    if (fd < 0) {
        if (renameatx_np(dir, tmp, dir, name, RENAME_EXCL | RENAME_NOFOLLOW_ANY)) goto done;
        cleanup = 0;
        ok = 1;
    } else {
        if (fstatat(dir, name, &now, AT_SYMLINK_NOFOLLOW) || !regular(&now) ||
            !same_version(&st, &now) ||
            renameatx_np(dir, tmp, dir, name, RENAME_SWAP | RENAME_NOFOLLOW_ANY)) goto done;
        cleanup = 0;
        /* Until validated or rolled back, the new bytes might be live. */
        ok = -1;
        /* RENAME_SWAP changes ctime. Re-read the exchanged descriptor and
         * compare the original content before removing our private name. */
        if (fstat(fd, &now) || now.st_size != st.st_size || !regular(&now) ||
            now.st_mtimespec.tv_sec != st.st_mtimespec.tv_sec ||
            now.st_mtimespec.tv_nsec != st.st_mtimespec.tv_nsec ||
            !snapshot(fd, &now, NULL, old_len, old) || !still_at(dir, tmp, &st)) {
            if (still_at(dir, name, &created) &&
                !renameatx_np(dir, name, dir, tmp, RENAME_SWAP | RENAME_NOFOLLOW_ANY)) {
                cleanup = 1;
                ok = 0;
            }
            goto done;
        }
        if (!unlinkat(dir, tmp, 0)) ok = 1;
    }
done:
    if (cleanup && still_at(dir, tmp, &created)) (void)unlinkat(dir, tmp, 0);
    if (out >= 0) close(out);
    if (fd >= 0) close(fd);
    close(dir);
    return ok;
}

static int64_t now_ms(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (int64_t)t.tv_sec*1000 + t.tv_nsec/1000000;
}

/* A child is either a builtin or exec of one fixed binary. No descendants,
 * input from the terminal, shell startup files or inherited environment. */
static int run_command(int dir, int input, const char *code, char *arg, uint64_t ms,
                       uint8_t *data, size_t cap, uint8_t *child, size_t childcap) {
    int pipefd[2];
    if (pipe(pipefd)) return -1;
    int result = -1;
    posix_spawn_file_actions_t actions;
    posix_spawnattr_t attr;
    if (posix_spawn_file_actions_init(&actions)) goto out;
    if (posix_spawnattr_init(&attr)) goto free_actions;
    if (posix_spawnattr_setflags(&attr, POSIX_SPAWN_SETPGROUP | POSIX_SPAWN_CLOEXEC_DEFAULT) ||
        posix_spawnattr_setpgroup(&attr, 0) ||
        posix_spawn_file_actions_adddup2(&actions, input, STDIN_FILENO) ||
        posix_spawn_file_actions_adddup2(&actions, pipefd[1], STDOUT_FILENO) ||
        posix_spawn_file_actions_adddup2(&actions, pipefd[1], STDERR_FILENO)) goto free_attr;
#if __MAC_OS_X_VERSION_MIN_REQUIRED >= 260000
    if (posix_spawn_file_actions_addfchdir(&actions, dir)) goto free_attr;
#else
    if (posix_spawn_file_actions_addfchdir_np(&actions, dir)) goto free_attr;
#endif

    char *argv[] = {"/bin/bash", "--noprofile", "--norc", "-c", (char *)code, "_", arg, NULL};
    char *env[] = {"PATH=/usr/bin:/bin", "LC_ALL=C", NULL};
    pid_t pid;
    if (!located(dir) || xk_interrupted() ||
        posix_spawn(&pid, "/bin/bash", &actions, &attr, argv, env)) goto free_attr;
    snprintf((char *)child, childcap, "%d", pid);
    close(pipefd[1]);
    pipefd[1] = -1;
    int status, eof = 0;
    size_t total = 0;
    int64_t expires = now_ms() + (int64_t)ms;
    while (!xk_interrupted()) {
        int64_t left = expires - now_ms();
        if (left <= 0) { result = -2; break; }
        if (eof) {
            pid_t waited = waitpid(pid, &status, WNOHANG);
            if (waited == pid) {
                if (WIFEXITED(status) && WEXITSTATUS(status) == 0) result = (int)total;
                goto free_attr;
            }
            if (waited < 0 && errno != EINTR) goto free_attr;
        }
        struct pollfd fd = {.fd = eof ? -1 : pipefd[0], .events = POLLIN};
        int delay = eof ? 1 : 20;
        int rc = poll(&fd, 1, left < delay ? (int)left : delay);
        if (rc < 0) { if (errno == EINTR) continue; break; }
        if (!rc) continue;
        uint8_t block[4096];
        ssize_t n = read(pipefd[0], block, sizeof block);
        if (n < 0 || (size_t)n > cap - total) break;
        if (!n) { eof = 1; continue; }
        memcpy(data + total, block, (size_t)n);
        total += (size_t)n;
    }
    if (pid > 1) (void)kill(-pid, SIGKILL);
    while (waitpid(pid, &status, 0) < 0 && errno == EINTR) {}
free_attr:
    posix_spawnattr_destroy(&attr);
free_actions:
    posix_spawn_file_actions_destroy(&actions);
out:
    close(pipefd[0]);
    if (pipefd[1] >= 0) close(pipefd[1]);
    return result;
}

/* Select a literal script. The only possible parameter is data for printf or
 * a single digit in sleep; file names are never sent to bash. */
int32_t xk_tool_bash(const uint8_t *path, size_t len, const uint8_t *cmd, size_t n,
                     const uint8_t *value, size_t value_len, const uint8_t *expected, size_t exp_len,
                     uint64_t ms, int32_t grant, uint8_t *buf, size_t cap, uint8_t *child, size_t childcap) {
    char verb[16], raw[1025], *arg = raw;
    if (!authorized(grant) || ms < 10 || ms > 10000 || childcap < 16 ||
        !copystr(verb, sizeof verb, cmd, n) ||
        (value_len && !copystr(raw, sizeof raw, value, value_len))) return -1;
    if (!value_len) *raw = 0;
    const char *script = NULL;
    int use_file = 0;
    if (!strcmp(verb, "pwd") && !*arg) {
        script = "builtin pwd -P";
    } else if (!strcmp(verb, "sleep") && strlen(arg) == 1 && *arg >= '0' && *arg <= '5') {
        script = "exec /bin/sleep \"$1\"";
    } else if (!strcmp(verb, "printf") || !strcmp(verb, "echo")) {
        script = !strcmp(verb, "echo") ? "builtin printf '%s\\n' \"$1\"" : "builtin printf '%s' \"$1\"";
    } else if (exp_len && exp_len < REV) {
        use_file = 1;
        if (!strcmp(verb, "cat")) script = "exec /bin/cat";
        if (!strcmp(verb, "head")) script = "exec /usr/bin/head";
        if (!strcmp(verb, "tail")) script = "exec /usr/bin/tail";
        if (!strcmp(verb, "wc")) script = "exec /usr/bin/wc";
        if (!strcmp(verb, "wc -l")) script = "exec /usr/bin/wc -l";
        if (!strcmp(verb, "wc -c")) script = "exec /usr/bin/wc -c";
    }
    if (!script) return -1;
    int dir = directory(path, len, NULL);
    if (dir < 0) return -1;
    int input = -1, result = -1;
    if (use_file) {
        if (!arg || !*arg || *arg == '-' || *arg == '/' || *arg == ' ') goto done;
        char *name = arg, *part;
        int parent = dup(dir);
        if (parent < 0) goto done;
        for (int i = 0; i <= MAX_DEPTH && (part = strsep(&name, "/")); ++i) {
            if (!component(part)) break;
            if (!name) {
                struct stat st;
                char version[REV];
                input = open_file(parent, part, &st);
                if (input >= 0 && (!revision(parent, &st, version) ||
                    strlen(version) != exp_len || memcmp(version, expected, exp_len))) {
                    close(input);
                    input = -1;
                }
                break;
            }
            int next = childdir(parent, part);
            if (next < 0) break;
            close(parent);
            parent = next;
        }
        close(parent);
        arg = NULL;
    } else {
        input = open("/dev/null", O_RDONLY | O_CLOEXEC);
    }
    if (input >= 0) result = run_command(dir, input, script, arg, ms, buf, cap, child, childcap);
done:
    if (input >= 0) close(input);
    close(dir);
    return result;
}
