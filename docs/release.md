# Publish a release

- [Prepare](#prepare)
- [Publish](#publish)

## Prepare

The release scripts come from [release-template at 1d420d9](https://git.l.an/dev/release-template/src/commit/1d420d9e9f508587e3c7a2cbc4254ded974a6c4a). Review the repository, image, and login in `scripts/release.json`. This checkout targets `git.l.an/dev/simple-proxy`. The repository must exist and match both the fetch URL and the single push URL of `origin`.

Set `VERSION`, synchronize `package.json` and `package-lock.json`, update the README, and point the configuration at `docs/releases/<version>.md`. Use Bash, Python 3.11+, Git, curl, and a Docker Buildx builder supporting `linux/amd64` and `linux/arm64`. Provide Git authentication and a private, user-owned Gitea token file at `~/.config/token/git` (mode `0600` or `0400`). The account needs repository and package write access.

Run `./scripts/release.sh --validate` for a local configuration check. Run `python3 -B -m unittest discover -s tests` for fixture-based release tests. Neither needs production credentials.

## Publish

Commit and push the complete release to `main`. From that clean checkout, run `./scripts/release.sh`. Exclude all other publication and package association writers, including UI actions and in-flight requests, until it finishes. It publishes the multi-platform image at `git.l.an/dev/simple-proxy:<version>` and `:latest`, creates the annotated `v<version>` tag and Gitea release, and links the package to the repository.

New links require the target repository’s package-unit write permission and a server that refuses to replace an existing link. A null repository field can hide an inaccessible link. The helper refreshes the package and repository identities before requesting a link, then checks the result; an existing correct link needs no write. It does not query the server version.

If a run fails, keep its checkout and local transaction state. Inspect the reported stage and remote objects before retrying. See the [pinned publication and recovery guide](https://git.l.an/dev/release-template/src/commit/1d420d9e9f508587e3c7a2cbc4254ded974a6c4a/docs/bash-publication.md).
