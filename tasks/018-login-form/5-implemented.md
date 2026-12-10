# Implementation

Replaced the browser Basic-auth dialog with an in-page login form. `POST /api/login` checks the configured password and sets an in-memory session cookie (`HttpOnly; Secure; SameSite=Strict; Path=/`). `POST /api/logout` deletes the token and expires the cookie. Static assets load without a session; API routes and CA downloads require one. Unauthorized responses no longer send `WWW-Authenticate`.

The dashboard shows a labelled username/password form on `401`, keeps `admin` prefilled, and reports a wrong password. **Log out** returns to the form. Sessions end on restart.

Files changed: `src/admin.js`, `src/public/index.html`, `src/public/ui.js`, `docs/deployment.md`, `test/certificates.test.js`, `test/proxy.test.js`, `test/browser.mjs`.

Verification:

- `npm test` passed 9/9. Covers login success/failure, cookie flags, public assets, `401` without `WWW-Authenticate`, CA downloads, logout invalidation, and existing routing.
- `node --check src/admin.js src/public/ui.js test/certificates.test.js test/browser.mjs` passed.
- Browser test now logs in (wrong then correct password), runs the existing flow, then logs out.
- Browser test could not run: `PW_TEST_CONNECT_WS_ENDPOINT` (`ws://playwright:3000`) still fails DNS with `EAI_AGAIN`; no local Chromium installed.
