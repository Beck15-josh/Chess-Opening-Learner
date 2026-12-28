import { Chess } from 'chess.js';
import { openings } from '../src/data';
import type { Opening, QuizQuestion } from '../src/types';

let errors = 0;
function fail(where: string, msg: string) {
  errors++;
  console.log(`ERROR ${where}: ${msg}`);
}

function checkLine(where: string, notes: { san: string }[]) {
  const chess = new Chess();
  notes.forEach((note, i) => {
    const before = chess.fen();
    let move;
    try {
      move = chess.move(note.san);
    } catch {
      fail(`${where} ply ${i + 1}`, `illegal SAN "${note.san}" in ${before}`);
      return;
    }
    if (move.san !== note.san) fail(`${where} ply ${i + 1}`, `wrote "${note.san}" but legal SAN is "${move.san}"`);
  });
}

function checkPrefix(where: string, prefix: string[]) {
  const chess = new Chess();
  for (const san of prefix) {
    try {
      chess.move(san);
    } catch {
      fail(where, `illegal prefix move "${san}"`);
      return false;
    }
  }
  return true;
}

function tryMove(fen: string, san: string) {
  try {
    const chess = new Chess(fen);
    const mv = chess.move(san);
    return { san: mv.san, after: chess.fen() };
  } catch {
    return null;
  }
}

/** Position at the start of each user step, following the main (first) accepted move and reply. */
function stepPositions(q: QuizQuestion): string[] {
  const chess = new Chess();
  for (const san of q.moves) chess.move(san);
  const out: string[] = [];
  for (const line of q.lines) {
    out.push(chess.fen());
    const main = line.accept[0];
    if (!main) break;
    try {
      chess.move(main);
      if (line.reply) chess.move(line.reply);
    } catch {
      break;
    }
  }
  return out;
}

function checkQuiz(o: Opening, q: QuizQuestion) {
  const where = `${o.id} / quiz ${q.id}`;
  if (!q.prompt.trim()) fail(where, 'empty prompt');
  if (!q.hint.trim()) fail(where, 'empty hint');
  if (!q.success.trim()) fail(where, 'empty success explanation');
  if (!q.lines || q.lines.length === 0) {
    fail(where, 'no solution lines');
    return;
  }
  if (!checkPrefix(where, q.moves)) return;

  // Every accepted move must be legal at its step, and the reply must be legal after every accepted move.
  const stepChess: Chess[] = [];
  {
    const c = new Chess();
    for (const san of q.moves) c.move(san);
    stepChess.push(c);
  }
  for (let step = 0; step < q.lines.length; step++) {
    const line = q.lines[step];
    const base = stepChess[step];
    if (!line.accept || line.accept.length === 0) {
      fail(where, `step ${step + 1} has no accepted moves`);
      return;
    }
    if (new Set(line.accept).size !== line.accept.length) fail(where, `step ${step + 1} has duplicate accepted moves`);
    const nextPositions: string[] = [];
    for (const san of line.accept) {
      const c = new Chess(base.fen());
      let mv;
      try {
        mv = c.move(san);
      } catch {
        fail(where, `step ${step + 1}: accepted SAN "${san}" is illegal in ${base.fen()}`);
        continue;
      }
      if (mv.san !== san) fail(where, `step ${step + 1}: wrote "${san}" but legal SAN is "${mv.san}"`);
      if (line.reply) {
        try {
          const r = c.move(line.reply);
          if (r.san !== line.reply) fail(where, `step ${step + 1}: reply wrote "${line.reply}" but legal SAN is "${r.san}"`);
          nextPositions.push(c.fen());
        } catch {
          fail(where, `step ${step + 1}: reply "${line.reply}" is illegal after ${mv.san} in ${base.fen()}`);
        }
      } else {
        nextPositions.push(c.fen());
      }
    }
    const isLast = step === q.lines.length - 1;
    if (isLast && line.reply) fail(where, `last step must not have a reply`);
    if (!isLast && !line.reply) {
      fail(where, `step ${step + 1} needs an opponent reply before the next user move`);
      return;
    }
    if (!isLast) {
      // All accepted moves must lead to the same position for the next step.
      const distinct = new Set(nextPositions);
      if (distinct.size > 1) fail(where, `step ${step + 1}: accepted moves lead to different positions; the next step would not be one position`);
      stepChess.push(new Chess(nextPositions[0] ?? base.fen()));
    }
  }

  // Wrong-move feedback must refer to legal, non-accepted moves at the right step.
  for (const w of q.wrong ?? []) {
    const step = w.step ?? 0;
    if (step < 0 || step >= q.lines.length) {
      fail(where, `wrong move "${w.san}" has invalid step ${step}`);
      continue;
    }
    if (!w.why.trim()) fail(where, `wrong move "${w.san}" has no explanation`);
    if (q.lines[step].accept.includes(w.san)) fail(where, `wrong move "${w.san}" is also an accepted move`);
    const res = tryMove(stepChess[step].fen(), w.san);
    if (!res) fail(where, `wrong move "${w.san}" is illegal at step ${step + 1} in ${stepChess[step].fen()}`);
    else if (res.san !== w.san) fail(where, `wrong move wrote "${w.san}" but legal SAN is "${res.san}"`);
  }
}

