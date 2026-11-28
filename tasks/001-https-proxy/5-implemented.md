# Implementation

- [Changes](#changes)
- [Verification](#verification)

## Changes

Initial release 0.1.0 adds HTTPS hostname routing, HTTP and WebSocket forwarding, and an authenticated dashboard. Routes persist in a single-writer volume. A separate Compose file runs the service. See [deployment](../../docs/deployment.md) for wildcard DNS, TLS, and credential setup.

## Verification

- `npm test`: passed both integration tests, covering trusted TLS, multiple upstreams, host isolation, auth, exact write origin, upgrade handshake, upstream failure, duplicate creation, persistence on store reopen, and failed writes.
- `node test/browser.mjs`: passed against the workspace Playwright endpoint at 360 and 760 px. Tested list retry, empty list, validation focus, save retry, success, duplicate focus, and same-tab navigation using a fixture API.
- `docker compose -f compose.proxy.yml config -q`: passed with fixture environment values. Production deployment, live Pi-hole configuration, container restart, and assistive technology were not exercised.
