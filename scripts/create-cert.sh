#!/usr/bin/env bash
set -euo pipefail
umask 077
export LC_ALL=C

domain=${1:-}
label='[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?'
if [[ $# != 1 || ${#domain} -gt 251 || ! $domain =~ ^${label}(\.${label})+$ ]]; then
  echo 'Usage: bash scripts/create-cert.sh <domain> (example: home.lan)' >&2
  exit 2
fi

# Refuse to replace existing certificates or keys.
mkdir -- "$domain"
cd -- "$domain"
openssl req -x509 -newkey rsa:3072 -nodes -sha256 -days 3650 \
  -subj '/CN=Local LAN Root CA' -keyout ca.key -out ca.crt \
  -addext 'basicConstraints=critical,CA:TRUE,pathlen:0' \
  -addext 'keyUsage=critical,keyCertSign,cRLSign'

openssl req -new -newkey rsa:2048 -nodes -sha256 \
  -subj '/CN=LAN proxy' -keyout server.key -out server.csr
openssl x509 -req -in server.csr -CA ca.crt -CAkey ca.key -CAcreateserial \
  -sha256 -days 365 -out server.crt -extfile <(printf '%s\n' \
    'basicConstraints=critical,CA:FALSE' \
    'keyUsage=critical,digitalSignature,keyEncipherment' \
    'extendedKeyUsage=serverAuth' \
    "subjectAltName=DNS:$domain,DNS:*.$domain")

printf 'Created %s/server.crt and %s/server.key. Trust %s/ca.crt on clients.\n' "$domain" "$domain" "$domain"
