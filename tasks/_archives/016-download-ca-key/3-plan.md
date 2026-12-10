# plan — 016-download-ca-key

## scope

Add a dashboard button that downloads the managed local CA private key (`ca.key`), next to the existing **Download CA certificate** button. Behind admin auth, only when the proxy manages its own CA. Includes an explicit confirmation before download (goal suggestion), docs update, and tests. No version bump here; that follows the release process at implementation/release time.

Decisions taken from `1-goal.md`:

- "Key" means the local CA key matching the existing `ca.crt` download (goal body states this). Not the managed server TLS key from `server.json`.
- The download gets a warning plus `window.confirm` before it starts, mirroring the remove-route flow in `ui.js`.

## Current behavior

- `src/certificates.js` generates `tls/authority/ca.key` and returns `publicCA` (cert PEM) only.
- `src/admin.js` serves `GET /ca.crt` when `publicCA` is set; anything else falls through to 404. `GET /api/proxies` returns `hasLocalCA`.
- `src/public/index.html` has an `#downloadCA` anchor; `src/public/ui.js` toggles `hidden` from `data.hasLocalCA`.
- `test/certificates.test.js` line 53 asserts `GET /ca.key` returns 404 — this test changes.

## Implementation Plan

1. **Expose the CA key** — `src/certificates.js`:
   - In `authority()`, return the PEM text of `ca.key` alongside `cert` and `dir` (it is already read there for validation).
   - In `certificates()`, return `caKey` next to `publicCA`. Only for the managed-CA path; the user-supplied TLS path returns no `caKey`.

2. **Route** — `src/server.js` + `src/admin.js`:
   - `server.js`: pass `caKey` to `dashboard(...)` as a new parameter.
   - `admin.js`: add a branch next to the `/ca.crt` one:
     - `GET /ca.key` when `caKey` is set → 200, `content-type: application/x-pem-file`, `content-disposition: attachment; filename="ca.key"`, body = the key PEM. `cache-control: no-store` is already set for every dashboard response.
     - Missing/absent key falls through to the existing 404, so non-managed installs and unknown paths behave as today. Auth check stays in front of the branch.

3. **Button** — `src/public/index.html`:
   - Keep the `#downloadCA` anchor unchanged. Add `<button class="button" id="downloadKey" hidden>Download CA key</button>` beside it (match existing markup/classes; verify styling against `ui.css`).

4. **Confirmation + download** — `src/public/ui.js`:
   - In `load()`, toggle `$('downloadKey').hidden = !data.hasLocalCA;`.
   - Add an `onclick` handler: `window.confirm('Anyone with the CA private key can issue trusted certificates for ' + domain + '. Download it?')`; on OK, trigger the download with a temporary anchor (`href='/ca.key'`, `download='ca.key'`, `click()`), so the dashboard page stays put. On cancel, do nothing.

5. **Tests**:
   - `test/certificates.test.js`: update the "only its public certificate is downloadable" test — `GET /ca.key` with auth returns 200 and a body containing `BEGIN PRIVATE KEY`; without auth returns 401. Keep coverage that a non-managed install (user-supplied TLS cert) still 404s.
   - `test/browser.mjs`: add a `/ca.key` route mock. Click **Download CA key**, dismiss the dialog, and assert no `/ca.key` request was made; then accept the dialog and assert the request happened. This covers the confirm gate without relying on real download handling.

6. **Docs** — `docs/deployment.md`, section **Trust the local CA**:
   - Line 59 area: mention the dashboard also offers **Download CA key**, with the warning that whoever holds the key can issue trusted certificates for the domain.
   - Line 67: keep the "Keep `ca.key` private" advice and tie it to the new download button; note backups of `./data` still contain it.
   - No README change (README stays short and links to deployment.md).

7. **Verify**: `npm ci` is not needed; run `npm test` (unit + browser tests when the Playwright endpoint is available).

## Out of scope

- Downloading the managed server TLS key from `server.json`.
- Any change to how `ca.key` is stored or generated.
