import { Chess } from 'chess.js';
import { openings } from '../src/data';
import type { MoveNote } from '../src/types';

let errors = 0;
function fail(where: string, msg: string) {
  errors++;
  console.log(`ERROR ${where}: ${msg}`);
}

function checkLine(where: string, notes: MoveNote[]) {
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
      return;
    }
  }
}

for (const o of openings) {
  checkLine(`${o.id} mainLine`, o.mainLine);
  for (const v of o.variations) checkLine(`${o.id} / ${v.id}`, v.moves);
  for (const q of o.quiz) {
    if (q.moves) checkPrefix(`${o.id} / quiz ${q.id}`, q.moves);
    if (q.answer < 0 || q.answer >= q.options.length) fail(`${o.id} / quiz ${q.id}`, 'answer index out of range');
  }
  for (const e of o.reference.examplePositions) checkPrefix(`${o.id} / example "${e.title}"`, e.moves);
  console.log(`${o.id}: main ${o.mainLine.length}, variations ${o.variations.length}, quiz ${o.quiz.length}`);
}
console.log(errors === 0 ? 'ALL LINES VALID' : `${errors} ERRORS`);
process.exit(errors === 0 ? 0 : 1);
