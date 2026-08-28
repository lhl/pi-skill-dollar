# Publish Checklist

Steps to publish a new version of `pi-skill-dollar`.

## One-Time npm Trusted Publisher Setup

Releases use npm trusted publishing from GitHub Actions. This exchanges GitHub's short-lived OIDC identity for npm publish access, requires no `NPM_TOKEN`, and automatically attaches provenance for this public package.

Requirements:

- npm CLI 11.5.1 or newer and Node.js 22.14.0 or newer in CI (the workflow uses Node.js 24)
- A GitHub-hosted runner
- `.github/workflows/publish.yml` with `permissions.id-token: write`

On <https://www.npmjs.com/package/pi-skill-dollar/access>, configure **Trusted Publisher** with:

| Field | Value |
|---|---|
| Provider | GitHub Actions |
| Organization or user | `lhl` |
| Repository | `pi-skill-dollar` |
| Workflow filename | `publish.yml` |
| Environment | Leave blank |
| Allowed actions | `npm publish` |

The filename and repository fields are case-sensitive. npm does not validate them until the workflow attempts to publish.

After the first successful OIDC release:

- [ ] Set package **Publishing access** to **Require two-factor authentication and disallow tokens**
- [ ] Revoke any obsolete npm automation tokens
- [ ] Keep trusted publishing configured before rotating or removing other publish access

## Before You Start

- [ ] Decide on version bump (patch/minor/major)
- [ ] Confirm the target version is unused in both `npm view pi-skill-dollar versions` and `git tag --list "vX.Y.Z"`
- [ ] Confirm npm trusted publishing still names `lhl/pi-skill-dollar` and `publish.yml`
- [ ] Make sure all changes are committed on `main`
- [ ] Make sure `git status -sb` is clean before the release bump
- [ ] Check that the previous version has a git tag and GitHub Release
- [ ] Confirm no secrets are present in docs, fixtures, logs, cache files, or examples

## Verify

- [ ] `npm run check` passes
- [ ] `npm test` passes (build + Node tests)
- [ ] `npm pack --dry-run` includes expected files
- [ ] `npm publish --dry-run` reports the intended package name and version
- [ ] `pi install https://github.com/lhl/pi-skill-dollar` loads extension resources without errors
- [ ] After install/reload in interactive pi, `$` at prompt start opens the skill picker
- [ ] `$shisa-kb` filters the skill picker
- [ ] `$shisa-kb<tab>` rewrites to `/skill:shisa-kb `
- [ ] `$shisa-kb<space>` closes the picker without falling through to file suggestions, and expands on submit
- [ ] `\$shisa-kb` submits as literal `$shisa-kb`

## Review

- [ ] Review README for accuracy (install, behavior, examples)
- [ ] Update README if user-facing behavior changed
- [ ] Update CHANGELOG with the new version section and summary of changes
- [ ] Update `AGENTS.md` if file layout, verification commands, or conventions changed
- [ ] Update `docs/PUBLISH.md` if release process changed
- [ ] Confirm `package.json` metadata is correct: version, repository, files, pi manifest, dependencies, keywords
- [ ] Confirm `package-lock.json` reflects package name/version changes

## Build Artifacts

This repo commits `dist/` so direct GitHub installs work:

- [ ] Run `npm run build`
- [ ] Stage matching `dist/` changes with source changes
- [ ] Run `npm pack --dry-run` and confirm package contents include:
  - [ ] `dist/`
  - [ ] `README.md`
  - [ ] `LICENSE`
  - [ ] `CHANGELOG.md`

## Commit and Push

- [ ] Update `package.json` and `package-lock.json` to `X.Y.Z`
- [ ] Commit the version bump and generated artifacts: `chore: prepare vX.Y.Z release`
- [ ] Push the release commit: `git push origin main`

## Tag and Publish with OIDC

Pushing the tag starts `.github/workflows/publish.yml`. The workflow verifies that the tag matches `package.json`, runs checks/tests/build, confirms `dist/` is committed, inspects the tarball, and runs token-free `npm publish` with automatic provenance.

```bash
git tag -a vX.Y.Z -m "vX.Y.Z"
git push origin vX.Y.Z

gh run list --workflow publish.yml --limit 5
# Then watch the matching run:
gh run watch <run-id> --exit-status
```

- [ ] Confirm the workflow completed successfully
- [ ] Confirm `npm view pi-skill-dollar@X.Y.Z version` returns `X.Y.Z`
- [ ] Confirm `npm view pi-skill-dollar dist-tags --json` points `latest` at `X.Y.Z`

Do not put `NPM_TOKEN` in the workflow. If OIDC reports `ENEEDAUTH`, verify the npm Trusted Publisher owner, repository, workflow filename, allowed action, GitHub-hosted runner, and `id-token: write` permission.

## Manual Break-Glass Publishing

Use this only when trusted publishing is unavailable and the release cannot wait. Interactive publishing requires an npm account with 2FA:

```bash
npm login
npm whoami
npm publish
```

Complete the browser/2FA challenge when prompted. Do not create a long-lived automation token for routine releases. A granular token with bypass 2FA is a last-resort credential and will not work if package publishing is configured to disallow tokens.

## GitHub Release

Create the GitHub Release only after npm publishing succeeds:

```bash
gh release create vX.Y.Z --title "vX.Y.Z" --notes "$(cat <<'EOF'
<paste changelog section here>
EOF
)"
```

## After Publishing

- [ ] Verify registry metadata: `npm info pi-skill-dollar@X.Y.Z`
- [ ] Verify the GitHub Release and tag point to the release commit
- [ ] Test registry install: `pi install npm:pi-skill-dollar`
- [ ] Test GitHub install still works: `pi install https://github.com/lhl/pi-skill-dollar`
- [ ] Remove any local development copy from `~/.pi/agent/extensions/skill-dollar.ts` if it would duplicate the installed package

## Future Considerations

- Consider npm staged publishing if releases need an explicit 2FA approval gate after CI builds the candidate
- Upstream pi support for first-class skill trigger aliases if pi exposes native `/skill:` autocomplete bindings
