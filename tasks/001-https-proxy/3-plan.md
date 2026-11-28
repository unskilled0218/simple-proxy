# HTTPS proxy implementation plan

- [Scope](#scope)
- [Implementation](#implementation)
- [Acceptance checks](#acceptance-checks)

## Scope

Build the multi-proxy dashboard in [approved design v3](2-design.md). A short name such as `photos` selects one saved IP and port. The browser opens `https://photos.<fixed-domain>` directly. The first version supports listing and adding routes to HTTP upstreams. HTTPS terminates at the proxy.

## Implementation

Use a separate production Compose file. Protect all dashboard resources with HTTP Basic authentication over TLS and check the exact Origin on every write. Document the wildcard `address` entry in Pi-hole's `misc.dnsmasq_lines`; merge it with existing entries. No live DNS change is required during development.

1. Add a Node service and static dashboard to the existing Compose project. Configure the fixed domain once. Reserve `admin.<fixed-domain>` for the dashboard and its API. Document the wildcard DNS record pointing to the proxy and the trusted wildcard certificate covering these hosts. Mount the certificate and key read-only, publish HTTPS on port 443, and persist route data in a named volume. The runtime needs no Docker socket.
2. Add a route store keyed by lowercase name. Validate a single DNS label (1–63 characters, no leading or trailing hyphen), a literal IPv4 or IPv6 address, and an integer port from 1 to 65535. Reject the reserved name and duplicates. Serialize writes and atomically replace the data file; load it before accepting traffic. Report success only after the mapping is durable and active.
3. On the management host, serve `GET /api/proxies` and `POST /api/proxies`. Return the fixed domain with the list so the form and server derive identical URLs. Return field-specific validation errors and a conflict for duplicate names. Restrict management to trusted operators and check the exact management origin on writes. Limit upstream destinations to operator-approved networks.
4. For service hosts, look up the full hostname before forwarding any path, including `/api`. Use a maintained reverse-proxy library to stream requests and responses to the stored IP and port, preserving path, query, and WebSocket upgrades. Return 404 for an unknown host and 502 or 504 for upstream failure or timeout. Never fall back to the dashboard.
5. Build the home list first, including loading, empty, and retry states. Each hostname links directly to its service. **Add proxy** opens the three-field form with a live HTTPS preview. Preserve values on validation or save failure and prevent duplicate submissions while saving. On success, show **Open service** and **Back to proxies**; refresh the list on return. Match the approved previews, keyboard order, focus changes, and status announcements.

## Acceptance checks

- Create two names pointing to distinct test services. Open each over trusted HTTPS and verify the correct upstream receives the path and query. Check a WebSocket upgrade, an unknown host, an unavailable upstream, and that service hosts cannot reach the management API.
- Restart the container and verify both entries still appear and route correctly. Submit the same name concurrently and confirm exactly one route is created. A failed write must never produce a ready screen.
- Use the configured Playwright endpoint at 360 px and 760 px. Exercise empty list, creation, duplicate name, invalid IP and port, retry, success, and return to list. Check keyboard focus, readable errors, and same-tab navigation without an iframe.
