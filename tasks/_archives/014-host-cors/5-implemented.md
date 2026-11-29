# Implementation

Version 0.7.0 adds the Allowed CORS origin field to each host. The proxy answers allowed preflights locally, combines the upstream Vary header with Origin and applies the exact-origin policy to normal and error responses. Existing hosts remain in pass-through mode.

Six Node tests passed, including HTTPS checks with a fixture upstream. The browser form passed at 360px and 760px. Six release interface and version tests passed, as did release configuration validation. No live Home Assistant or Immich deployment was tested.
