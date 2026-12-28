import { openings } from '../data';
import type { Opening } from '../types';
import { emptyOpeningProgress, type OpeningProgress, type ProgressState } from './storage';
import { isLearned, reviewPositionsFor } from './review';

export type MasteryLevel = 'Not Started' | 'Learning' | 'Improving' | 'Proficient' | 'Mastered';

export const MASTERY_LEVELS: MasteryLevel[] = ['Not Started', 'Learning', 'Improving', 'Proficient', 'Mastered'];

export function levelFromScore(score: number, started: boolean): MasteryLevel {
  if (!started) return 'Not Started';
  if (score >= 75) return 'Mastered';
  if (score >= 50) return 'Proficient';
  if (score >= 25) return 'Improving';
  return 'Learning';
}

export interface MasteryInfo {
  level: MasteryLevel;
  /** 0–100. Combines review, quiz, practice and lesson coverage. */
  score: number;
  started: boolean;
  positionCount: number;
  positionsSeen: number;
  positionsDue: number;
  positionsWrong: number;
  reviewAccuracy: number | null;
  quizAccuracy: number | null;
  practiceAccuracy: number | null;
  lessonDone: boolean;
  responsesDone: number;
  responsesTotal: number;
  /** True when the opening is Proficient or Mastered and nothing is due. */
  strong: boolean;
}

/**
 * Mastery comes from performance, not from ticking a box.
 * - 40% review from memory: how much of the opening you have recalled, and how accurately.
 * - 25% quiz accuracy: first-try answers, scaled by how many quiz questions you have answered.
 * - 20% move accuracy: correct vs incorrect moves in practice, quiz and review.
 * - 15% breadth: the lesson and the opponent-response branches.
 * A single wrong answer only moves the score a little, so mastery is never wiped out.
 */
export function masteryInfo(opening: Opening, p: OpeningProgress, now = Date.now()): MasteryInfo {
  const positions = reviewPositionsFor(opening);
  let positionsSeen = 0;
  let positionsDue = 0;
  let positionsWrong = 0;
  for (const pos of positions) {
    const stat = p.review[pos.key];
    if (!stat || stat.correct + stat.incorrect === 0) {
      positionsDue++;
      continue;
    }
    positionsSeen++;
    if (stat.incorrect > 0) positionsWrong++;
    if (stat.due <= now) positionsDue++;
  }

  const coverage = positions.length ? positionsSeen / positions.length : 0;
  const reviewAccuracy = p.reviewTotal > 0 ? p.reviewCorrect / p.reviewTotal : null;
  const quizAccuracy = p.quizAnswered > 0 ? p.quizCorrect / p.quizAnswered : null;
  const totalMoves = p.movesCorrect + p.movesIncorrect;
  const practiceAccuracy = totalMoves > 0 ? p.movesCorrect / totalMoves : null;

  const reviewPart = (reviewAccuracy ?? 0) * coverage;
  const quizPart = (quizAccuracy ?? 0) * Math.min(1, p.quizAnswered / Math.max(1, opening.quiz.length));
  const practicePart = (practiceAccuracy ?? 0) * Math.min(1, totalMoves / Math.max(1, positions.length));
  const responsesTotal = opening.variations.length;
  const responsesDone = p.responsesDone.length;
  const breadth = (p.lessonDone ? 0.4 : 0) + (responsesTotal ? (responsesDone / responsesTotal) * 0.6 : 0);

  const raw = 100 * (0.4 * reviewPart + 0.25 * quizPart + 0.2 * practicePart + 0.15 * breadth);
  const started = isLearned(p);
  const score = started ? Math.min(100, Math.max(1, Math.round(raw))) : 0;
  const level = levelFromScore(score, started);

  return {
    level,
    score,
    started,
    positionCount: positions.length,
    positionsSeen,
    positionsDue,
    positionsWrong,
    reviewAccuracy,
    quizAccuracy,
    practiceAccuracy,
    lessonDone: p.lessonDone,
    responsesDone,
    responsesTotal,
    strong: (level === 'Proficient' || level === 'Mastered') && positionsDue === 0,
  };
}

