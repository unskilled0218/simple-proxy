# Brooks-Lint Health Dashboard

**Mode:** Health Dashboard
**Scope:** simple-proxy — branch `018-login-form` vs `main` (16 files: 7 source, 3 test, 1 doc, 5 task records; covers tasks 016-download-ca-key, 017-edit-back-navigation, 018-login-form)
**Composite Score:** 99/100

| Dimension | Score | Deduction | Retained findings |
|-----------|-------|-----------|-------------------|
| Code Quality | 99/100 | 1 | P1 (R1, suggestion) |
| Architecture | 100/100 | 0 | None |
| Tech Debt | 99/100 | 1 | D1 (R3, suggestion) |
| Test Quality | 98/100 | 2 | T1 (T2, suggestion); T2 (T3, suggestion) |

Preset: `balanced`.
Weighted sum: `25 × 99 + 30 × 100 + 25 × 99 + 20 × 98 = 9910`; retained weight: `100`.
Half-up rounding is applied once to `9910/100`.

**Trend:** down 1 from the previous branch-scope run (was 100, 2026-12-03).

## Module Dependency Graph

```mermaid
graph TD
    server.js --> admin.js
    server.js --> routes.js
    server.js --> certificates.js
    server.js --> cors.js
    server.js --> embed.js
    admin.js --> routes.js
    admin.js --> public/index.html
    admin.js --> public/ui.js
    admin.js --> public/ui.css
```

## Findings used in scoring

### P1 — PR dimension

**R1 Cognitive Overload — `dashboard()` takes five positional parameters (Suggestion)**
Symptom: `dashboard(domain, password, routes, publicCA, caKey)` — five positional parameters, three of them TLS-authority material passed as separate strings through `certificates()` → `createApp()` → `dashboard()`.
Source: Fowler — Refactoring: Long Parameter List.
Consequence: the signature and its wiring in `server.js` must change in lockstep whenever authority data grows; task 016 added `caKey` in exactly this way, and the next authority-related field repeats the two-file edit.
Remedy: group the certificate-authority outputs into one object (for example `authority: { publicCA, caKey }`) or pass the `certificates()` result once.

### D1 — Debt dimension

**R3 Knowledge Duplication — session cookie attributes written in two places (Suggestion)**
Symptom: `src/admin.js` builds the session cookie through the `cookie()` helper for login (`HttpOnly; Secure; SameSite=Strict; Path=/`) and rewrites the same attribute string inline in the logout branch with `Max-Age=0` appended.
Source: The Pragmatic Programmer — DRY: Don't Repeat Yourself.
Consequence: any cookie-policy change (a new attribute, a SameSite tweak) must be made in both branches or the login and logout cookies silently drift.
Remedy: derive the expired logout cookie from the same helper (for example a shared attributes constant), so the policy lives in one place.

### T1 — Test dimension

**T2 Test Brittleness — dashboard integration test accumulates unrelated behaviors (Suggestion)**
Symptom: the `managed CA persists across renewal and domain changes…` test in `test/certificates.test.js` now covers persistence, renewal, login success and failure, cookie flags, both CA downloads, logout invalidation, and leaf SAN checks in a single test body.
Source: Meszaros — xUnit Test Patterns: Eager Test.
Consequence: a change to any one behavior fails the whole test and blurs the failure story; the bundle has grown with each dashboard task and will keep growing.
Remedy: split the dashboard/auth coverage into its own test that reuses the shared setup helper.

### T2 — Test dimension

**T3 Test Duplication — login and HTTP helpers duplicated across test files (Suggestion)**
Symptom: `test/certificates.test.js` defines `send`, `login`, and `cookieFrom`; `test/proxy.test.js` separately defines `login` and `sessionCookie` with the same behavior.
Source: Meszaros — xUnit Test Patterns: Test Code Duplication.
Consequence: changes to the auth flow in tests (for example adding origin or CSRF assertions) require coordinated edits in both files.
Remedy: extract a shared test helper module (for example `test/helpers.mjs`) used by both files.

## Additional observations

Excluded from deductions, with reasons:

- **Browser suite unexecuted (verification limitation).** `PW_TEST_CONNECT_WS_ENDPOINT=ws://playwright:3000` fails DNS (`getaddrinfo EAI_AGAIN`), at implementation time and again during this review; no local Chromium is installed. The unit suite was executed here: `npm test` — 9 pass, 0 fail (2026-12-10). The browser-only flows (login gate, wrong-password path, CA-key confirmation dialog, Back/Forward history, logout) are verified by inspection only.
- **Plan conformance.** All three `3-plan.md` documents were followed; no `2-design.md` exists for any task. Task 016: confirm dialog plus 404 for user-supplied TLS — implemented. Task 017: edit-only history with `showForm` extraction, create form untouched — implemented as planned. Task 018: login/logout endpoints, cookie flags, unauthenticated assets, no `WWW-Authenticate`, logout action, docs update — implemented as planned.
- **Accepted plan tradeoffs, not defects:** in-memory sessions end on proxy restart (documented in `docs/deployment.md`); no login rate limiting; Basic auth removed for scripted clients. These were explicit scope decisions in the 018 plan.
- **Minor UI edge case, unscored:** after logging out while the history state is `{view:'edit'}`, pressing Forward can reopen the edit form unauthenticated; submissions then fail with 401 and the API stays protected. Low impact; worth watching if the history feature grows.
- **Architecture scan (assessed, empty):** inspected imports of the changed modules — `server.js` is the composition root (fan-out 6, expected); `admin.js` depends only on `routes.js` for `failure`; `certificates.js` is standalone; no cycles and no domain→infrastructure inversions found.
- **Debt scan (assessed, empty beyond D1):** R1/R2/R4/R5/R6 checked across the changed source; the dense one-line style is consistent with the existing codebase and no speculative generality or domain drift was found.

## Recommendation

Nothing blocking the branch — all four findings are Suggestion-tier and the branch matches its three plans. The highest-leverage follow-up is the test-side pair (shared helper plus splitting the dashboard test) before the next dashboard-flavored task makes that bundle longer again; Architecture needs no attention. Once the Playwright endpoint is reachable, run the browser suite to convert the login, confirmation-dialog, and history flows from inspection-verified to execution-verified — `brooks-test` is the right full pass for that.
