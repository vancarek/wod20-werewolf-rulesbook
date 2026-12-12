# W20 · Skrócone zasady dla graczy

Strona z zasadami *Werewolf: The Apocalypse* (W20) dla naszej drużyny, przygotowana pod telefon. Powstała na podstawie streszczenia zasad od naszego MG.

- spis treści wysuwany od dołu, pasek z bieżącą sekcją, przycisk „do góry”,
- wyszukiwarka (działa też bez polskich znaków: `zycie` → „Życie”),
- tabele broni jako karty, manewry z filtrem form (Homid, Glabro, Crinos, Hispo, Lupus),
- przycisk „Ekran”, który nie pozwala telefonowi wygasić ekranu w trakcie sesji,
- działa offline i można ją dodać do ekranu głównego jak aplikację.

Zwykły HTML, CSS i JS: bez frameworka i bez budowania.

## Podgląd lokalny

```powershell
python -m http.server 8420
```

Potem otwórz http://localhost:8420.

## Publikacja na GitHub Pages

Settings → Pages → *Deploy from a branch* → `main` / `(root)`.

## Aktualizacja treści

1. Treść jest w `index.html` (każdy rozdział to `<section class="chapter">`, każdy podrozdział to `<section class="rule">`).
2. Po każdej zmianie podbij `VERSION` w `sw.js` (np. `w20-v2`), żeby telefony pobrały nową wersję zamiast tej z pamięci offline.

Źródłowe PDF-y od MG nie są częścią repozytorium (`.gitignore`).

---

Nieoficjalny materiał fanowski. *Werewolf: The Apocalypse* i *World of Darkness* są znakami towarowymi Paradox Interactive AB.
