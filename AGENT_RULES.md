# Zasady architektoniczne `shared-ui`

> ZASADA ARCHITEKTONICZNA: Ten folder jest współdzielonym submodułem GUI dla wielu aplikacji Tauri 2. Zawiera wyłącznie reużywalne komponenty prezentacyjne ('dumb UI'), wspólne style/motywy CSS oraz uniwersalne tłumaczenia interfejsu. Zabrania się dodawania tu logiki biznesowej, wywołań Tauri `invoke` czy tekstów specyficznych dla jednej aplikacji. Różnice między programami realizuj przez `props`, `slots` i `children`.
