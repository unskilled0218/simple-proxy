# Implementation

The shared HTTP and WebSocket proxy configuration preserves the incoming matched Host and sets the outgoing forwarded scheme to `https`. The upstream connection still uses its configured HTTP target.

Four Node tests and six Python release checks passed, as did release validation for 0.5.1. Integration tests inspected the public origin at the HTTP and WebSocket upstreams. Through a temporary local instance of the updated proxy, the real Gitea upstream returned HTTP 200 on its home page and reported `https://git.l.an/dev/simple-proxy.git` as the HTTPS clone URL. The home page HTML did not contain the internal HTTP origin. A production browser check remains for deployment.
