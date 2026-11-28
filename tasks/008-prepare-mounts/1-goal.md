# Goal

- [Command](#command)
- [Goal](#goal-1)

## Command

Before starting the proxy, create any missing `./data` and `./tls` host directories with mode `0700`, owned by the numeric UID and GID from the resolved `services.proxy.user` in Docker Compose. Preserve existing directories and their contents.

## Goal

Prepare both host mounts on first startup and leave existing mounts untouched on subsequent starts.
