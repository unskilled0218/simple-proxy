# Public URL forwarding plan

1. Apply one outgoing header policy to both proxy paths: preserve the public Host after route matching and replace the forwarded scheme with `https`.
2. Inspect the headers received by HTTP and WebSocket test upstreams and verify a public HTTPS URL. Document Gitea's public URL and the post-deployment clone-link check.
   Test both insertion and replacement of a conflicting client scheme, including the upgrade path.
3. Update patch release metadata and run local tests and release validation.
