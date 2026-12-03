# Implementation

Version 0.8.0 adds the **Allow embedding in iframes** option. Each proxy stores `embed` only when enabled, preserves it when an edit omits the field, and rejects invalid values. Enabled hosts remove `X-Frame-Options` and the `frame-ancestors` directive from `Content-Security-Policy` while keeping other directives. Disabled hosts, the admin dashboard, and WebSocket upgrades keep their current behavior.

`npm test` passed 8 Node tests, including persistence, custom locations, invalid values, array headers, and admin isolation. The dashboard flow passed at 360px and 760px, including checkbox save and reload. All 129 Python release tests passed, as did `./scripts/release.sh --validate`. No live framed service was tested.
