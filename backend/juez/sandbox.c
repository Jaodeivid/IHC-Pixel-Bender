#define _GNU_SOURCE
#include <errno.h>
#include <grp.h>
#include <seccomp.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/prctl.h>
#include <sys/resource.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/types.h>
#include <unistd.h>

static void limitar(int recurso, rlim_t valor) {
    struct rlimit limite = { valor, valor };
    if (setrlimit(recurso, &limite) != 0) {
        fprintf(stderr, "sandbox: setrlimit(%d): %s\n", recurso, strerror(errno));
        exit(126);
    }
}

static void bloquear(scmp_filter_ctx ctx, int llamada) {
    if (seccomp_rule_add(ctx, SCMP_ACT_ERRNO(EPERM), llamada, 0) != 0) {
        fprintf(stderr, "sandbox: no se pudo bloquear la llamada %d\n", llamada);
        exit(126);
    }
}

int main(int argc, char **argv) {
    long uid = 65534;
    long cpu = 0;
    long as_mb = 0;
    long fsize = 8;
    long nproc = 128;
    int i = 1;

    while (i < argc && strcmp(argv[i], "--") != 0) {
        if (i + 1 >= argc) {
            fprintf(stderr, "sandbox: falta el valor de %s\n", argv[i]);
            return 126;
        }
        if (strcmp(argv[i], "--uid") == 0) {
            uid = strtol(argv[i + 1], NULL, 10);
        } else if (strcmp(argv[i], "--cpu") == 0) {
            cpu = strtol(argv[i + 1], NULL, 10);
        } else if (strcmp(argv[i], "--as") == 0) {
            as_mb = strtol(argv[i + 1], NULL, 10);
        } else if (strcmp(argv[i], "--fsize") == 0) {
            fsize = strtol(argv[i + 1], NULL, 10);
        } else if (strcmp(argv[i], "--nproc") == 0) {
            nproc = strtol(argv[i + 1], NULL, 10);
        } else {
            fprintf(stderr, "sandbox: opción desconocida %s\n", argv[i]);
            return 126;
        }
        i += 2;
    }

    if (i >= argc || strcmp(argv[i], "--") != 0 || i + 1 >= argc) {
        fprintf(stderr, "sandbox: uso: sandbox [opciones] -- comando [argumentos]\n");
        return 126;
    }
    char **comando = &argv[i + 1];

    umask(077);
    limitar(RLIMIT_CORE, 0);
    limitar(RLIMIT_FSIZE, (rlim_t) fsize * 1024 * 1024);
    limitar(RLIMIT_NOFILE, 256);
    limitar(RLIMIT_NPROC, (rlim_t) nproc);
    if (cpu > 0) {
        limitar(RLIMIT_CPU, (rlim_t) cpu);
    }
    if (as_mb > 0) {
        limitar(RLIMIT_AS, (rlim_t) as_mb * 1024 * 1024);
    }

    if (getuid() == 0) {
        if (setgroups(0, NULL) != 0) {
            perror("sandbox: setgroups");
            return 126;
        }
        if (setgid((gid_t) uid) != 0) {
            perror("sandbox: setgid");
            return 126;
        }
        if (setuid((uid_t) uid) != 0) {
            perror("sandbox: setuid");
            return 126;
        }
    } else if ((long) getuid() != uid) {
        fprintf(stderr, "sandbox: se requiere root para cambiar a uid %ld\n", uid);
        return 126;
    }

    if (prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0) != 0) {
        perror("sandbox: no_new_privs");
        return 126;
    }

    scmp_filter_ctx ctx = seccomp_init(SCMP_ACT_ALLOW);
    if (ctx == NULL) {
        fprintf(stderr, "sandbox: no se pudo iniciar seccomp\n");
        return 126;
    }
    if (seccomp_rule_add(ctx, SCMP_ACT_ERRNO(EPERM), SCMP_SYS(socket), 1, SCMP_A0(SCMP_CMP_EQ, AF_INET)) != 0 ||
        seccomp_rule_add(ctx, SCMP_ACT_ERRNO(EPERM), SCMP_SYS(socket), 1, SCMP_A0(SCMP_CMP_EQ, AF_INET6)) != 0) {
        fprintf(stderr, "sandbox: no se pudo bloquear la red\n");
        return 126;
    }

    int bloqueadas[] = {
        SCMP_SYS(ptrace),
        SCMP_SYS(unshare),
        SCMP_SYS(setns),
        SCMP_SYS(mount),
        SCMP_SYS(umount2),
        SCMP_SYS(pivot_root),
        SCMP_SYS(chroot),
        SCMP_SYS(bpf),
        SCMP_SYS(perf_event_open),
        SCMP_SYS(keyctl),
        SCMP_SYS(add_key),
        SCMP_SYS(request_key),
        SCMP_SYS(process_vm_readv),
        SCMP_SYS(process_vm_writev)
    };
    for (size_t j = 0; j < sizeof(bloqueadas) / sizeof(bloqueadas[0]); j++) {
        bloquear(ctx, bloqueadas[j]);
    }

    if (seccomp_load(ctx) != 0) {
        fprintf(stderr, "sandbox: no se pudo aplicar seccomp\n");
        return 126;
    }
    seccomp_release(ctx);

    execvp(comando[0], comando);
    perror("sandbox: execvp");
    return 127;
}
