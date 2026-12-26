<!--
Read AGENT_RULES.md before opening a pull request.
shared-ui contains ONLY reusable presentational components ("dumb UI"),
shared CSS variables/themes, and universal UI translations.
-->

## Summary (human-written)

<!-- Write 2-3 sentences in your own words explaining what changed and why. -->

## Screenshots (required for visible UI changes)

<!--
Attach Before (main) and After (this branch) screenshots (light/dark, and `ar` RTL if affected).
If nothing visible changed, replace with: Screenshots: none (<reason>)
-->

| Before | After |
|---|---|
| | |

## Verification

Verified: <!-- Exact checks run (`npm run verify`, `npm run lint`, `npm run typecheck`, `npm run test:unit`, `npm run test:components`) -->
Not verified: <!-- Anything not tested across consuming apps -->

## Checklist

- [ ] No business logic, app-specific copy, `@tauri-apps/api/core`, or `invoke(...)` calls added.
- [ ] No external npm packages added outside frozen `peerDependencies`.
- [ ] Backwards-compatible and additive-only (new props optional; no removed/renamed exports, CSS vars, or keys).
- [ ] All 4 locale files (`en`, `pl`, `de`, `ar`) stay in parity with matching `{{param}}` placeholders.

## AI Assistance

- [ ] No AI was used in this PR.
- [ ] AI was used (briefly describe tool/scope below).