/**
 * Review-from-memory positions: the main-line positions where the opening's own side
 * is to move. The answer is the real next main-line move. This mirrors the replay in
 * `src/lib/review.ts` without importing React or storage code.
 */
function checkReviewPositions(o: Opening): number {
  const chess = new Chess();
  const seen = new Set<string>();
  let count = 0;
  o.mainLine.forEach((note, ply) => {
    const where = `${o.id} / review ply ${ply + 1}`;
    const fen = chess.fen();
    const sideToMove: 'white' | 'black' = ply % 2 === 0 ? 'white' : 'black';
    if (sideToMove === o.side) {
      const key = `${o.id}:${ply}`;
      if (seen.has(key)) fail(where, `duplicate review position key "${key}"`);
      seen.add(key);
      count++;
      try {
        new Chess(fen);
      } catch {
        fail(where, `review FEN is not valid: ${fen}`);
      }
      try {
        const probe = new Chess(fen);
        const mv = probe.move(note.san);
        if (mv.san !== note.san) fail(where, `review answer wrote "${note.san}" but legal SAN is "${mv.san}"`);
        if (probe.turn() === (o.side === 'white' ? 'w' : 'b')) {
          fail(where, `review answer does not change the side to move (${o.side} must move again)`);
        }
      } catch {
        fail(where, `review answer "${note.san}" is illegal in ${fen}`);
      }
    }
    try {
      const mv = chess.move(note.san);
      if (mv.san !== note.san) fail(where, `main line wrote "${note.san}" but legal SAN is "${mv.san}"`);
    } catch {
      // main-line checkLine already reports illegal main-line moves
    }
  });
  if (count === 0) fail(`${o.id} / review`, 'no review positions generated from the main line');
  else if (count < 3) fail(`${o.id} / review`, `only ${count} review position(s); at least 3 are needed for a useful review`);
  return count;
}

/** QA: catch leftover editing placeholders such as "free? opens?" in the prose. */
function checkText(where: string, text: string | undefined) {
  if (!text) return;
  if (/\?\s/.test(text)) fail(where, `question mark followed by a space in prose: "${text.slice(0, 80)}"`);
  if (/[πκ]/.test(text)) fail(where, `stray symbol in prose: "${text.slice(0, 80)}"`);
}

const only = process.argv.slice(2);
const selected = only.length ? openings.filter((o) => only.includes(o.id)) : openings;
if (only.length && selected.length !== only.length) {
  console.log('ERROR unknown opening id in: ' + only.join(', '));
  process.exit(1);
}

for (const o of selected) {
  checkLine(`${o.id} mainLine`, o.mainLine);
  for (const v of o.variations) {
    checkLine(`${o.id} / ${v.id}`, v.moves);
    checkText(`${o.id} / ${v.name} intro`, v.intro);
    checkText(`${o.id} / ${v.name} adaptation`, v.adaptation);
    for (const m of v.moves) checkText(`${o.id} / ${v.id} ${m.san}`, `${m.why} ${m.purpose ?? ''}`);
  }
  for (const m of o.mainLine) checkText(`${o.id} mainLine ${m.san}`, `${m.why} ${m.purpose ?? ''}`);
  for (const m of o.beginnerMistakes) checkText(`${o.id} mistake`, `${m.mistake} ${m.fix}`);
  for (const p of o.middlegamePlans) checkText(`${o.id} plan`, `${p.title} ${p.text}`);
  for (const g of [...o.goals.hero, ...o.goals.opponent]) checkText(`${o.id} goal`, g);
  for (const p of o.reference.piecePlacement) checkText(`${o.id} placement`, `${p.piece} ${p.note}`);
  for (const k of o.reference.keyIdeas) checkText(`${o.id} key idea`, k);
  checkText(`${o.id} summary`, `${o.summary} ${o.subtitle}`);
  for (const q of o.quiz) {
    checkQuiz(o, q);
    checkText(`${o.id} / quiz ${q.id} prompt`, q.prompt);
    checkText(`${o.id} / quiz ${q.id} hint`, q.hint);
    checkText(`${o.id} / quiz ${q.id} success`, q.success);
    for (const l of q.lines) checkText(`${o.id} / quiz ${q.id} replyWhy`, l.replyWhy);
    for (const w of q.wrong ?? []) checkText(`${o.id} / quiz ${q.id} wrong ${w.san}`, w.why);
  }
  for (const e of o.reference.examplePositions) {
    checkPrefix(`${o.id} / example "${e.title}"`, e.moves);
    checkText(`${o.id} / example "${e.title}"`, `${e.title} ${e.note}`);
  }
  const ids = new Set<string>();
  for (const q of o.quiz) {
    if (ids.has(q.id)) fail(`${o.id} / quiz`, `duplicate id ${q.id}`);
    ids.add(q.id);
  }
  const sequences = o.quiz.filter((q) => q.lines.length > 1).length;
  const reviewCount = checkReviewPositions(o);
  console.log(
    `${o.id}: main ${o.mainLine.length}, variations ${o.variations.length}, quiz ${o.quiz.length} (${sequences} multi-move), review positions ${reviewCount}`,
  );
}
console.log(errors === 0 ? 'ALL LINES VALID' : `${errors} ERRORS`);
process.exit(errors === 0 ? 0 : 1);
