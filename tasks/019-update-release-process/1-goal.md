# Goal

## Command

update release process as reference: https://git.l.an/dev/release-template

## Goal

Bring the release workflow, scripts, tests, and guide up to date with the current [release-template `main`](https://git.l.an/dev/release-template) (`0.11.0`, commit `507e85a`). Keep this project's repository, image destination, notes path, and `linux/amd64`/`linux/arm64` platforms. Adopt the template's current schema-2 flow: generated release notes, automatic next-minor version bump after publication, and emulation setup when the builder lacks a target platform.

## Suggestions

- The reference is newer than the pinned `1d420d9` in `docs/release.md`; task 007 did the previous refresh, so this is a repeat update.
- Confirm whether schema 2 is wanted. It changes release behavior: the script commits generated notes and pushes the next version to `main` after publication.
- Replace `scripts/release.sh`, `release-common.sh`, `release-data.py`, and `tests/` from the reference, then adapt `scripts/release.json` instead of overwriting the project targets.
- Update `docs/release.md` to match the new process and add the reference's split guides only if they are needed here.
