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
2. Po każdej zmianie podbij numer wersji w **dwóch miejscach**, tą samą liczbą: `const V = '4'` w `sw.js` oraz `?v=4` przy `css/style.css` i `js/app.js` w `index.html`. Dzięki temu telefony pobiorą nową wersję zamiast tej z pamięci offline.

Źródłowe PDF-y od MG nie są częścią repozytorium (`.gitignore`).

---

Nieoficjalny materiał fanowski. *Werewolf: The Apocalypse* i *World of Darkness* są znakami towarowymi Paradox Interactive AB.
