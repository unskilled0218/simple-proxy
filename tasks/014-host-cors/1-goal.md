# Goal

- [Command](#command)
- [Goal](#goal-1)

## Command

Add opt-in, per-host CORS support to Simple Proxy so Home Assistant WallPanel can load Immich images without another proxy. Let the admin set the exact Home Assistant dashboard origin on the Immich proxy host.

For that origin, answer valid OPTIONS preflight requests for GET and POST, allowing the X-Api-Key and Content-Type request headers. Include Access-Control-Allow-Origin on preflight and actual responses, including upstream errors, and vary responses by Origin. Do not grant CORS access to other origins. Keep CORS disabled by default and preserve existing routing.

## Goal

Let WallPanel read Immich responses from its configured dashboard origin while keeping other hosts unchanged.