export interface OverallStats {
  overallScore: number;
  overallLevel: MasteryLevel;
  startedCount: number;
  lessonsDone: number;
  quizCorrect: number;
  quizAnswered: number;
  quizAccuracy: number | null;
  reviewCorrect: number;
  reviewTotal: number;
  reviewAccuracy: number | null;
  movesCorrect: number;
  movesIncorrect: number;
  dueTotal: number;
  lastPracticed: number | null;
  perOpening: { opening: Opening; progress: OpeningProgress; mastery: MasteryInfo }[];
}

export function overallStats(state: ProgressState, now = Date.now()): OverallStats {
  const perOpening = openings.map((opening) => {
    const progress = state.openings[opening.id] ?? emptyOpeningProgress();
    return { opening, progress, mastery: masteryInfo(opening, progress, now) };
  });

  let quizCorrect = 0;
  let quizAnswered = 0;
  let reviewCorrect = 0;
  let reviewTotal = 0;
  let movesCorrect = 0;
  let movesIncorrect = 0;
  let dueTotal = 0;
  let lastPracticed: number | null = null;

  for (const item of perOpening) {
    const p = item.progress;
    quizCorrect += p.quizCorrect;
    quizAnswered += p.quizAnswered;
    reviewCorrect += p.reviewCorrect;
    reviewTotal += p.reviewTotal;
    movesCorrect += p.movesCorrect;
    movesIncorrect += p.movesIncorrect;
    dueTotal += item.mastery.positionsDue;
    if (p.lastPracticed && (!lastPracticed || p.lastPracticed > lastPracticed)) lastPracticed = p.lastPracticed;
  }

  const startedCount = perOpening.filter((x) => x.mastery.started).length;
  const overallScore = Math.round(perOpening.reduce((n, x) => n + x.mastery.score, 0) / Math.max(1, perOpening.length));
  const overallLevel = levelFromScore(overallScore, startedCount > 0);

  return {
    overallScore,
    overallLevel,
    startedCount,
    lessonsDone: perOpening.filter((x) => x.progress.lessonDone).length,
    quizCorrect,
    quizAnswered,
    quizAccuracy: quizAnswered ? quizCorrect / quizAnswered : null,
    reviewCorrect,
    reviewTotal,
    reviewAccuracy: reviewTotal ? reviewCorrect / reviewTotal : null,
    movesCorrect,
    movesIncorrect,
    dueTotal,
    lastPracticed,
    perOpening,
  };
}

export type NextStepTab = 'learn' | 'practice' | 'responses' | 'quiz' | 'review';

export interface NextStep {
  tab: NextStepTab;
  label: string;
  title: string;
}

/** The most useful next activity for one opening, based on the saved progress. */
export function nextStepFor(opening: Opening, p: OpeningProgress): NextStep {
  if (!p.lessonDone) {
    return { tab: 'learn', label: isLearned(p) ? 'Continue lesson' : 'Start lesson', title: 'Learn the main line' };
  }
  if (p.practiceRuns === 0) {
    return { tab: 'practice', label: 'Practice', title: 'Play the moves yourself' };
  }
  if (p.responsesDone.length < opening.variations.length) {
    return {
      tab: 'responses',
      label: 'Train responses',
      title: `Meet the deviations (${p.responsesDone.length}/${opening.variations.length} branches done)`,
    };
  }
  if (p.quizAnswered === 0) {
    return { tab: 'quiz', label: 'Take the quiz', title: 'Test the ideas on the board' };
  }
  return { tab: 'review', label: 'Review from memory', title: 'Recall the opening moves without help' };
}

export function masterySlug(level: MasteryLevel): string {
  return level.toLowerCase().replace(/\s+/g, '-');
}

export function formatDate(ts: number | null): string {
  if (!ts) return 'Not yet';
  try {
    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(ts));
  } catch {
    return new Date(ts).toLocaleDateString();
  }
}

export function formatPercent(value: number | null): string {
  if (value === null) return '—';
  return `${Math.round(value * 100)}%`;
}
