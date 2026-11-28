#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")/.."

owner=$(docker compose config --format json | python3 -c '
import json, re, sys
user = json.load(sys.stdin)["services"]["proxy"].get("user", "")
if not re.fullmatch(r"[0-9]{1,10}:[0-9]{1,10}", user) or any(int(n) >= 2**32-1 for n in user.split(":")):
    sys.exit("Set services.proxy.user to a numeric UID:GID")
print(":".join(str(int(n)) for n in user.split(":")))')

stage=''
trap 'if [[ -n $stage && -d $stage ]]; then rmdir -- "$stage"; fi' EXIT
for dir in data tls; do
  if [[ ! -e $dir && ! -L $dir ]]; then
    stage=$(mktemp -d -- ".proxy-mount.XXXXXXXX")
    chmod 00700 "$stage"
    if [[ $(stat -c '%u:%g' "$stage") != "$owner" ]]; then
      if ! chown -h -- "+${owner%:*}:+${owner#*:}" "$stage" 2>/dev/null; then
        sudo chown -h -- "+${owner%:*}:+${owner#*:}" "$stage"
      fi
    fi
    mv -nT -- "$stage" "$dir"
    if [[ -d $stage ]]; then rmdir -- "$stage"; fi
    stage=''
  fi
  if [[ -L $dir || ! -d $dir ]]; then
    printf 'Expected a directory at ./%s\n' "$dir" >&2
    exit 1
  fi
done
exec docker compose up -d --build
