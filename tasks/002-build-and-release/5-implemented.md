# Implementation

- [Changes](#changes)
- [Verification](#verification)

## Changes

Added the pinned Bash release workflow and its test fixtures. Configured the Simple Proxy Gitea target, synchronized version 0.2.0, and documented publication in [the release guide](../../docs/release.md).

## Verification

Local configuration validation, Bash syntax checks, two proxy integration tests, and seven selected release tests passed. The release tests covered the command interface, version alignment, and simulated publication and retry. The full upstream regression suite was not run. No production build, push, or release was performed; this checkout has no remote.
