import { Chess, type Move } from 'chess.js';
import type { Opening, Variation } from '../types';

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export function movesToSans(moves: { san: string }[]): string[] {
  return moves.map((m) => m.san);
}

export function fenAfter(sans: string[]): string {
  const chess = new Chess();
  for (const san of sans) chess.move(san);
  return chess.fen();
}

export function verboseHistory(sans: string[]): Move[] {
  const chess = new Chess();
  const out: Move[] = [];
  for (const san of sans) out.push(chess.move(san));
  return out;
}

/** Index of the first ply where a variation differs from the main line. */
export function deviationPly(opening: Opening, variation: Variation): number {
  const main = opening.mainLine.map((m) => m.san);
  for (let i = 0; i < variation.moves.length; i++) {
    if (main[i] !== variation.moves[i].san) return i;
  }
  return variation.moves.length;
}

/** Who plays the move at a given ply index (0-based): even = White, odd = Black. */
export function sideAtPly(ply: number): 'white' | 'black' {
  return ply % 2 === 0 ? 'white' : 'black';
}

export function isHeroMove(side: 'white' | 'black', ply: number): boolean {
  return sideAtPly(ply) === side;
}

export interface BookMove {
  san: string;
  why: string;
  purpose?: string;
  openingId: string;
  openingName: string;
  source: string;
}

/** Map from FEN (before the move) to opening-book moves with their explanations. */
export function buildBook(openings: Opening[]): Map<string, BookMove[]> {
  const book = new Map<string, BookMove[]>();
  const add = (sans: string[], notes: { san: string; why: string; purpose?: string }[], opening: Opening, source: string) => {
    const chess = new Chess();
    notes.forEach((note, i) => {
      const fen = chess.fen();
      let move;
      try {
        move = chess.move(sans[i]);
      } catch {
        return;
      }
      if (move.san !== note.san) return;
      const list = book.get(fen) ?? [];
      // Keep one entry per opening and move in a position (main line is added first and wins).
      if (!list.some((b) => b.san === move.san && b.openingId === opening.id)) {
        list.push({ san: move.san, why: note.why, purpose: note.purpose, openingId: opening.id, openingName: opening.name, source });
        book.set(fen, list);
      }
    });
  };
  for (const opening of openings) {
    add(opening.mainLine.map((m) => m.san), opening.mainLine, opening, 'Main line');
    for (const v of opening.variations) add(v.moves.map((m) => m.san), v.moves, opening, v.name);
  }
  return book;
}

export function findKingSquare(chess: Chess, color: 'w' | 'b'): string | null {
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell && cell.type === 'k' && cell.color === color) return cell.square;
    }
  }
  return null;
}

export function moveToText(sans: string[]): string {
  let out = '';
  sans.forEach((san, i) => {
    if (i % 2 === 0) out += `${i / 2 + 1}. `;
    out += `${san} `;
  });
  return out.trim();
}
