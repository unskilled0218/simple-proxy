# Deployment

- [DNS and TLS](#dns-and-tls)
- [Start the service](#start-the-service)

## DNS and TLS

Point `*.<domain>` to the proxy's LAN address. For example, in Pi-hole v6, merge this entry into `[misc]` in `etc-pihole/pihole.toml` and restart Pi-hole:

```toml
[misc]
dnsmasq_lines = ["address=/home.lan/192.168.0.5"]
```

Use clients configured for that DNS server. Verify that `admin.home.lan` and `photos.home.lan` both resolve to the proxy. Supply a certificate for `*.home.lan` from a CA your clients trust. Store the full chain in `tls/fullchain.pem` and the key in `tls/privkey.pem`; make both readable by the container's node user (UID 1000). Keep the key private. Restart the service after certificate renewal.

## Start the service

Create `.env` alongside `compose.proxy.yml`, replacing the example password and network:

```dotenv
BASE_DOMAIN=home.lan
ADMIN_PASSWORD=replace-with-a-long-random-secret
ALLOWED_NETWORKS=192.168.0.0/24
```

Run `docker compose -f compose.proxy.yml up -d --build`. Allow TCP 443 from trusted clients. Open `https://admin.home.lan` and sign in as `admin`. For a service listening on `192.168.0.10:8080`, enter `photos`, `192.168.0.10`, and `8080`. Visit `https://photos.home.lan`.

Only configure trusted HTTP upstreams within the allowed CIDRs. The container must have network access to them. The dashboard password protects administration; each upstream handles its own user authentication. Use a dedicated domain for mutually trusted services. Back up the `routes` volume. Run one writer per volume.
