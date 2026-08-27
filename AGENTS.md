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
| `src/extension.ts` | Extension implementation: autocomplete provider, editor patch, input fallback |
| `test/extension.test.mjs` | Node tests for token extraction and completion helpers |
| `dist/` | Built package consumed by direct pi GitHub installs |
| `README.md` | User-facing install, usage, and behavior docs |
| `CHANGELOG.md` | Versioned release notes |
| `docs/PUBLISH.md` | Release/publish checklist |

## Architecture

### Autocomplete Provider

The extension registers `ctx.ui.addAutocompleteProvider()` on `session_start`. It wraps pi's built-in provider and handles `$...` tokens at prompt start or after whitespace, while delegating all other contexts to the built-in provider.

### Editor Patch

Pi 0.79.1 and newer read the provider's `triggerCharacters: ["$"]` declaration and open or refresh autocomplete at token boundaries. The extension also patches `Editor.prototype` for older supported Pi versions. The fallback patch is versioned with a global symbol so `/reload` can upgrade it safely.

### Space Behavior

When autocomplete is open on `$...`, Space has special handling:

- exact skill match: replace `$name` with `/skill:name `
- no exact match: cancel autocomplete first, then let the editor insert a normal space

This prevents non-exact `$...<space>` from falling through to pi's file picker.

## Verification

| Scope | Check |
|---|---|
| Type check | `npm run check` passes |
| Tests/build | `npm test` passes (runs build + Node tests) |
| Package contents | `npm pack --dry-run` includes `dist/`, `README.md`, `LICENSE`, `CHANGELOG.md` |
| Pi install | `pi install .` loads extension resources without errors |
| Interactive behavior | In pi: `$` opens skills, `$check<space>` accepts exact match, `$chec<space>` closes picker |

## Git Discipline

Same as devstack — commit immediately on logical completion, stage explicitly, conventional prefixes (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`).

For source changes, stage the matching `dist/` files in the same commit unless the change is docs-only.
