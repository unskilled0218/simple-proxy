# Certificate lifecycle plan

- [Implementation](#implementation)
- [Verification](#verification)

## Implementation

Use OpenSSL to initialize a private CA under the existing data mount. Sign an apex and wildcard server certificate and load it before listening. Renew within 30 days of expiry, or when the configured domain changes. Keep existing supplied TLS pairs supported. Add an authenticated certificate download and document host-side trust verification.

## Verification

Test trust, names, reuse, renewal, partial state, and authenticated downloads. Check the existing dashboard and release metadata.
