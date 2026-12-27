# OpeningLab — Chess Opening Learner

A dark-theme, interactive website for learning chess openings. It teaches **why** each move is played, not only which moves to play.

- **Preview version:** https://opening-lab-lyl3tr-preview.freebuff.site
- **Published version:** https://opening-lab-lyl3tr.freebuff.site

---

## Main

**Latest version: v1.0 (27 December 2026) — first full release**

A complete, working chess opening tutor with four openings: **Italian Game** (White, vs 1...e5), **London System** (White, against any reply), **Open Game** (Black, vs 1.e4) and **Queen's Gambit Declined** (Black, vs 1.d4). Openings are grouped by "Playing as White" and "Playing as Black", can be filtered by the opponent's first move, and more openings can be added later from one data list.

What is included in the latest version:

- **Opening library** with progress for lesson, practice, opponent responses and quiz for each opening.
- **Interactive lessons**: step through the main line on a large board, with algebraic notation, the reason for every move, the strategic purpose, what each side wants, common opponent responses, beginner mistakes and middlegame plans.
- **Practice mode**: play the opening yourself against the line. Legal moves are enforced, mistakes are explained, the correct move and its purpose are shown, and you can retry. You can practise as White or Black. Hints reduce automatically (Guided → Light hints → Test mode) after clean runs.
- **Opponent response training**: 31 branching variations across common moves, unusual moves, early attacks, mistakes and defensive setups. The board stops at the deviation; you find the correct reply and learn how to adapt.
- **Opening explorer**: set up any position with FEN, play moves for both sides, go back and forward, see notation, compare two book moves side by side, and read explanations pulled from the library.
- **Opening quiz**: 8 questions per opening (32 in total) with an explanation after every answer.
- **Opening reference**: main move order, typical piece placement, key ideas, important variations, what to do when the opponent deviates, common mistakes and example positions that open in the Explorer.
- **Rules and saving**: chess.js enforces all legal moves (castling, en passant, promotion). Progress is saved in the browser with localStorage. Mobile and desktop layouts are supported.

---

## Version history

### v1.0 — 27 December 2026

First release.

- Added the OpeningLab website built with React, TypeScript and Vite, using chess.js for move rules.
- Added the opening library: Italian Game, London System, Open Game and Queen's Gambit Declined, with side and first-move filters.
- Added Learn, Practice, Opponent Responses, Quiz and Reference tabs for every opening.
- Added the Opening Explorer with FEN setup, move history, book move explanations and side-by-side comparison.
- Added progress saving, hint levels that decrease with clean practice runs, and responsive dark theme.
- Added a data-driven opening format: new openings are added by creating a file in `src/data/` and listing it in `src/data/index.ts`.
- Added `npm run validate` to check every line, quiz position and example position with chess.js.
- Preview: https://opening-lab-lyl3tr-preview.freebuff.site
- Published: https://opening-lab-lyl3tr.freebuff.site

---

## How updates are handled

Every update follows the same rules:

1. A **preview** version is deployed to the preview environment.
2. A **published** version is deployed to production.
3. This README keeps the newest changes in the **Main** section and adds a **separate section for each version** under Version history.

## Development

```bash
npm install
npm run dev        # start the local dev server
npm run build      # typecheck and build for production
npm run validate   # check all opening lines, quiz positions and examples
```

Project layout:

- `src/data/` — opening content (lessons, variations, quiz, reference). Add new openings here.
- `src/components/` — chess board and shared UI.
- `src/pages/` — Library, opening tabs (Learn, Practice, Responses, Quiz, Reference) and Explorer.
- `src/lib/` — chess helpers, book lookup and localStorage progress.
- `site/worker.js` and `freebuff-site.json` — Sites deployment (static assets served by a Worker).
