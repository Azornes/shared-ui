# Zasady architektoniczne `shared-ui`

> ZASADA ARCHITEKTONICZNA: Ten folder jest współdzielonym submodułem GUI dla wielu aplikacji Tauri 2. Zawiera wyłącznie reużywalne komponenty prezentacyjne ('dumb UI'), wspólne style/motywy CSS oraz uniwersalne tłumaczenia interfejsu. Zabrania się dodawania tu logiki biznesowej, wywołań Tauri `invoke` czy tekstów specyficznych dla jednej aplikacji. Różnice między programami realizuj przez `props`, `slots` i `children`.

---

## Twarde reguły bezpieczeństwa między projektami

1. **Zamrożone zależności (Peer Dependencies Allowlist):**
   - Dozwolone importy zewnętrzne to wyłącznie paczki zadeklarowane w `package.json` → `peerDependencies`:
     `react`, `react-dom`, `lucide-react`, `i18next`, `react-i18next`, `@tauri-apps/api`, `@tauri-apps/plugin-dialog`.
   - **Zakaz dodawania nowych zewnętrznych paczek npm** bez aktualizacji `peerDependencies` i świadomej akceptacji we wszystkich projektach konsumujących.
   - Jeśli nowy komponent wymaga biblioteki domenowej (np. wykresy, edytor), wstrzyknij ją przez `props` / `children` z aplikacji głównej albo zostaw ten komponent w samej aplikacji.

2. **Izolacja i brak wywołań backendowych:**
   - Żaden plik w `shared-ui` nie może importować niczego spoza katalogu `shared-ui` (poza dozwolonymi paczkami z `peerDependencies`).
   - Dozwolone API Tauri to wyłącznie obsługa okna (`@tauri-apps/api/window`) i dialogów plikowych (`@tauri-apps/plugin-dialog`). Zakaz importowania `@tauri-apps/api/core` oraz wywoływania `invoke(...)` lub `window.__TAURI_INTERNALS__.invoke`.

3. **Kompatybilność wsteczna (Additive-Only API):**
   - Nie usuwaj i nie zmieniaj nazw istniejących komponentów, typów eksportowanych w `index.ts`, zmiennych CSS w `styles/theme.css` ani istniejących kluczy tłumaczeń w `locales/*.json`.
   - Nowe właściwości (`props`) dodawane do istniejących komponentów muszą być **zawsze opcjonalne** i zachowywać dotychczasowe zachowanie domyślne.
   - Całkiem nowe komponenty używające tłumaczeń muszą posiadać **własny, unikalny prefiks kluczy** w `locales/*.json` (np. `sharedTable.*`), aby nie kolidować z kluczami domenowymi aplikacji.

4. **Spójność tłumaczeń (`locales/`):**
   - Każda zmiana w `locales/en.json` musi być równolegle uzupełniona w `pl.json`, `de.json` oraz `ar.json` z zachowaniem identycznych parametrów interpolacji (`{{param}}`).

5. **Obowiązkowa weryfikacja przed każdym commitem:**
   - Uruchom `npm run verify`, `npm run lint`, `npm run typecheck`, `npm run test:unit` oraz `npm run test:components` przed wypchnięciem zmian i przed utworzeniem nowego tagu wersji (`v1.x.y`).

6. **Wersjonowanie i tagi (`package.json` + `git tag`):**
   - **Nie twórz nowego tagu przy każdym drobnym commicie roboczym** (np. małej poprawce dokumentacji czy pojedynczym refactorze w toku).
   - **Podbij `version` w `package.json` i utwórz tag SemVer (`vMAJOR.MINOR.PATCH`)**, gdy zamykasz większą, przetestowaną paczkę zmian gotową do pobrania w innych projektach lub gdy użytkownik prosi o wydanie wersji:
     - `PATCH` (`v1.2.1`): wyłącznie kompatybilne poprawki błędów lub stylu.
     - `MINOR` (`v1.3.0`): nowe komponenty, opcjonalne propsy lub nowe możliwości wstecznie kompatybilne.
     - `MAJOR` (`v2.0.0`): zmiany łamiące API (wymagają świadomego dostosowania w projektach konsumujących).
   - **Ochrona przed kolizją numerów między projektami:** przed wyborem kolejnego numeru wersji zawsze uruchom `git fetch origin --tags` i sprawdź ostatni tag (`git tag -l --sort=-v:refname`), aby dwa projekty równolegle nie nadały tego samego tagu.

