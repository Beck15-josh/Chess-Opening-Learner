# OpeningLab — Chess Opening Learner

An interactive website for learning chess openings, with mastery tracking and memory review. It teaches **why** each move is played, not only which moves to play.

- **Preview version:** https://opening-lab-lyl3tr-preview.freebuff.site
- **Published version:** https://opening-lab-lyl3tr.freebuff.site

---

## Main

**Latest version: v3.0 (27 December 2026) — progress and mastery tracking, review from memory, board arrows and a new look**

A complete, working chess opening tutor with four openings: **Italian Game** (White, vs 1...e5), **London System** (White, against any reply), **Open Game** (Black, vs 1.e4; the lesson's main line is the Ruy Lopez, Closed) and **Queen's Gambit Declined** (Black, vs 1.d4). Openings are grouped by "Playing as White" and "Playing as Black", can be filtered by the opponent's first move, and more openings can be added later from one data list.

What is included in the latest version:

- **Progress and mastery tracking (new in v3.0)**: for every opening the app records lessons completed, first-try quiz accuracy, review accuracy, correct and incorrect moves, and the last practised date. Each opening gets a mastery level: **Not Started**, **Learning**, **Improving**, **Proficient** or **Mastered**. The 0–100 mastery score comes from real results, not from ticking a lesson box: review from memory (40%, coverage × accuracy), quiz accuracy (25%, scaled by how many quiz questions you have answered), move accuracy (20%, correct vs incorrect moves in practice, quiz, review and responses) and breadth (15%, the lesson and the opponent-response branches). Level thresholds: Learning below 25, Improving 25–49, Proficient 50–74, Mastered 75 and up. A wrong answer only lowers the score a little, so mastery is not reset by one mistake. Saved in the same localStorage progress (`openinglab.v1`); old saved progress is kept and filled with defaults for the new fields.
- **Review from memory (new in v3.0)**: a dedicated Review section (`#/review`) can review all learned openings together or one opening at a time, and every opening has a Review tab. Each question is a real position from the opening's main line where the opening side has to move. You play the move on the board; the move list stays hidden until you answer. **Show hint** gives the idea behind the move and highlights the piece (not the target square). A wrong move is shown in red and the correct move in green, with the reason and the plan. A wrong position comes back at the end of the session and is weighted higher and made due at once; a correct position is scheduled 1, 3, 7 and then 21 days later. The summary shows the first-try score, your mastery now and a "Practice these more" list.
- **Board guidance and controls (new in v3.0)**: arrows show the move just played or the correct move in green, the next idea for the opening side in gold during lessons, the user's wrong move in red, and the user's pending move in review in charcoal. Wrong answers show two arrows at once (the try and the correct move). Arrows only show real legal moves or real main-line plans. Last-move and key-square highlights, legal-move dots, and subtle rings on pieces the opponent can win complete the picture. **Arrows** and **Visual hints** toggles under the board are saved in the browser. Practice has Undo (takes back your last move), Hint and Show solution; Review has Undo (takes back your pending move) and Show hint, and shows the correct move automatically after a wrong answer; Quiz and Opponent Responses offer Show solution after a failed attempt. A shown solution does not count as a correct move.
- **Homepage and design (v3.0)**: the homepage puts **Continue Learning**, **Review Due**, **Overall Progress** and the **Opening Library** in that order. Continue Learning suggests the next step for each started opening (lesson, practice, responses, quiz or review). Review Due shows the positions ready for review and starts a set of 10. Overall Progress shows the overall mastery, lessons completed, quiz and review accuracy, correct and incorrect moves, last practised date, and every opening's mastery sorted so strong openings come first, with "Strong" and "Needs practice" labels. Opening cards show the opening name, short description, mastery level, a progress bar and a Start or Continue button. The palette is warm ivory, deep forest green, dark charcoal, muted gray-green and subtle gold, with Fraunces serif headings and Inter for interface text (Google Fonts, with serif and system fallbacks).
- **Navigation (v3.0)**: the top bar has Library, Review and Explorer. Inside an opening the tabs are Learn, Review, Practice, Opponent Responses and Reference. The board quiz is kept and can be opened from Learn, Practice, the Reference actions and the mobile menu. On phones the Menu lists Library, Review, Explorer, the opening sections and Board quiz.
- **Opening library**: four openings filtered by side and by the opponent's first move, grouped under "Playing as White" and "Playing as Black".
- **Interactive lessons**: step through the main line on a large board, with algebraic notation, the reason for every move, the strategic purpose, what each side wants, common opponent responses, beginner mistakes and middlegame plans. Each main line has a clear name (for example "Giuoco Piano: Main Line", "Ruy Lopez, Closed (Morphy Defense)").
- **Board quizzes (v2.0)**: every quiz question shows a real position and you answer by moving pieces on the board (drag, or tap a piece and then its square). The app checks your move, explains why a wrong move is not the best, keeps the position so you can try again, plays the opponent's reply automatically in multi-move questions, and explains the solution and the opening principle. A hint highlights the piece to move, and a wrong try offers Show solution. There are 32 questions (8 per opening), 14 of them multi-move sequences.
- **Practice mode**: play the opening yourself against the line. Legal moves are enforced, mistakes are explained, the correct move and its purpose are shown, and you can retry, undo or view the solution. You can practise as White or Black. Hints reduce automatically (Guided → Light hints → Test mode) after clean runs.
- **Opponent response training**: 31 branching variations across common moves, unusual moves, early attacks, mistakes and defensive setups. The board stops at the deviation; you find the correct reply and learn how to adapt. Correct and wrong answers count toward move accuracy.
- **Opening explorer**: set up any position with FEN, play moves for both sides, go back and forward, see notation, compare two book moves side by side, and read explanations pulled from the library.
- **Opening reference**: main move order, typical piece placement, key ideas, important variations, what to do when the opponent deviates, common mistakes and example positions that open in the Explorer.
- **Chess accuracy audit (v2.0)**: every main line, variation, explanation, quiz position and example was reviewed and corrected. Legal is not the same as good: wrong claims were rewritten (for example the Open Game / Ruy Lopez distinction, the London System as a flexible setup, the `...Nd4` trap in the Italian, and QGD notes about bishops, pawns and the c7 square).
- **Mobile (v2.2, kept in v3.0)**: 16 px side padding, 44 px touch targets, a Menu button on phones, tabs that fit one row at 375 px and up (short label "Responses"), opening grids that become one column, and a lesson order of board → explanation → controls → board toolbar → progress → move list. The main-line notes explain each move in plain chess language; notation stays in the move list, badge, quiz, reference and explorer.
- **Rules and saving**: chess.js enforces all legal moves (castling, en passant, promotion). Progress and board display settings are saved in the browser with localStorage; there is no backend. Mobile and desktop layouts are supported.

---

## Version history

### v3.0 — 27 December 2026

Mastery tracking, memory review, board guidance and a complete visual redesign. All four openings, lesson content, variations, board quizzes, Practice, Explorer and Reference are kept.

- **Progress and mastery tracking**: each opening now records lessons completed, first-try quiz accuracy, review accuracy, correct and incorrect moves, and the last practised date. The homepage shows the overall mastery across all openings with those totals, and each opening's mastery level (Not Started, Learning, Improving, Proficient, Mastered) with a score bar and a "Strong" or "Needs practice" label. The score is 40% review from memory (coverage × accuracy), 25% quiz accuracy (scaled by questions answered), 20% move accuracy (correct vs incorrect moves in practice, quiz, review and responses) and 15% breadth (lesson + opponent-response branches). Thresholds: 25 / 50 / 75 for Improving / Proficient / Mastered; an opening stays Not Started until something is done with it. One wrong answer only lowers the score a little. Everything is saved in the existing localStorage key (`openinglab.v1`) and old saved progress is migrated.
- **Review from memory**: new hub at `#/review` and a Review tab on every opening. All learned openings can be reviewed together, or one opening on its own. Questions use only positions and answers from the existing opening main lines. The board is fully interactive; the move list stays hidden until the answer is checked. Controls: Check move, Undo, Show hint. A wrong answer shows the try in red, the correct move in green, and the reason and purpose. Wrong positions are added back at the end of the session, weighted higher for later sessions and made due at once; correct positions are scheduled 1, 3, 7 and then 21 days later. The session ends with the first-try score, the updated mastery and the list of positions to practise more.
- **Board guidance**: green arrows for the move just played or the correct move, gold arrows for the next idea of the opening side during lessons, red arrows for a wrong try, charcoal arrows for the pending move in review, and two arrows together on a wrong answer. Arrows are shown only for real legal moves or real main-line moves. Last-move and key-square highlights, legal-move dots and subtle threat rings on pieces the opponent can win. **Arrows** and **Visual hints** toggles under the board are saved in the browser. Practice has Undo, Hint and Show solution; Quiz and Opponent Responses have Show solution after a failed attempt; Review has Undo and Show hint and shows the correct move automatically after a wrong answer. A shown solution does not count as a correct move.
- **Visual redesign**: ivory background (`#f5f2e8`), forest green primary (`#1e4d3a`), dark charcoal text, muted gray-green surfaces, subtle gold accent and a classic green board. Headings use Fraunces and interface text uses Inter, loaded from Google Fonts with fallbacks; move notation stays monospace. More whitespace, fewer borders and a cleaner homepage: Continue Learning, Review Due, Overall Progress, Opening Library.
- **Navigation**: top bar Library / Review / Explorer; opening tabs Learn, Review, Practice, Opponent Responses and Reference. The board quiz keeps its own route (`#/opening/<id>/quiz`) and is linked from Learn, Practice, Reference and the mobile menu. The mobile menu lists Library, Review, Explorer, the opening sections and Board quiz.
- **Checks run**: `npm run validate` (all opening lines, variations, quiz steps, examples and the 34 review positions: Italian 9, London 9, Open Game 8, QGD 8) and `npm run build` (typecheck and production build) pass.
- **Browser tests**: headless Chromium on the local preview at 320×568, 375×667, 390×844, 430×932 and 1280×900 found no horizontal overflow on the homepage, Review hub, Explorer and every tab of the Italian Game and Open Game. Review sessions (hint, undo, wrong and correct feedback with arrows, re-queue, summary), Practice (wrong move, Show solution, Undo), Quiz (Show solution, first-try scoring), Learn (arrows, toggles, lesson completion), progress totals and refresh persistence, the mobile menu and desktop navigation were exercised. On the deployed preview at 390 px and 320 px: fonts load (Fraunces, Inter), homepage sections and empty state, a full Review session with saved progress and refresh persistence, Start review for all learned openings, Learn arrows and toggles, Practice Show solution and Undo, and no horizontal overflow were checked in the cloud browser.
- Preview: https://opening-lab-lyl3tr-preview.freebuff.site
- Published: https://opening-lab-lyl3tr.freebuff.site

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
- **`version-3.0`** — 27 December 2026. Progress and mastery tracking, review from memory, board arrows and controls, and the redesigned theme and homepage.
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
- `src/components/` — the chess board with arrows, square marks and threat hints (`ChessBoard.tsx`), and shared UI such as mastery badges and the board display toggles (`ui.tsx`).
- `src/pages/` — the Library homepage, the Review hub and session (`Review.tsx`), the opening tabs (Learn, Review, Practice, Responses, Reference), the board Quiz and the Explorer.
- `src/lib/` — chess helpers and book lookup, localStorage progress and board settings (`storage.ts`), mastery levels and overall statistics (`mastery.ts`), and review positions, priority and scheduling (`review.ts`).
- `site/worker.js` and `freebuff-site.json` — Sites deployment (static assets served by a Worker).
