# Implementation

The managed store now uses an absolute path. Startup and daily refresh reuse a matching valid server certificate during the authority rotation window, log the rotation warning, and refuse new issuance there. Expired authorities are rejected. Release metadata and deployment instructions now describe version 0.3.1.

Verification: all four `npm test` cases passed, including relative first issuance, restart, domain mismatch, and independent CA and leaf expiry boundaries. `bash scripts/release.sh --validate` passed, as did six Python version and release interface tests.
