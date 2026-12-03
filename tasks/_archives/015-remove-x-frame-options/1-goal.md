# Goal

## Command

- options to remove `X-Frame-Options`

## Goal

Add an optional per-proxy setting that allows a service to be embedded in an iframe. When enabled, remove the `X-Frame-Options` response header and remove the `frame-ancestors` directive from the `Content-Security-Policy` response header, preserving the policy's other directives. Keep the setting disabled by default and leave proxies that do not enable it unchanged.

## Suggestions

- Follow the existing per-host CORS pattern: add the option to the route store, admin API, and dashboard form.
- Preserve the setting when an edit omits it; a blank or false value disables header changes.
- Apply changes only to proxied service responses selected by the route, not the admin dashboard.
- Handle header names case-insensitively and leave malformed CSP values unchanged.
