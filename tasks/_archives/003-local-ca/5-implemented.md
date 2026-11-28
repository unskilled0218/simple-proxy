# Implementation

- [Changes](#changes)
- [Verification](#verification)

## Changes

Version 0.3.0 generates and persists a local CA, checks server certificate renewal at startup and daily, and offers the public CA certificate through the authenticated dashboard. The Docker image includes OpenSSL. See [client trust setup](../../docs/deployment.md#trust-the-local-ca).

## Verification

All three integration tests passed, including renewal, reuse, domain changes, HTTPS trust, and download authorization. The dashboard fixture passed at 360 and 760 px. Local release configuration validation passed. No production image was built or published.
