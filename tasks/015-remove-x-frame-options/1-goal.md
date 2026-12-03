# Goal

## Command

- options to remove `X-Frame-Options`

## Goal

Add an optional per-proxy setting that removes the `X-Frame-Options` response header from upstream responses, so a service blocked by that header can be embedded in an iframe. Keep the setting disabled by default and leave proxies that do not enable it unchanged.

## Suggestions

- Follow the existing per-host CORS pattern: add the option to the route store, admin API, and dashboard form.
- Preserve the setting when an edit omits it; a blank or false value disables removal.
- Apply removal only to proxied service responses selected by the route, not the admin dashboard.
- Confirm the exact expectation: remove only `X-Frame-Options`, or also rewrite `Content-Security-Policy: frame-ancestors`.
