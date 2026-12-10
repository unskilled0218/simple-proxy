# plan — 019-update-release-process

## scope

Refresh the release tooling from [release-template `main`](https://git.l.an/dev/release-template) (`0.11.0`, commit `507e85a0247723c836f8554216d41e1803673603`; latest published release `v0.10.0`). Keep this project's repository, image destination, notes path, platforms, and login. Adopt the schema-2 flow, then verify locally. This repeats task 007's refresh; docs/release.md currently pins the old `1d420d9` revision.

Decisions taken from `1-goal.md`:

- **Schema 2 is wanted.** The goal body adopts the template's current flow explicitly: the script now pushes a `Prepare release v<version>` commit with *generated* notes to `main`, publishes, then advances only `VERSION` to the next minor and pushes. The goal's "confirm schema 2" suggestion is answered by the goal text itself.
- **Replace, don't rewrite:** copy the reference's `scripts/release.sh`, `scripts/release-common.sh`, `scripts/release-data.py`, and `tests/test_bash_release.py` + `tests/fixtures/` verbatim; the only edited file is `scripts/release.json` (project targets). The current `release-data.py` still enforces `schema == 1` (line 119), so the scripts must move together with the config.

## Current state

- `scripts/release.json`: schema 1, `gitea https://git.l.an`, `repository dev/simple-proxy`, `image git.l.an/dev/simple-proxy`, `username dev`, `token_file ~/.config/token/git`, `notes docs/releases/0.8.0.md`, platforms `linux/amd64` + `linux/arm64`. All project targets stay; only `"schema": 1 → 2` changes.
- `VERSION` and `package.json`/`package-lock.json` are at `0.8.0`; `0.8.0` is already published (image, tag, notes exist).
- `docs/release.md` pins `1d420d9` and describes the schema-1 flow ("Commit and push the complete release to main … run ./scripts/release.sh").
- `tests/test_project_version.py` is project-specific (VERSION ↔ package.json/lock) and does not exist in the reference — keep it.

## Implementation Plan

1. **Copy the reference scripts** (`main` @ `507e85a`), replacing the current ones wholesale:
   - `scripts/release.sh`, `scripts/release-common.sh`, `scripts/release-data.py`.
   - Do not touch `scripts/create-cert.sh`, `scripts/start.sh`.
2. **Adapt `scripts/release.json`** — the only hand-edited file: set `"schema": 2`; keep every other value as listed above. Cross-check the field set against the reference sample (`scripts/release.json` there is identical except the project-specific targets and its `notes` pointing at its own last release).
3. **Copy the reference tests**: replace `tests/test_bash_release.py` and everything under `tests/fixtures/` from the reference. Keep `tests/__init__.py` and `tests/test_project_version.py`.
4. **Update `docs/release.md`** to the new process, keeping it short and linking the reference's split guides instead of copying them:
   - Prepare: replace the pinned `1d420d9` links with `507e85a` (or the `main` branch links); note the schema-2 prerequisite — Git identity with push rights to `main`, clean pushed `main`, and that the script itself writes the two source commits.
   - Publish: describe the actual flow — run `./scripts/release.sh`; it generates `docs/releases/<version>.md` (one `<short-hash>: <subject>` line per commit since the last published tag; generated text becomes public, so review commit subjects first), commits and pushes `Prepare release v<version>`, publishes the multi-platform image, tag, and release, links the package, then a second commit advances `VERSION` to the next minor (`0.8.0` → `0.9.0`) and pushes. Major bumps stay manual. Emulation: if the builder lacks a target platform, the script runs the privileged `tonistiigi/binfmt` installer itself — link `docs/platform-preparation.md`.
   - Replace the old recovery paragraph with the `Source commit recovery` / `retry states` rules (never force-push; inspect `HEAD..origin/main` and `--ff-only`) and link the reference's `docs/release-process.md` and `docs/bash-publication.md`.
   - Keep the project-specific bits: token file location and mode, `--validate` and the unittest command, exclusivity requirement while publishing.
5. **First-run transition** (decide and record — flagged for confirmation):
   - Recommended: bump `VERSION`, `package.json`, and `package-lock.json` to `0.9.0` in this task, so `VERSION` once again means "next version to publish" and the first schema-2 run publishes `0.9.0` with generated notes from the commits after `v0.8.0` (the dashboard tasks). `release.json` keeps pointing at `docs/releases/0.8.0.md`, matching the template's "notes = last published version" convention.
   - Alternative: leave `VERSION` at `0.8.0` and let the first run verify the completed 0.8.0 publication and auto-advance. Rejected as the default: it makes the migration's first action a verification run whose behavior is harder to predict than a plain version bump.
   - Do **not** pre-create `docs/releases/0.9.0.md`; the script generates it, and user-created files at the notes path are never overwritten.
6. **Verify locally** (no credentials, no Docker, no network):
   - `bash -n scripts/*.sh`
   - `python3 -B -m unittest discover -s tests` — the new fixture-based release tests plus the kept version-sync test must pass.
   - `./scripts/release.sh --validate` — schema-2 config check with the adapted `release.json`.
   - Confirm the reference hashes: scripts copied from commit `507e85a024…`; record the pin in `docs/release.md`.
7. **Versioning:** the only version change is the `VERSION`/package bump in step 5 (0.8.0 → 0.9.0, minor). No release runs as part of this task; the next publication follows `docs/release.md`.

## Out of scope

- Publishing the next release.
- Copying the reference's split guides (`bash-configuration.md`, `release-process.md`, `bash-publication.md`, `platform-preparation.md`, `verification.md`, `image-usage.md`) into this repo — they are linked instead; copy them only if the operator wants local copies.
- Changing the Dockerfile, compose files, or image contents.
