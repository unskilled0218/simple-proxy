# Goal

## Command

- button to download key

## Goal

Add a dashboard button that downloads the local CA private key (`ca.key`), alongside the existing **Download CA certificate** button, so operators can back up or move the generated certificate authority. The download stays behind admin authentication and only appears when the proxy manages its own CA.

## Suggestions

- Assumed "key" means the local CA key matching the existing `ca.crt` download. If you mean the managed server TLS key from `server.json`, say so before implementation.
- The CA private key is sensitive: anyone with it can issue trusted certificates for the domain. Consider a warning and an explicit confirmation before download.
- Update `docs/deployment.md`, which currently says to keep `ca.key` private, and add a test for the new route.
