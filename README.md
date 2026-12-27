# OpeningLab — Chess Opening Learner

A paper-style, interactive website for learning chess openings. It teaches **why** each move is played, not only which moves to play.

- **Preview version:** https://opening-lab-lyl3tr-preview.freebuff.site
- **Published version:** https://opening-lab-lyl3tr.freebuff.site

---

## Main

**Latest version: v2.2 (27 December 2026) — roomier mobile layout and simpler lesson wording**

A complete, working chess opening tutor with four openings: **Italian Game** (White, vs 1...e5), **London System** (White, against any reply), **Open Game** (Black, vs 1.e4; the lesson's main line is the Ruy Lopez, Closed) and **Queen's Gambit Declined** (Black, vs 1.d4). Openings are grouped by "Playing as White" and "Playing as Black", can be filtered by the opponent's first move, and more openings can be added later from one data list.

What is included in the latest version:

- **Opening library** with progress for lesson, practice, opponent responses and quiz for each opening.
- **Interactive lessons**: step through the main line on a large board, with algebraic notation, the reason for every move, the strategic purpose, what each side wants, common opponent responses, beginner mistakes and middlegame plans. The main line now has a clear name on each opening (for example "Giuoco Piano: Main Line", "Ruy Lopez, Closed (Morphy Defense)").
- **Board quizzes (new in v2.0)**: the text multiple-choice quiz is gone. Every quiz question shows a real position and you answer by moving pieces on the board (drag, or tap a piece and then its square). The app checks your move, says why a wrong move is not the best, keeps the position so you can try again, plays the opponent's reply automatically in multi-move questions, and explains the solution and the opening principle. Hints highlight the piece to move. There are 32 questions (8 per opening), 14 of them multi-move sequences.
- **Practice mode**: play the opening yourself against the line. Legal moves are enforced, mistakes are explained, the correct move and its purpose are shown, and you can retry. You can practise as White or Black. Hints reduce automatically (Guided → Light hints → Test mode) after clean runs.
- **Opponent response training**: 31 branching variations across common moves, unusual moves, early attacks, mistakes and defensive setups. The board stops at the deviation; you find the correct reply and learn how to adapt.
- **Opening explorer**: set up any position with FEN, play moves for both sides, go back and forward, see notation, compare two book moves side by side, and read explanations pulled from the library.
- **Opening reference**: main move order, typical piece placement, key ideas, important variations, what to do when the opponent deviates, common mistakes and example positions that open in the Explorer.
- **Chess accuracy audit (v2.0)**: every main line, variation, explanation, quiz position and example was reviewed and corrected. Legal is not the same as good: wrong claims were rewritten (for example the Open Game / Ruy Lopez distinction, the London System as a flexible setup, the `...Nd4` trap in the Italian, and QGD notes about bishops, pawns and the c7 square).
- **Design (v2.1)**: warm paper background, serif headings, plain text links and underlines, flat panels with thin borders, classic green board. Modelled on the plain, readable style of long-running chess sites and chess books: no marketing hero numbers, no rounded badge pills, no decorative cards. Quiz, lesson and practice content are unchanged.
- **Mobile experience (v2.2)**: a smaller homepage heading and description, the hero board moved up above the buttons, compact buttons with 44 px touch targets, cleaner statistics, a compact Menu button that lists Library, Explorer and all opening sections, short tab labels ("Responses"), comfortable spacing across every tab, and a lesson screen where the board, the current move and the Back/Play/Next controls come first with the move list below.
- **Simpler lesson wording (v2.2)**: the main-line notes now explain the purpose of each move in plain chess language (for example "Develops the piece and attacks the e5 pawn") instead of naming squares in instructions. Chess notation stays in the move list, the move badge, the quiz, the reference and the explorer.
- **Rules and saving**: chess.js enforces all legal moves (castling, en passant, promotion). Progress is saved in the browser with localStorage. Mobile and desktop layouts are supported.

---

## Version history

### v2.2 — 27 December 2026

A mobile usability pass. Desktop layout, features and chess content are unchanged.

- **Homepage**: smaller hero heading (about 25 px on a 390 px screen), smaller and lighter description text, tighter paragraph spacing. On phones the board now sits directly under the heading and description, before the buttons, so the full board is visible without scrolling. The buttons are more compact and keep a 44 px tap height. The statistics are a separate, plain row (openings, branches, board quizzes).
- **Mobile layout**: consistent 16 px side padding, larger gaps between library groups, opening cards, variations and lesson cards. Tabs fit on one row at 375 px and up, with "Responses" as the short label; at 320 px the tab row scrolls sideways. Buttons have 38–44 px tap heights. No page has horizontal overflow at 320, 375, 390 or 430 px.
- **Mobile navigation**: on phones the top bar shows the brand and a Menu button. The menu lists Library, Explorer and, inside an opening, Learn, Practice, Opponent Responses, Quiz and Reference. The tabs stay visible below the opening title.
- **Lesson screen**: on phones the order is board → current move and explanation → navigation → progress. Back, Play and Next are in one row; Start and End are in a second row. The move list, goals and practice button follow. All four openings use the same layout.
- **Lesson wording**: the main-line notes of all four openings were rewritten in natural chess language. Example: "Builds the pawn triangle and prepares d4 with pawn support" instead of naming squares in the instruction. The SAN badge, move list, quiz, reference and explorer still show full notation. Practice and opponent-response trainers use the same simplified notes for the main line.
- **Tested on the deployed preview** at 320×568, 375×667, 390×844, 430×932 and 1280×900: no page has horizontal overflow. Board tap-moves work in Practice and Quiz (quiz question 1 of the Italian Game solved on the board), lesson Next/Back/End work, the mobile menu opens and navigates, and the desktop navigation and tabs are unchanged. The screenshots are in `shots/v4-*.png` (not tracked in git).
- Preview: https://opening-lab-lyl3tr-preview.freebuff.site
- Published: https://opening-lab-lyl3tr.freebuff.site

### v2.1 — 27 December 2026

A look that feels made by a person, not generated. All features and chess content are the same as v2.0.

- **New palette**: warm paper background (`#f4f1e8`), off-white panels, dark ink text, one green accent, classic green board (`#ebecd0` / `#739552`).
- **Typography**: serif headings (Georgia stack) and system body text. Move notation stays monospace. Removed the uppercase tracked labels and marketing eyebrows.
- **Simpler chrome**: plain text navigation with an underline on the active page, square corners, thin borders, no board glow, no page fade-in, no pill-shaped badges or chips. Progress on library cards is now plain small text.
- **Library rewrite**: the hero has a plain heading, the real opening counts in one sentence, and a short "How to use the site" numbered list instead of four feature cards. Footer copy is plain and says where progress is stored.
- **Favicon**: cream square with a dark knight, matching the theme colour.
- Browser-tested on the deployed preview at 1280 px and 390 px: Library, Learn, Quiz and Reference; no horizontal overflow on any tab at 390 px.
- Preview: https://opening-lab-lyl3tr-preview.freebuff.site
- Published: https://opening-lab-lyl3tr.freebuff.site

### v2.0 — 27 December 2026

Chess accuracy audit, interactive board quizzes and a design pass. All existing sections (Learn, Practice, Opponent Responses, Quiz, Reference, Explorer, Library) are kept.

- **Opening audit**:
  - Italian Game: corrected the bishop-on-b3/f7 explanation (there is no pin), the `...Qe7` text (it delays castling and blocks the f8 bishop, it does not lose castling rights), the `...Nd4` trap (the queen on g5 forks the knight on e5 and the g2 pawn), the Damiano line (explained why 8.d4+ is a discovered check), and the knight rerouting (only after the rook leaves f1).
  - London System: rewritten as a flexible system whose move order changes with Black's replies; fixed the `...Bd6`/`Bg3` mistake, the `1...Nf6` fianchetto line (the g7 bishop is blocked by the knight on f6), the `1...c5` line (Benoni-style space gain, no bishop on f4), and the Englund line (`...Bb4` is not a pin).
  - Open Game: the lesson now says clearly that the Open Game is the 1.e4 e5 family and the main line is the Ruy Lopez, Closed (Morphy Defense). Removed the false claim that `3...Nf6` is too early (it is the sound Berlin Defense), fixed when `...d5` works, and made pawn-attack and development notes explicit.
  - Queen's Gambit Declined: explained the f8 and c8 bishops correctly (`...Be7` breaks the pin; the bishop on b7 is blocked by Black's own pawn on d5 until it moves or trades), the role of the c7 pawn and the c7 square (`...c5` hits d4; `...c6` supports d5 and frees c7), and removed the claim that the g5 bishop still pins after `...Be7`.
