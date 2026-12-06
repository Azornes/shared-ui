# shared-ui

Shared presentational UI ("dumb UI") components, CSS themes, and i18n primitives for **Tauri 2 + React 19 + Tailwind CSS v4** desktop applications.

Before making any changes, read [AGENT_RULES.md](./AGENT_RULES.md).

## Adding to a project

```bash
git submodule add https://github.com/Azornes/shared-ui.git src/shared-ui
```

### 1. Required packages in your app's `package.json`

- `react`, `react-dom`, `lucide-react`, `i18next`, `react-i18next`
- `@tauri-apps/api`, `@tauri-apps/plugin-dialog`
- `tailwindcss` (v4 recommended)

### 2. CSS and Tailwind v4 setup (`src/index.css`)

```css
@import "tailwindcss";
@source "./shared-ui/**/*.{ts,tsx}";
@import "./shared-ui/styles/theme.css";
```

### 3. Merging translations (`src/i18n/index.ts`)

```ts
import { createSharedI18n, sharedLocales } from '../shared-ui';
import enApp from './locales/en.json';
import plApp from './locales/pl.json';

export const i18n = createSharedI18n({
  sharedDictionaries: sharedLocales,
  appDictionaries: { en: enApp, pl: plApp },
  localeStorageKeys: ['myapp_locale'],
  persistLocaleKey: 'myapp_locale',
});
```

### 4. Configuring theme and logging on app startup

```ts
import { configureThemeEngine, logger } from './shared-ui';

configureThemeEngine({
  storagePrefix: 'myapp_',
  exportFilePrefix: 'myapp',
  syncWindowTheme: (bgColor, textColor, isDark) => {
    // Optional Tauri invoke(...) call from the host application
  },
});

logger.configure({
  onSyncLog: (level, source, message, details) => {
    // Optional forwarding of logs to the Rust backend
  },
});
```

## Verification and tests

```bash
npm run verify           # import isolation, peer dependency allowlist, no invoke, 4-locale parity
npm run lint             # oxlint --deny-warnings
npm run typecheck        # tsc --noEmit
npm run test:unit        # unit tests (node --experimental-strip-types --test)
npm run test:components  # JSX render smoke tests (tsx --test)
```

## License

[MIT](./LICENSE)
