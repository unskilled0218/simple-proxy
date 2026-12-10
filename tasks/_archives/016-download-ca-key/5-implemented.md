# Implementation

Added a **Download CA key** button to the dashboard, next to **Download CA certificate**. It is shown only when the proxy manages its own CA. Clicking asks for confirmation that the holder can issue trusted certificates for the domain, then downloads `ca.key` from `/ca.key`.

The route sits behind admin authentication and returns `404` for user-supplied TLS installs, matching the existing certificate route. The CA key is read once during authority validation and passed through `certificates()` → `createApp()` → `dashboard()`. No storage or generation changes.

Files changed: `src/certificates.js`, `src/server.js`, `src/admin.js`, `src/public/index.html`, `src/public/ui.js`, `test/certificates.test.js`, `test/browser.mjs`, `docs/deployment.md`.

Verification:

- `npm test` passed 9/9. Covers authorized `/ca.key` download, unauthenticated `401`, and `404` for user-supplied TLS.
- Browser test added for cancel/accept on the confirmation dialog, mock route for `/ca.key`.
- Browser test could not run: `PW_TEST_CONNECT_WS_ENDPOINT` points at `ws://playwright:3000`, which failed DNS (`EAI_AGAIN`). No local Chromium installed.
- `node --check src/public/ui.js` passed.
