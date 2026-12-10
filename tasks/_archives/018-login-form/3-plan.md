# plan — 018-login-form

## scope

Replace the browser Basic-auth dialog with an in-page login form so password managers can save and fill the admin credentials. Successful login opens the dashboard; API routes and the `ca.crt`/`ca.key` downloads stay protected; a logout action is added.

Decisions taken from `1-goal.md` plus the command ("login ui modal to normal ui"):

- The login form lives **inside the dashboard page** (`index.html`) as a `#login` section, shown when an API call returns 401. No separate `/login` URL. The suggestion "redirect unauthenticated page requests to the login form" is met in spirit: the form replaces the list view until login succeeds; a distinct URL would add routing without helping password managers. If you want a real `/login` page instead, say so before implementation.
- Static assets (`/`, `/ui.js`, `/ui.css`) are served **without authentication** so the form can load; everything else requires a session cookie.
- Auth moves from the Basic header to a session cookie issued by `POST /api/login`. Basic auth on the API is removed entirely (breaking for scripted API clients — an internal tool, accepted here; say so if Basic must keep working).

## Current behavior

- `src/admin.js`: every request must match `digest('Basic ' + base64('admin:' + password))` or get 401 + `WWW-Authenticate` (the native browser dialog). `/ca.crt` (and 016's `/ca.key`) are served right after that check.
- `src/public/ui.js`: `show(id)` toggles `home`/`create`/`ready`; `load()` fetches `/api/proxies`.
- `test/certificates.test.js` drives the dashboard with `auth: 'admin:fixture'` Basic headers; `test/browser.mjs` mocks `/api/proxies` with no auth at all.

## Implementation Plan

1. **Login + logout routes** — `src/admin.js`:
   - Add `POST /api/login`: read the JSON body, verify the password (compute `digest('Basic ' + base64('admin:' + password))` and `timingSafeEqual` against the stored `expected`; the username field is accepted but not verified, so any saved username works). On success: create a token with `crypto.randomBytes(32).toString('base64url')`, remember it in an in-memory `Set` inside `dashboard()`, and return 200 with `Set-Cookie: session=<token>; HttpOnly; Secure; SameSite=Strict; Path=/` (session cookie — closes with the browser). On failure: 401 JSON, same field-style error shape as the API.
   - Add `POST /api/logout`: delete the request's token from the set and clear the cookie with an expired `Set-Cookie`. Unauthenticated calls are still fine (no-op).
   - Extend the existing origin check (`origin === https://admin.<domain>`) to both new endpoints.
   - Login rate limiting stays out of scope (LAN tool behind `ALLOWED_NETWORKS`); revisit if wanted.

2. **Cookie authentication** — `src/admin.js`:
   - Replace the unconditional Basic check with: assets and the two new endpoints pass through; everything else (`/api/proxies*`, `/ca.crt`, `/ca.key`) requires a valid `session` cookie token.
   - Remove the `WWW-Authenticate` header on 401 — its presence is what triggers the native browser dialog.
   - Sessions live in memory: a proxy restart logs everyone out and the dashboard shows the login form again. Stateful alternative (token file under `DATA_DIR`) only if restarts are frequent in practice.

3. **Login section markup** — `src/public/index.html`:
   - New hidden `#login` section before `#home`: `<form id="loginForm">` with a username input (`autocomplete="username"`, prefilled `admin`), a `type="password"` input (`autocomplete="current-password"`, `required`, `aria-describedby` to an error span), a `#loginStatus` status line, and a submit button labelled **Log in**. Standard labelled fields so password managers detect the form.

4. **Login/logout flow** — `src/public/ui.js`:
   - Add `'login'` to the pages in `show()`.
   - In `load()`: if `/api/proxies` answers 401, `show('login')` and focus the password field instead of showing "Could not load proxies."
   - `#loginForm` onsubmit: follow the save-form pattern — disable inputs, POST `/api/login` with `{ username, password }`; on failure show `loginStatus`; on success `load()`.
   - Add a **Log out** link-button (`#logout`) on the `home` section: POST `/api/logout`, then `show('login')`.
   - Styling reuses the existing form styles in `ui.css`; no new CSS expected beyond what the markup needs.

5. **Tests**:
   - `test/certificates.test.js`: replace the Basic `auth` helper — log in via `POST /api/login` (assert the `Set-Cookie` flags: HttpOnly, Secure, SameSite=Strict), then send the `Cookie` header. Cover: wrong password → 401 and no cookie; assets reachable without a cookie; `/api/proxies` and `/ca.key` 401 without one, and now with **no `www-authenticate` header** (the regression this task exists for); logout invalidates the token (reuse of the cookie → 401).
   - `test/browser.mjs`: mock `/api/login` and gate `/api/proxies` on a "logged in" flag: first pass shows the login section, fill password + submit, then the existing flow proceeds unchanged; end with **Log out** returning the login form. The create/edit flow assertions stay as they are.

6. **Docs** — `docs/deployment.md`:
   - Line 25: reword "The dashboard password protects administration" to describe the login form and the **Log out** action (cookie session; restart ends sessions).
   - Line 59 ("install the CA before entering the dashboard password") still reads correctly with the login form; no change needed there.
   - README stays as-is (it already just says "configure the domain and password").

7. **Verify**: `npm test` (unit + browser tests via the Playwright endpoint). No version bump at planning time; the release process handles it.

## Out of scope

- Keeping Basic auth working alongside cookies.
- Persistent sessions across proxy restarts.
- Rate limiting or lockout on the login endpoint.
- A standalone `/login` URL or redirect-based flow.
