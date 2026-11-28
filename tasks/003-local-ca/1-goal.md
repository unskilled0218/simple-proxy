# Goal

- [Command](#command)
- [Goal](#goal-1)

## Command

- On first startup, create a local CA and use it to sign a server certificate covering `BASE_DOMAIN` and `*.BASE_DOMAIN`.
- Persist the CA across restarts. Reuse the server certificate until it nears expiry or `BASE_DOMAIN` changes, then issue a replacement using the same CA.
- Add a **Download CA certificate** button to the admin dashboard that serves only `ca.crt`. Never expose private keys through the web UI.
- Document how to obtain `ca.crt` and its SHA-256 fingerprint from the proxy host so users can verify a downloaded certificate before trusting it.

## Goal

Start HTTPS without manual certificate setup and let administrators securely distribute the persistent local CA certificate.
