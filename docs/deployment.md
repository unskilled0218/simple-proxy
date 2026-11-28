# Deployment

- [Start the service](#start-the-service)

## Start the service

In `docker-compose.yml`, set `services.proxy.environment.ADMIN_PASSWORD` to a strong local password. Keep the password out of version control. Adjust `BASE_DOMAIN` (`home.lan`) and `ALLOWED_NETWORKS` (`192.168.0.0/24`) for your LAN, then start the service:

```bash
docker compose up -d --build
```

Allow TCP 443 from trusted clients. Open `https://admin.home.lan` and sign in as `admin`. For a service listening on `192.168.0.10:8080`, enter `photos`, `192.168.0.10`, and `8080`. Visit `https://photos.home.lan`.

Only configure trusted HTTP upstreams within the allowed CIDRs. The container must have network access to them. The dashboard password protects administration; each upstream handles its own user authentication. Use a dedicated domain for mutually trusted services. Back up the `routes` volume. Run one writer per volume.
