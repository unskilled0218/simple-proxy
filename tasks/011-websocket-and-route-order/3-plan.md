# WebSocket and dashboard plan

1. Exercise the existing HTTPS upgrade handler with a real WebSocket client and echo upstream. Correct forwarding if the round trip fails.
   Bound the message wait and release client and upstream sockets on failure.
2. Sort loaded dashboard routes by name and filter them as the user types a name, IP or port. Keep the search term when the list reloads and distinguish no matches from an empty store.
3. Verify ordering and search with multiple routes in the browser, then update usage and minor release metadata.
