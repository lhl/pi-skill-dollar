# Changelog

All notable changes to `pi-skill-dollar` will be documented here.

## [0.1.2] - 2026-08-27

- Declare `$` through Pi's public `triggerCharacters` API so typing a skill fragment opens and refreshes the picker without pressing Tab.
- Retain the versioned editor patch as a fallback for Pi versions before 0.79.1.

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
