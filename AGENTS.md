# pi-skill-dollar — Agent Guide

Pi extension package that adds `$` autocomplete for Agent Skills. The extension makes `$` behave like a token-boundary shortcut to pi's `/skill:<name>` command flow.

## Non-Negotiables

1. **Commit after every logical work unit.** Do not wait to be asked.
2. **Never use `git add .`, `git add -A`, or `git commit -a`.** Stage files explicitly by name.
3. **Keep `dist/` in sync with `src/`.** This repo supports direct `pi install https://github.com/lhl/pi-skill-dollar`, so built files must be committed whenever source changes.
4. **Keep the package focused.** This extension should only implement `$` skill autocomplete and closely related docs/tests.

## Summary

- Primary purpose: pi package (npm: `pi-skill-dollar`)
- Source-of-truth docs: `README.md` (user-facing docs), `docs/PUBLISH.md` (release checklist), `CHANGELOG.md` (release notes)
- Pi extension entry point: `dist/extension.js` generated from `src/extension.ts`

## Key Files

| Path | Purpose |
|---|---|
| `package.json` | Pi package manifest, npm metadata, scripts, peer deps |
| `src/extension.ts` | Extension implementation: autocomplete provider and input fallback |
| `test/extension.test.mjs` | Node tests for token extraction and completion helpers |
| `dist/` | Built package consumed by direct pi GitHub installs |
| `README.md` | User-facing install, usage, and behavior docs |
| `CHANGELOG.md` | Versioned release notes |
| `docs/PUBLISH.md` | Release/publish checklist and npm trusted-publisher setup |
| `.github/workflows/publish.yml` | Tag-triggered npm OIDC publishing workflow |

## Architecture

### Autocomplete Provider

The extension registers `ctx.ui.addAutocompleteProvider()` on `session_start`. It wraps pi's built-in provider and handles `$...` tokens at prompt start or after whitespace, while delegating all other contexts to the built-in provider.

### Native Editor Trigger

The provider declares `triggerCharacters: ["$"]`, supported by pi 0.79.1 and newer. Do not patch `Editor.prototype`: npm-installed peer dependencies can create a different TUI module instance from the editor pi is actually using.

### Space Behavior

When autocomplete is open on `$...`, Space inserts normally. The provider recognizes the terminated dollar token and returns no suggestions so pi closes autocomplete instead of falling through to its file picker. The submit-time input fallback then expands `$name arguments` to `/skill:name arguments`.

## Verification

| Scope | Check |
|---|---|
| Type check | `npm run check` passes |
| Tests/build | `npm test` passes (runs build + Node tests) |
| Package contents | `npm pack --dry-run` includes `dist/`, `README.md`, `LICENSE`, `CHANGELOG.md` |
| Pi install | `pi install .` loads extension resources without errors |
| Interactive behavior | In pi: `$` opens skills, `$check<tab>` accepts a match, `$check<space>` closes the picker and expands on submit |
| Release dry-run | `npm publish --dry-run` reports the intended package/version and files |
| OIDC publish | Pushing `vX.Y.Z` runs `.github/workflows/publish.yml`; npm Trusted Publisher must match `lhl/pi-skill-dollar` and `publish.yml` |

## Git Discipline

Same as devstack — commit immediately on logical completion, stage explicitly, conventional prefixes (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`).

For source changes, stage the matching `dist/` files in the same commit unless the change is docs-only.
