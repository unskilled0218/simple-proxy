# Release template update plan

1. Sync release helpers and release fixture tests to `1d420d9`, retaining the Simple Proxy target and both build platforms.
2. Update the release guide for the package link contract and writer exclusion. Bump the patch version and synchronize notes, README, npm metadata and release configuration.
3. Run local release validation and fixture tests. Verify shared release files against the pinned template and compare project settings against the base branch; only the notes path should differ.
