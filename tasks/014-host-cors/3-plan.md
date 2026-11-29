# Plan

1. Add an optional exact HTTP(S) origin to the route store and existing dashboard form. Omission on edit preserves it; blank clears it.
2. Apply the host policy before HTTP forwarding. Answer valid preflights locally and set allow-origin on permitted GET/POST responses, including errors. Keep ordinary OPTIONS, WebSocket and admin routing intact.
3. Exercise persistence, success, denial, disabled routes and upstream failures. Document the WallPanel setup and bump the feature version.
