import { Chess } from 'chess.js';
import type { Opening, Side } from '../types';
import { sideAtPly } from './chess';
import { openings } from '../data';
import { getOpeningProgress, type OpeningProgress } from './storage';

export const REVIEW_SESSION_SIZE = 10;
const DAY = 24 * 60 * 60 * 1000;

export interface ReviewPosition {
  /** Stable key: `<openingId>:<ply>`. */
  key: string;
  openingId: string;
  openingName: string;
  openingSide: Side;
  /** Index of the move to play in the opening main line. */
  ply: number;
  moveNumber: number;
  /** FEN before the move. */
  fen: string;
  /** SAN moves of the main line before this position. */
  movesBefore: string[];
  answerSan: string;
  why: string;
  purpose?: string;
}

/**
 * Every position from an opening's main line where the opening player has to move.
 * Positions are taken only from the existing opening data, so the answer is always
 * the real next move of the line.
 */
export function reviewPositionsFor(opening: Opening): ReviewPosition[] {
  const chess = new Chess();
  const out: ReviewPosition[] = [];
  let movesBefore: string[] = [];
  opening.mainLine.forEach((note, ply) => {
    if (sideAtPly(ply) === opening.side) {
      out.push({
        key: `${opening.id}:${ply}`,
        openingId: opening.id,
        openingName: opening.name,
        openingSide: opening.side,
        ply,
        moveNumber: Math.floor(ply / 2) + 1,
        fen: chess.fen(),
        movesBefore: [...movesBefore],
        answerSan: note.san,
        why: note.why,
        purpose: note.purpose,
      });
    }
    chess.move(note.san);
    movesBefore = [...movesBefore, note.san];
  });
  return out;
}

/** Has the user done anything with this opening yet? */
export function isLearned(p: OpeningProgress): boolean {
  return (
    p.lessonDone ||
    p.lessonsCompleted > 0 ||
    p.practiceRuns > 0 ||
    p.responsesDone.length > 0 ||
    p.quizAnswered > 0 ||
    p.reviewTotal > 0 ||
    p.movesCorrect + p.movesIncorrect > 0
  );
}

export function dueCountFor(opening: Opening, p: OpeningProgress, now = Date.now()): number {
  return reviewPositionsFor(opening).filter((pos) => {
    const stat = p.review[pos.key];
    return !stat || stat.incorrect + stat.correct === 0 || stat.due <= now;
  }).length;
}

/** Ids of openings the user has started (learned) at least a little. */
export function learnedIds(): string[] {
  return openings.filter((o) => isLearned(getOpeningProgress(o.id))).map((o) => o.id);
}

/**
 * Priority of one position for the next review.
 * - Never-seen positions are important for learned openings.
 * - Positions with wrong answers come back often, more so while the streak is broken.
 * - Due positions beat positions that were answered correctly a moment ago.
 * - Openings that were not practised recently get a small boost.
 */
function positionWeight(opening: Opening, p: OpeningProgress, posKey: string, now: number): number {
  const stat = p.review[posKey];
  const daysSinceOpening = p.lastPracticed ? (now - p.lastPracticed) / DAY : 7;
  const recencyBoost = 1 + Math.min(daysSinceOpening, 14) * 0.08;

  if (!stat || stat.correct + stat.incorrect === 0) {
    return 4 * recencyBoost;
  }

  let weight = 1 + stat.incorrect * 3 - Math.min(stat.correct, 3) * 0.4;
  const overdueDays = (now - stat.due) / DAY;
  if (stat.due <= now) {
    weight += 3 + stat.incorrect * 2 + Math.min(Math.max(overdueDays, 0), 21) * 0.25;
  }
  if (stat.incorrect > 0 && stat.streak === 0) weight *= 1.8;
  return Math.max(0.1, weight * recencyBoost);
}

/**
 * Build a review queue from the given openings. Uses weighted random picks without
 * replacement, so wrong and due positions are much more likely to come up first.
 */
export function buildReviewQueue(openingIds: string[], now = Date.now(), size = REVIEW_SESSION_SIZE): ReviewPosition[] {
  const byId = new Map(openings.map((o) => [o.id, o]));
  const pool: { pos: ReviewPosition; weight: number }[] = [];
  for (const id of openingIds) {
    const opening = byId.get(id);
    if (!opening) continue;
    const p = getOpeningProgress(id);
    for (const pos of reviewPositionsFor(opening)) {
      pool.push({ pos, weight: positionWeight(opening, p, pos.key, now) });
    }
  }
  const picked: ReviewPosition[] = [];
  while (picked.length < size && pool.length > 0) {
    const total = pool.reduce((n, item) => n + item.weight, 0);
    let r = Math.random() * total;
    let idx = 0;
    for (let i = 0; i < pool.length; i++) {
      r -= pool[i].weight;
      if (r <= 0) {
        idx = i;
        break;
      }
      idx = i;
    }
    picked.push(pool[idx].pos);
    pool.splice(idx, 1);
  }
  return picked;
}

/** Apply one legal move to a FEN and return the new FEN plus SAN and squares. */
export function applyMove(
  fen: string,
  move: { from: string; to: string; promotion?: string },
): { san: string; fen: string; from: string; to: string } | null {
  try {
    const chess = new Chess(fen);
    const mv = chess.move({ from: move.from, to: move.to, promotion: move.promotion });
    return { san: mv.san, fen: chess.fen(), from: mv.from, to: mv.to };
  } catch {
    return null;
  }
}

/** Square of the piece and destination of a SAN move in a FEN. */
export function findMoveSquares(fen: string, san: string): { from: string; to: string } | null {
  try {
    const chess = new Chess(fen);
    const mv = chess.move(san);
    return { from: mv.from, to: mv.to };
  } catch {
    return null;
  }
}
