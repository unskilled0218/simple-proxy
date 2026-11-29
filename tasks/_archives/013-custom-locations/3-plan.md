# Plan

- [Scope](#scope)
- [Implementation](#implementation)

## Scope

Configure path-specific IP and port targets in the existing proxy form. Keep the default target for unmatched paths.

## Implementation

1. Store optional location rows with their host in `routes.json`. Validate each target against the same network and port rules as the default.
2. Select the longest exact or segment-prefix match in the shared HTTP and WebSocket target lookup. Forward the original path and query.
3. Add editable path, IP and port rows to the existing create/edit form. Save and remove rows with the host.
4. Test persistence, validation, fallback, overlapping paths and WebSocket forwarding. Update usage and release documentation.
5. Keep existing locations when an older client omits them on PUT. Treat an explicit empty list as removal. Test both cases.
6. Extend the browser fixture to add, reopen and remove a custom location.
