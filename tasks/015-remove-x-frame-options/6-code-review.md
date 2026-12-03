# Brooks-Lint Health Dashboard

**Mode:** Health Dashboard
**Scope:** branch changes vs main on `015-remove-x-frame-options` (16 files, task 015)
**Composite Score:** 100/100

| Dimension | Score | Deduction | Retained findings |
|-----------|-------|-----------|-------------------|
| Code Quality | 100/100 | 0 | None |
| Architecture | 100/100 | 0 | None |
| Tech Debt | 99/100 | 1 | D1 (R3, suggestion) |
| Test Quality | 100/100 | 0 | None |

Preset: `balanced`.
Weighted sum: `25 × 100 + 30 × 100 + 25 × 99 + 20 × 100 = 9975`; retained weight: `100`.
Half-up rounding is applied once to `9975/100`.

**Trend:** Stable — the most recent branch-scope run recorded the same composite.

## Evidence map

- Declared scope: the branch diff `main...HEAD` — new `src/embed.js`, changes in `src/routes.js`, `src/server.js`, `src/public/{index.html,ui.js,ui.css}`, tests, docs, and the 0.8.0 release bump.
- Inspected inputs: full diff of all 16 files; surrounding code of every touched module; `test/proxy.test.js` and `test/browser.mjs` assertion bodies; `3-plan.md` conformance; executed `npm test` (8 of 8 passed) and `tests.test_project_version` (passed).
- Governing obligations: `1-goal.md` (remove `X-Frame-Options` and CSP `frame-ancestors` per proxy, disabled by default, preserve other directives, case-insensitive, malformed CSP unchanged) and `3-plan.md` decisions (preserve-on-omit, 400 for invalid `embed`, admin dashboard untouched, report-only CSP untouched).
- Remaining blocker: none for this scope. The exact meaning of "leave malformed CSP values unchanged" is ambiguous for a malformed value that names only `frame-ancestors`; recorded under Additional observations as an unresolved wording question, not a defect.

## Module Dependency Graph

```mermaid
graph TD
    server[server.js] --> routes[routes.js]
    server --> admin[admin.js]
    server --> cors[cors.js]
    server --> embed[embed.js]
    server --> certificates[certificates.js]
    admin --> routes
```

No cycles; `embed.js` is a leaf with no imports and mirrors the `cors.js` header-policy pattern; dependency direction is unchanged from main.

## Findings used in scoring

### Debt

**R3 Knowledge Duplication — httpxy header-ordering contract documented twice (Suggestion)**
Symptom: `src/cors.js` and `src/embed.js` each register a `proxyRes` handler with their own `managed` WeakSet, and each file carries its own copy of the comment "httpxy copies upstream headers after the request handler sets its own."
Source: The Pragmatic Programmer — DRY; Ousterhout — A Philosophy of Software Design — Information Leakage
Consequence: If an httpxy upgrade changes the header-copy ordering, both handlers and both comments must be found and updated in sync; a missed copy silently reintroduces the upstream-overwrites-policy bug in one feature. Impact is bounded to these two modules and one httpxy dependency, so the lowest tier applies.
Remedy: Extract one shared "managed upstream responses" helper that registers the WeakSet and dispatches `proxyRes`, and build `hostCors` and `stripEmbedFrames` on it, keeping the httpxy ordering fact in a single place.

## Additional observations

- Goal wording ambiguity (unscored): `stripFrameAncestors` removes directives textually. A malformed value naming only `frame-ancestors` is deleted rather than left unchanged; a malformed value with other directives keeps those directives. Deleting a frame-ancestors-only policy is required to allow framing at all, so the behavior is reasonable, but the goal's "leave malformed CSP values unchanged" admits a second reading. Fact needed to settle it: whether the author intended "never crash or mangle" or literally "do not touch unparseable values."
- `#embedError` exists in `index.html` and `clearErrors`/error paths skip it because `fields` excludes `embed`; no code path writes to it, and `field:'embed'` responses surface through the `saveStatus` fallback exactly as `3-plan.md` states. Cosmetic dead markup, no score impact.
- The string `'true'` enables embedding while the dashboard always sends a boolean; both are tested in `proxy.test.js`.
- Test suite map for the diff: 2 new Node integration/unit tests (8 total, pass), extended Playwright browser flow (run against the workspace service, per its header comment), plus the executed Python version-consistency test.

## Plan conformance

All six `3-plan.md` steps are implemented as specified: `embed` validation with preserve-on-omit in `routes.js`, the WeakSet/`proxyRes` module in `src/embed.js`, `target()` flag plus marking before `proxy.web`, the checkbox UI with `busy()`/`openForm`/submit wiring, the test matrix (enabled, disabled, preserved, re-disabled, invalid values, location matches, admin isolation, mixed-case and array headers), and the 0.8.0 bump consistent across `VERSION`, `package.json`, `package-lock.json` and `scripts/release.json`. `docs/deployment.md` gained the "Embedding in iframes" section and README/release notes link to it. WebSocket upgrades remain untouched as planned.

## Recommendation

Nothing needs fixing before release. The single suggestion is consolidating the duplicated `proxyRes`/WeakSet scaffolding shared by `cors.js` and `embed.js` when a third header policy appears — doing it now is also fine and low-risk since both modules are covered by tests. Run the full `brooks-debt` skill if duplication accumulates further across header-policy modules.
