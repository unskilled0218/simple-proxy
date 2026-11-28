# Simple Proxy

- [Usage](#usage)
- [Pi-hole DNS](#pi-hole-dns)
- [Release](#release)

## Usage

Configure the domain and password, start the service, and [trust the generated CA](docs/deployment.md#trust-the-local-ca). Open `https://admin.<domain>`, choose **Add proxy**, and enter a short name, target IP, and port. Open the service directly from the list. Routes survive restarts.

For development, use Node 24 or newer and OpenSSL. Run `npm ci` and `npm test`.

## Pi-hole DNS

In the Pi-hole web interface, open **Local DNS records**. Add `home.lan` as the domain and `192.168.0.5` as the IP address, then save the record.

In `etc-pihole/pihole.toml`, add an `address` rule to `dnsmasq_lines` under `[misc]`. Keep any existing entries.

```toml
dnsmasq_lines = [
  "address=/home.lan/192.168.0.5"
]
```

From a client that uses it for DNS, run `nslookup photos.home.lan`. With the example above, it should resolve to `192.168.0.5`.

## Release

Version 0.3.2 lets you set the proxy's UID and GID with `services.proxy.user` in `docker-compose.yml`. Before upgrading, [match data directory ownership to that user](docs/deployment.md#start-the-service). See the [release notes](docs/releases/0.3.2.md) and [release workflow](docs/release.md).