- **Board quizzes replace text quizzes**: every question is answered by moving pieces on the board. Features: drag and click-to-move, move checking, specific feedback for likely wrong moves, retry, automatic opponent replies, hints that highlight the piece, explanations of the correct move and the principle, move list for multi-move questions, last-move highlight, and first-try scoring saved in progress. No separate puzzle section was added.
- **Quiz content**: 32 verified questions (8 per opening), 14 multi-move sequences, covering development, centre control, piece placement, castling, king safety, threats, continuations and common tactics. Every accepted move, reply and wrong-move explanation is checked by `npm run validate`.
- **Design pass**: flatter and more restrained dark theme, solid accent buttons, smaller radius on cards, no emoji in the interface, new board-quiz layout, and a fix for horizontal overflow on the Reference tab.
- **Fixes found in testing**: switching openings no longer keeps the previous quiz state; inline move lists wrap on small screens.
- Preview: https://opening-lab-lyl3tr-preview.freebuff.site
- Published: https://opening-lab-lyl3tr.freebuff.site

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
4. The newest code lives on the **`main`** branch. Every past version gets its own branch named **`version-<number>`** (see below).

## Branches and versions

- **`main`** — the current code. The live site is built from this branch.
- **`version-2.2`** — 27 December 2026. Spacious mobile layout, mobile menu, reordered lesson screen and simpler lesson wording.
- **`version-2.1`** — 27 December 2026. Paper-and-serif restyle.
- **`version-2.0`** — 27 December 2026. Audited opening content, board quizzes and dark design pass.
- **`version-1.0`** — 27 December 2026. First full release of the site.

When a new version is made, `main` moves to it and a branch `version-<number>` is created at that release.

## Development

```bash
npm install
npm run dev        # start the local dev server
npm run build      # typecheck and build for production
npm run validate   # check all opening lines, quiz positions and examples
```

Project layout:

- `src/data/` — opening content (lessons, variations, board quizzes, reference). Add new openings here.
- `scripts/validate.ts` — checks every line, example, quiz step, accepted alternative, opponent reply and wrong-move note. Run it for one opening, for example `npx tsx scripts/validate.ts italian`, or for all.
- `src/components/` — chess board and shared UI.
- `src/pages/` — Library, opening tabs (Learn, Practice, Responses, Quiz, Reference) and Explorer.
- `src/lib/` — chess helpers, book lookup and localStorage progress.
- `site/worker.js` and `freebuff-site.json` — Sites deployment (static assets served by a Worker).
