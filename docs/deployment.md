# Deployment

- [Start the service](#start-the-service)
- [Trust the local CA](#trust-the-local-ca)

## Start the service

In `docker-compose.yml`, set `services.proxy.environment.ADMIN_PASSWORD` to a strong local password. Keep the password out of version control. Adjust `BASE_DOMAIN` (`home.lan`) and `ALLOWED_NETWORKS` (`192.168.0.0/24`) for your LAN.

Set `services.proxy.user` in `docker-compose.yml` to the numeric `UID:GID` that should own the proxy data. For a fresh deployment, create the bind mount using those IDs:

```bash
proxy_user=$(docker compose config --format json | python3 -c 'import json,sys; print(json.load(sys.stdin)["services"]["proxy"]["user"])')
sudo install -d -m 0700 -o "${proxy_user%:*}" -g "${proxy_user#*:}" ./data
```

If changing the user on an existing deployment, stop the proxy and back up `./data`. Set `proxy_user` from the updated configuration as above, then run `sudo chown -R "$proxy_user" ./data` on this dedicated directory. Keep private file modes intact. If supplying TLS files, give the configured user read access to both files and traversal access to their directory.

Start the service:

```bash
docker compose up -d --build
```

Allow TCP 443 from trusted clients. Open `https://admin.home.lan` and sign in as `admin`. For a service listening on `192.168.0.10:8080`, enter `photos`, `192.168.0.10`, and `8080`. Visit `https://photos.home.lan`.

Only configure trusted HTTP upstreams within the allowed CIDRs. The container must have network access to them. The dashboard password protects administration; each upstream handles its own user authentication. Use a dedicated domain for mutually trusted services. Back up the `routes` volume. Run one writer per volume.

## Trust the local CA

When running outside Compose, a relative `DATA_DIR` is resolved from the process working directory. Start from the same directory on restart to reuse the same store.

On first startup the proxy creates a private CA in `./data/tls/authority/`. Copy **only `ca.crt`** from that directory to your first client over a trusted channel. Install it as a trusted root before entering the dashboard password. The admin dashboard also offers **Download CA certificate** for distribution to other clients.

On the trusted proxy host, obtain the fingerprint:

```bash
openssl x509 -in ./data/tls/authority/ca.crt -noout -fingerprint -sha256
```

On the client, run `openssl x509 -in ca.crt -noout -fingerprint -sha256` on the downloaded file. Install it only if the fingerprints match. Protect backups of `./data`; deleting it loses both routes and trust. Keep `ca.key` private.

The server certificate covers the base domain and its immediate subdomains. On startup and daily thereafter, the proxy checks for expiry and renews within 30 days. Changing `BASE_DOMAIN` and restarting issues a new server certificate under the same CA. Plan root replacement before its ten-year expiry. Installations supplying both `tls/fullchain.pem` and `tls/privkey.pem` continue to manage their own trust and renewal.
During the managed CA rotation window (30 or fewer whole days left), the proxy logs a warning and can restart with its existing valid, matching certificate. Rotate the CA before the CA or server certificate expires, or before changing domains: the proxy will not issue a replacement in that window.
