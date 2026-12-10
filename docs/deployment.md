# Deployment

- [Start the service](#start-the-service)
- [Custom locations](#custom-locations)
- [Embedding in iframes](#embedding-in-iframes)
- [WallPanel and Immich](#wallpanel-and-immich)
- [Trust the local CA](#trust-the-local-ca)

## Start the service

In `docker-compose.yml`, set `services.proxy.environment.ADMIN_PASSWORD` to a strong local password. Keep the password out of version control. Adjust `BASE_DOMAIN` (`home.lan`) and `ALLOWED_NETWORKS` (`192.168.0.0/24`) for your LAN.

On the Linux Docker host, set `PROXY_USER` in `.env` if you want a numeric `UID:GID` other than `568:568`. Compose uses that value for both the proxy process and directory ownership. Start the service:

```bash
docker compose up -d
```

The `prepare-mounts` service creates missing `./data` and `./tls` directories with mode `0700` and the configured ownership, then exits. Existing directories and files are left untouched by the initializer. The proxy starts only if preparation succeeds. Only the initializer mounts the deployment directory; the proxy gets `./data` and read-only `./tls`. Use the matching Compose file and proxy image (0.3.5 or newer).

If changing the user on an existing deployment, stop the proxy, back up `./data`, and update ownership of this dedicated directory to the new numeric `UID:GID`. Keep private file modes intact. Give the configured user traversal access to `./tls` and read access to any supplied certificate and key.

Allow TCP 443 from trusted clients. Open `https://admin.home.lan` and sign in as `admin`. For a service listening on `192.168.0.10:8080`, enter `photos`, `192.168.0.10`, and `8080`. Visit `https://photos.home.lan`.

Only configure trusted HTTP upstreams within the allowed CIDRs. The container must have network access to them. Log in with the dashboard password; the session cookie protects administration, and **Log out** ends it. A proxy restart also ends all sessions. Each upstream handles its own user authentication. Use a dedicated domain for mutually trusted services. Back up the `routes` volume. Run one writer per volume.

Choose **Edit** beside a route to change its name, IP or port, then **Save changes**. Choose **Remove** and confirm the hostname to stop forwarding new requests. Changes survive restart. Removing a route does not stop its upstream service.

The dashboard lists routes alphabetically. Type part of a route name, target IP or port into the search field; clear it to restore the full list. For a WebSocket upstream, connect to `wss://<route>.<domain>/<path>` using the service's WebSocket path. TLS terminates at the proxy, and the upstream must accept a plain WebSocket upgrade on the configured port.

Upstreams receive the route's public `Host` and `X-Forwarded-Proto: https`, including on WebSocket upgrades. For Gitea behind `git.l.an`, set its public `ROOT_URL` to `https://git.l.an/` and keep its upstream on HTTP. After upgrading the proxy, visit `https://git.l.an/`, check that the site URL warning is gone, and verify that a repository's HTTPS clone URL starts with `https://git.l.an/`. The TrueNAS app button may still open the direct HTTP address.

## Custom locations

When adding or editing a proxy, choose **Add location**, enter a path, target IP and port, then save the proxy. To stop forwarding a path separately, choose **Remove location** and save.

For example, `/api` matches `/api` and `/api/users`, but not `/apix`. The longest matching path wins; unmatched requests use the hostname's default target. Matching is case-sensitive and ignores the query string. The upstream receives the original path and query for HTTP and WebSocket requests.

Use literal slash-separated path segments containing letters, digits, `.`, `_`, `~` or `-`. A trailing slash on a configured location is optional. The `/` location matches all paths.

## Embedding in iframes

Edit the proxy host, select **Allow embedding in iframes**, and save. The proxy removes `X-Frame-Options` and the `frame-ancestors` directive from `Content-Security-Policy` on that service's responses. Other CSP directives remain.

The setting covers the host and its custom locations. It does not change the admin dashboard. Clear the checkbox to restore normal upstream header forwarding. Enable it only for services you trust to be framed by other pages.

## WallPanel and Immich

Edit the **Immich** proxy host. Set **Allowed CORS origin** to the Home Assistant dashboard origin, such as `https://ha.home.lan` or `https://ha.home.lan:8123`. Copy the dashboard browser's `location.origin`: include any non-default port, but no dashboard path or trailing slash. Save the host.

In WallPanel, use `image_url: immich+https://immich.home.lan/api` with your Immich hostname and existing `immich_api_keys` setting. No custom location is needed. The browser's network panel should show a successful `204` preflight and the dashboard origin on the subsequent API response.

The setting covers the host and its custom locations. It permits GET and POST with `X-Api-Key` and `Content-Type`. Immich still verifies its API key. Clear the field to restore normal upstream header forwarding.

## Trust the local CA

When running outside Compose, a relative `DATA_DIR` is resolved from the process working directory. Start from the same directory on restart to reuse the same store.

On first startup the proxy creates a private CA in `./data/tls/authority/`. Copy **only `ca.crt`** from that directory to your first client over a trusted channel. Install it as a trusted root before entering the dashboard password. The admin dashboard also offers **Download CA certificate** for distribution to other clients. **Download CA key** downloads `ca.key` for backup after a confirmation; anyone holding it can issue trusted certificates for the domain, so never share it.

On the trusted proxy host, obtain the fingerprint:

```bash
openssl x509 -in ./data/tls/authority/ca.crt -noout -fingerprint -sha256
```

On the client, run `openssl x509 -in ca.crt -noout -fingerprint -sha256` on the downloaded file. Install it only if the fingerprints match. Protect backups of `./data`; deleting it loses both routes and trust. Keep `ca.key` private and use its download only for your own backup.

The server certificate covers the base domain and its immediate subdomains. On startup and daily thereafter, the proxy checks for expiry and renews within 30 days. Changing `BASE_DOMAIN` and restarting issues a new server certificate under the same CA. Plan root replacement before its ten-year expiry. Installations supplying both `tls/fullchain.pem` and `tls/privkey.pem` continue to manage their own trust and renewal.
During the managed CA rotation window (30 or fewer whole days left), the proxy logs a warning and can restart with its existing valid, matching certificate. Rotate the CA before the CA or server certificate expires, or before changing domains: the proxy will not issue a replacement in that window.
