# Plan

## Scope

Add an optional per-proxy setting that removes `X-Frame-Options` and the `frame-ancestors` CSP directive from a proxied service's responses, so the service can load in an iframe. Off by default; untouched proxies keep pass-through headers. No design file: the feature reuses the existing CORS option pattern.

## Decisions

- Route store field: `embed` (boolean). Stored only when enabled; absent means disabled.
- Validation: `undefined` preserves the value on edit; `true` or `'true'` enables; `false`, `null`, `''` or `'false'` clears; any other value fails with 400 and field `embed`.
- Dashboard control: a checkbox, unchecked by default, below the CORS origin field.
- Header stripping applies to `x-frame-options` (case-insensitive) and the `content-security-policy` header. CSP directives are split on `;` and every `frame-ancestors` directive is dropped; if nothing remains the header is removed. String and array header values are handled. `content-security-policy-report-only` is left unchanged.
- Applies to responses of the selected route, including location matches and 502 error responses produced by the proxy; never to the admin dashboard, which sets its own CSP.

## Implementation Plan

1. `src/routes.js` — in `validate`, read `input.embed` with the same preserve-on-omit pattern as `corsOrigin` (`routes.get(original)?.embed`), normalize per the decisions above, and set `route.embed = true` only when enabled.
2. New `src/embed.js` — export `stripEmbedFrames(proxy)` following the `hostCors` pattern: a WeakSet of responses to manage and a `proxy.on('proxyRes', ...)` handler that deletes `x-frame-options` and rewrites `content-security-policy` on marked responses. Reuse the existing comment about httpxy copying upstream headers late.
3. `src/server.js` — add `embed: r.embed` to `target()`; import `stripEmbedFrames`, create the marker once, and add the response to it right before `proxy.web` when `upstream.embed` is set. WebSocket upgrades stay untouched.
4. Dashboard — `src/public/index.html`: add the checkbox with label, hint ("Let other pages frame this service by removing X-Frame-Options and CSP frame-ancestors from its responses.") and an `embedError` span. `src/public/ui.js`: disable it in `busy()`, set `checked = route?.embed === true` in `openForm`, send `input.embed = $('embed').checked` on submit. Keep `fields` unchanged so text-field handling stays the same; an `embed` field error falls back to `saveStatus`.
5. Tests — `test/proxy.test.js`: new test with an upstream that sends `X-Frame-Options: DENY` and a CSP containing `frame-ancestors 'self'` plus other directives. Assert: enabled host loses `X-Frame-Options` and `frame-ancestors` but keeps other directives; disabled host forwards headers unchanged; enabling and re-disabling persists through `openRoutes` reload; an edit that omits `embed` preserves it; a location-matched request is also stripped; invalid `embed` values fail with 400 and field `embed`; the admin dashboard still sends `frame-ancestors 'none'`.
6. Docs and version — bump to 0.8.0 in `VERSION`, `package.json`, `package-lock.json` (both version fields), point `scripts/release.json` `notes` at a new `docs/releases/0.8.0.md`, add a short "Embedding in iframes" section to `docs/deployment.md`, and reference it from `README.md`.

## Verification

1. `npm test` passes, including the new test and the Python release tests.
2. Dashboard form works at small and wide widths: checkbox toggles, edit form reflects stored state.
3. Store file keeps existing routes byte-compatible apart from the new optional key.
