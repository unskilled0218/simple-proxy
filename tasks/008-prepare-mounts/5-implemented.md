# Implementation

`scripts/start.sh` resolves the Compose identity, prepares missing host mounts and starts the proxy. Compose refuses to create missing bind sources. The README, deployment guide and version 0.3.4 notes document the new command.

Verification used a temporary checkout layout, real `docker compose config` and a stand-in for `compose up`. Both directories were created with mode `0700` and the configured local UID:GID. A second start preserved a custom directory mode and an existing TLS file. A symlink or nonnumeric identity prevented startup. Shell syntax, release validation and six Python project/release checks passed. Privileged ownership changes and live deployment were not exercised.
