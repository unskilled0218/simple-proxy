# Implementation

Updated the release workflow to release-template `main` at `507e85a` (`0.11.0`).

- Replaced `scripts/release.sh`, `release-common.sh`, and `release-data.py` with the reference versions. They add schema-2 preparation and post-release commits, generated notes, the version bump, and automatic `tonistiigi/binfmt` setup when a platform is missing.
- Replaced `tests/test_bash_release.py` and `tests/fixtures/bash_release_ports.py`; kept `tests/__init__.py` and the project version test.
- `scripts/release.json`: schema `1` → `2`; project repository, image, login, notes, and platforms unchanged.
- `docs/release.md`: documents the schema-2 commits, generated notes, post-release minor bump, emulation installer, and recovery rules; links the pinned reference guides.
- Bumped `VERSION`, `package.json`, and `package-lock.json` to `0.9.0`, the next version to publish. The notes pointer stays at `docs/releases/0.8.0.md`; no notes file was pre-created.

Verification:

- `bash -n scripts/*.sh` passed.
- `python3 -B -m unittest discover -s tests`: 137 passed.
- `./scripts/release.sh --validate`: `Configuration valid; no credentials or remote operations used`.
- No publication, Docker build, or network write was run.
