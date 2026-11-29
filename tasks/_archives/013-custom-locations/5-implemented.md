# Implementation

Simple Proxy 0.6.0 stores optional custom locations with each hostname. The dashboard can add, edit and remove them. HTTP and WebSocket forwarding use the longest matching path. Older clients can edit a hostname without clearing its locations.

All five Node tests passed, including persistence and forwarding checks. The browser fixture passed at 360px and 760px. Six release interface and version checks passed, and `./scripts/release.sh --validate` accepted the configuration.
