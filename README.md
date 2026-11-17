# shared-ui

Współdzielony podmoduł GUI („dumb UI”), motywów CSS oraz wspólnych mechanizmów i18n dla aplikacji desktopowych **Tauri 2 + React 19 + Tailwind CSS v4**.

Przed jakąkolwiek modyfikacją przeczytaj [AGENT_RULES.md](./AGENT_RULES.md).

## Podpięcie w nowym projekcie

```bash
git submodule add https://github.com/Azornes/shared-ui.git src/shared-ui
```

### 1. Wymagane paczki w `package.json` aplikacji

- `react`, `react-dom`, `lucide-react`, `i18next`, `react-i18next`
- `@tauri-apps/api`, `@tauri-apps/plugin-dialog`
- `tailwindcss` (v4 zalecane)

### 2. Konfiguracja CSS i Tailwind v4 (`src/index.css`)

```css
@import "tailwindcss";
@source "./shared-ui/**/*.{ts,tsx}";
@import "./shared-ui/styles/theme.css";
```

### 3. Łączenie tłumaczeń (`src/i18n/index.ts`)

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

### 4. Konfiguracja motywu i logów przy starcie aplikacji

```ts
import { configureThemeEngine, logger } from './shared-ui';

configureThemeEngine({
  storagePrefix: 'myapp_',
  exportFilePrefix: 'myapp',
  syncWindowTheme: (bgColor, textColor, isDark) => {
    // Opcjonalne wywołanie Tauri invoke(...) z aplikacji głównej
  },
});

logger.configure({
  onSyncLog: (level, source, message, details) => {
    // Opcjonalne przekazanie logów do backendu Rusta
  },
});
```

## Weryfikacja i testy

```bash
npm run verify           # izolacja importów, dozwolone paczki, brak invoke, spójność 4 języków
npm run lint             # oxlint --deny-warnings
npm run typecheck        # tsc --noEmit
npm run test:unit        # testy logiki (node --experimental-strip-types --test)
npm run test:components  # testy renderowania JSX (tsx --test)
```
