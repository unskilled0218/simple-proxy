# Simple Proxy

- [Usage](#usage)
- [Pi-hole DNS](#pi-hole-dns)
- [Release](#release)

## Usage

Configure the domain and password, run `docker compose up -d` on the Docker host, and [trust the generated CA](docs/deployment.md#trust-the-local-ca). Open `https://admin.<domain>`, choose **Add proxy**, and enter a short name, target IP, and port. Open the service directly from the list. Routes survive restarts.

Choose **Add location** to send a path such as `/api` on that hostname to a different IP and port. See [custom locations](docs/deployment.md#custom-locations).

Select **Allow embedding in iframes** when a service must load inside another page. See [embedding in iframes](docs/deployment.md#embedding-in-iframes).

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

Version 0.8.0 adds [per-host iframe embedding](docs/deployment.md#embedding-in-iframes). See the [release notes](docs/releases/0.8.0.md) and [release workflow](docs/release.md).
