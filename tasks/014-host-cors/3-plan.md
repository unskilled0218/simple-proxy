# Plan

1. Add an optional exact HTTP(S) origin to the route store and existing dashboard form. Omission on edit preserves it; blank clears it.
2. Apply the host policy before HTTP forwarding. Answer valid preflights locally and set allow-origin on permitted GET/POST responses, including errors. Keep ordinary OPTIONS, WebSocket and admin routing intact.
3. Exercise persistence, success, denial, disabled routes and upstream failures. Document the WallPanel setup and bump the feature version.
4. Make the proxy authoritative for CORS headers only on enabled hosts. Merge upstream Vary tokens, preserving `*`. Verify a denied origin gets no grant even from an upstream that sends a wildcard. Use the route selected when the request starts.
