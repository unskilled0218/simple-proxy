# Goal

- [Command](#command)
- [Goal](#goal-1)

## Command

Running `docker compose up` must automatically create any missing `./data` and `./tls` host directories before the proxy starts, without a wrapper script or manual setup. Create each missing directory with mode `0700` and the numeric UID:GID from the resolved `services.proxy.user`. Leave existing directories, their permissions, ownership, and contents unchanged.

## Goal

Make ordinary Compose startup prepare both host directories and gate proxy startup on successful preparation.
