# Publish Checklist

Steps to publish a new version of `pi-skill-dollar`.

## Before You Start

- [ ] Decide on version bump (patch/minor/major)
- [ ] Confirm the target version is unused in both `npm view pi-skill-dollar versions` and `git tag --list "vX.Y.Z"`
- [ ] Make sure all changes are committed on `main`
- [ ] Make sure `git status -sb` is clean before the release bump
- [ ] Check that the previous version has a git tag and GitHub Release
- [ ] Confirm no secrets are present in docs, fixtures, logs, cache files, or examples

## Verify

- [ ] `npm run check` passes
- [ ] `npm test` passes (build + Node tests)
- [ ] `npm pack --dry-run` includes expected files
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

## Commit and Tag

- [ ] Update `package.json` version
- [ ] Update `package-lock.json` version (`npm install --package-lock-only` if needed)
- [ ] Commit version bump and generated artifacts: `chore: bump version to vX.Y.Z`
- [ ] Tag the commit: `git tag vX.Y.Z`
- [ ] Push commit and tag: `git push && git push --tags`

## Publish

- [ ] `npm publish --dry-run`
- [ ] `npm publish`
- [ ] Create GitHub Release:
  ```bash
  gh release create vX.Y.Z --title "vX.Y.Z" --notes "$(cat <<'EOF'
  <paste changelog section here>
  EOF
  )"
  ```

## After Publishing

- [ ] Verify on npm: `npm info pi-skill-dollar`
- [ ] Test registry install: `pi install npm:pi-skill-dollar`
- [ ] Test GitHub install still works: `pi install https://github.com/lhl/pi-skill-dollar`
- [ ] Remove any local development copy from `~/.pi/agent/extensions/skill-dollar.ts` if it would duplicate the installed package

## Future Considerations

- CI workflow for `npm run check`, `npm test`, and `npm pack --dry-run`
- Upstream pi support for first-class skill trigger aliases if pi exposes native `/skill:` autocomplete bindings
