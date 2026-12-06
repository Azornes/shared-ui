# Architectural Rules for `shared-ui`

> ARCHITECTURAL RULE: This repository is a shared UI submodule for multiple Tauri 2 desktop applications. It contains only reusable presentational components ("dumb UI"), shared CSS styles/themes, and universal UI translations. Business logic, Tauri `invoke` calls, and app-specific copy are strictly prohibited here. Handle differences between host applications via `props`, `slots`, and `children`.

---

## Hard Cross-Project Safety Rules

1. **Frozen Dependencies (Peer Dependencies Allowlist):**
   - Allowed external imports are strictly limited to packages declared in `package.json` → `peerDependencies`:
     `react`, `react-dom`, `lucide-react`, `i18next`, `react-i18next`, `@tauri-apps/api`, `@tauri-apps/plugin-dialog`.
   - **Do not add new external npm packages** without updating `peerDependencies` and obtaining explicit approval across all consuming projects.
   - If a new component requires a domain-specific library (e.g., charts, rich text editor), inject it via `props` / `children` from the host application or keep that component inside the host app.

2. **Isolation and No Backend Calls:**
   - No file in `shared-ui` may import anything outside the `shared-ui` directory (other than the allowed `peerDependencies` packages).
   - Allowed Tauri APIs are strictly window management (`@tauri-apps/api/window`) and file dialogs (`@tauri-apps/plugin-dialog`). Importing `@tauri-apps/api/core` or calling `invoke(...)` or `window.__TAURI_INTERNALS__.invoke` is forbidden.

3. **Backwards Compatibility (Additive-Only API):**
   - Do not remove or rename existing components, types exported from `index.ts`, CSS variables in `styles/theme.css`, or existing translation keys in `locales/*.json`.
   - New `props` added to existing components must **always be optional** and preserve existing default behavior.
   - Brand-new components that use translations must have **their own unique key prefix** in `locales/*.json` (e.g., `sharedTable.*`) so they do not collide with host application keys.

4. **Translation Parity (`locales/`):**
   - Every change in `locales/en.json` must be mirrored in `pl.json`, `de.json`, and `ar.json` with identical interpolation placeholders (`{{param}}`).

5. **Mandatory Verification Before Every Commit:**
   - Run `npm run verify`, `npm run lint`, `npm run typecheck`, `npm run test:unit`, and `npm run test:components` before pushing changes and before creating a new version tag (`v1.x.y`).

6. **Versioning and Tags (`package.json` + `git tag`):**
   - **Do not create a new tag for every minor work-in-progress commit** (e.g., small doc tweaks or an in-progress refactor).
   - **Bump `version` in `package.json` (and `version.ts`) and create a SemVer tag (`vMAJOR.MINOR.PATCH`)** when sealing a tested batch of changes ready for downstream apps or when explicitly releasing:
     - `PATCH` (`v1.2.1`): backwards-compatible bug fixes or styling tweaks only.
     - `MINOR` (`v1.3.0`): new components, optional props, or backwards-compatible features.
     - `MAJOR` (`v2.0.0`): breaking API changes (requiring deliberate updates in consuming projects).
   - **Prevent version collisions across projects:** before choosing the next version number, always run `git fetch origin --tags` and inspect the latest tag (`git tag -l --sort=-v:refname`) so two projects do not assign the same tag in parallel.
