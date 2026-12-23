# portfoliowebsite

Static portfolio site for Louis (Hung) Nguyen, served by GitHub Pages.

```
index.html                 markup (the build:css / build:js blocks are generated)
assets/
  art/                     the drawings (SVG)
  css/                     base (fonts, colours, buttons), page, scenes (the moving
                           drawings), deck-viewer
  js/main.js               entry point
  js/modules/              one feature per file: deck strip, deck viewer,
                           copy email, motion
  site.js                  generated bundle of js/ (don't edit)
  decks/<name>/            slide images shown by the on-page deck viewer
  fonts/                   self-hosted Inter, cut down to the letters used
  img/                     picture shown when the link is shared
scripts/                   build.py, serve.py, render-deck.py, subset-fonts.py
```

## Working on it

```bash
python3 scripts/serve.py
```

Open http://localhost:5173. It rebuilds on every refresh, so you always see your
latest edits. Before committing, make sure the build is current:

```bash
python3 scripts/build.py
```

## Adding or replacing a deck

```bash
python3 scripts/render-deck.py otis _source/decks/Otis_Pitch_Deck.pdf
```

Then update the deck's `<div class="deck">` in `index.html` (`data-deck`, `data-slides`,
`data-ratio`).

## The moving drawings

Each scene is a stack of small SVGs that CSS moves around (`assets/css/scenes.css`). To
stay smooth, animate only `transform` and `opacity`. Scenes play only while on screen,
stop for people who prefer reduced motion.

## Credits

- Drawings: made for this site. Bodies and hands build on
  [Open Peeps](https://www.openpeeps.com/) by Pablo Stanley (CC0).
- Company and university logos belong to their owners.
- Font: [Inter](https://rsms.me/inter/) (SIL Open Font License).
