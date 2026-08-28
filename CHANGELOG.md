# Changelog

All notable changes to `pi-skill-dollar` will be documented here.

## [0.2.1] - 2026-08-28

- Require Node.js 22.19 or newer, matching the runtime requirement of supported pi releases.
- Publish the native `$` autocomplete implementation from v0.2.0 to npm.

## [0.2.0] - 2026-08-27

- Fix `$` autocomplete on pi 0.79.1 and newer by declaring `triggerCharacters: ["$"]` on the provider instead of patching `Editor.prototype`.
- Close skill autocomplete cleanly on Space without falling through to file suggestions; dollar shorthand now expands on submit.
- Delegate unrelated slash-command completions to pi's built-in provider.
- Raise development dependencies to pi 0.84.3 and synchronize generated `dist/` imports with the current package scope.
- Add token-free npm trusted publishing through GitHub Actions OIDC with automatic provenance.

## [0.1.0] - 2026-05-07

- Initial public GitHub release.
- Add `$` autocomplete provider for pi Agent Skills.
- Trigger skill suggestions at prompt start or token boundaries after whitespace.
- Support filtering with `$skill-fragment` as the user types.
- Support `Tab` and `Enter` selection behavior through pi's normal autocomplete flow.
- Rewrite exact skill matches on Space, for example `$check<space>` to `/skill:check `.
- Cancel autocomplete on non-exact Space without falling through to file suggestions.
- Preserve literal dollars with `\$` escaping.
- Add package metadata, README, release checklist, and tests.
