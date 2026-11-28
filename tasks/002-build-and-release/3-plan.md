# Release plan

- [Implementation](#implementation)
- [Verification](#verification)

## Implementation

Adopt the Bash release entry point and helpers from `release-template` commit `fb9ed14e74eac368b02d381836bf6b1fd3c13235`. Keep the proxy Dockerfile and Compose deployment. Configure `dev/simple-proxy` and its matching registry image on `git.lan`. Set release version 0.2.0 in `VERSION`, synchronize npm metadata, and add release notes and operator instructions.

## Verification

Ignore local transaction state and locks. Test that `VERSION`, npm metadata, and the committed notes identify the same release.

Run local validation, fake-service publication tests, and the existing proxy tests. Verify that the fixture publishes one AMD64/ARM64 image under both version and latest tags and creates the matching Gitea release. Leave real publication to the release command from clean, pushed main.
