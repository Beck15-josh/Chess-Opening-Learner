import { useCallback, useEffect, useState } from 'react';

const KEY = 'openinglab.v1';

export interface ReviewStat {
  correct: number;
  incorrect: number;
  streak: number;
  lastSeen: number;
  due: number;
}

export interface BoardPrefs {
  arrows: boolean;
  hints: boolean;
}

export const DEFAULT_BOARD_PREFS: BoardPrefs = { arrows: true, hints: true };

export interface OpeningProgress {
  /* legacy + still used fields */
  lessonDone: boolean;
  practiceClean: number;
  practiceRuns: number;
  responsesDone: string[];
  quizBest: number;
  quizTotal: number;
  helpLevel: number | null;
  /* mastery tracking */
  lessonsCompleted: number;
  quizCorrect: number;
  quizAnswered: number;
  reviewCorrect: number;
  reviewTotal: number;
  movesCorrect: number;
  movesIncorrect: number;
  lastPracticed: number | null;
  /** Per review position (key = `${openingId}:${ply}`). */
  review: Record<string, ReviewStat>;
}

export interface ProgressState {
  openings: Record<string, OpeningProgress>;
  explorerFen?: string;
  boardPrefs?: BoardPrefs;
}

const DAY = 24 * 60 * 60 * 1000;
/** Days until a review position is due again, indexed by the correct-answer streak. */
const REVIEW_INTERVALS_DAYS = [0, 1, 3, 7, 21];

export function emptyOpeningProgress(): OpeningProgress {
  return {
    lessonDone: false,
    practiceClean: 0,
    practiceRuns: 0,
    responsesDone: [],
    quizBest: 0,
    quizTotal: 0,
    helpLevel: null,
    lessonsCompleted: 0,
    quizCorrect: 0,
    quizAnswered: 0,
    reviewCorrect: 0,
    reviewTotal: 0,
    movesCorrect: 0,
    movesIncorrect: 0,
    lastPracticed: null,
    review: {},
  };
}

/** Add defaults for fields that old saved progress does not have. */
function normalizeOpenings(raw: unknown): Record<string, OpeningProgress> {
  const out: Record<string, OpeningProgress> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [id, value] of Object.entries(raw as Record<string, Partial<OpeningProgress>>)) {
    const p = value ?? {};
    const base = emptyOpeningProgress();
    out[id] = {
      ...base,
      ...p,
      responsesDone: Array.isArray(p.responsesDone) ? p.responsesDone : base.responsesDone,
      review: p.review && typeof p.review === 'object' ? p.review : {},
    };
  }
  return out;
}

function read(): ProgressState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { openings: {} };
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      ...parsed,
      openings: normalizeOpenings(parsed.openings),
      boardPrefs: { ...DEFAULT_BOARD_PREFS, ...(parsed.boardPrefs ?? {}) },
    };
  } catch {
    return { openings: {} };
  }
}

function write(state: ProgressState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // storage may be unavailable (private mode); progress just won't persist
  }
}

let state: ProgressState = read();
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function getProgress(): ProgressState {
  return state;
}

export function getOpeningProgress(id: string): OpeningProgress {
  return state.openings[id] ?? emptyOpeningProgress();
}

export function updateOpeningProgress(id: string, patch: Partial<OpeningProgress> | ((p: OpeningProgress) => Partial<OpeningProgress>)) {
  const current = getOpeningProgress(id);
  const next = { ...current, ...(typeof patch === 'function' ? patch(current) : patch) };
  state = { ...state, openings: { ...state.openings, [id]: next } };
  write(state);
  emit();
}

export function recordLessonFinished(id: string, now = Date.now()) {
  updateOpeningProgress(id, (p) => ({
    lessonDone: true,
    lessonsCompleted: p.lessonDone ? Math.max(1, p.lessonsCompleted) : p.lessonsCompleted + 1,
    lastPracticed: now,
  }));
}

export function recordMoveAttempt(id: string, correct: boolean, now = Date.now()) {
  updateOpeningProgress(id, (p) => ({
    movesCorrect: p.movesCorrect + (correct ? 1 : 0),
    movesIncorrect: p.movesIncorrect + (correct ? 0 : 1),
    lastPracticed: now,
  }));
}

export function recordPracticeRun(id: string, clean: boolean, now = Date.now()) {
  updateOpeningProgress(id, (p) => ({
    practiceRuns: p.practiceRuns + 1,
    practiceClean: clean ? Math.min(3, p.practiceClean + 1) : p.practiceClean,
    lastPracticed: now,
  }));
}

export function recordQuizAnswer(id: string, cleanFirstTry: boolean, now = Date.now()) {
  updateOpeningProgress(id, (p) => ({
    quizAnswered: p.quizAnswered + 1,
    quizCorrect: p.quizCorrect + (cleanFirstTry ? 1 : 0),
    lastPracticed: now,
  }));
}

export function recordQuizRun(id: string, best: number, total: number, now = Date.now()) {
  updateOpeningProgress(id, (p) => ({
    quizBest: Math.max(p.quizBest, best),
    quizTotal: total,
    lastPracticed: now,
  }));
}

/**
 * Save one review answer.
 * A correct answer moves the position further into the future (1, 3, 7, 21 days).
 * An incorrect answer makes the position due again at once, so it comes back sooner.
 */
export function recordReviewAnswer(id: string, positionKey: string, correct: boolean, now = Date.now()) {
  updateOpeningProgress(id, (p) => {
    const prev: ReviewStat = p.review[positionKey] ?? { correct: 0, incorrect: 0, streak: 0, lastSeen: 0, due: 0 };
    const streak = correct ? prev.streak + 1 : 0;
    const intervalDays = REVIEW_INTERVALS_DAYS[Math.min(streak, REVIEW_INTERVALS_DAYS.length - 1)];
    const nextStat: ReviewStat = {
      correct: prev.correct + (correct ? 1 : 0),
      incorrect: prev.incorrect + (correct ? 0 : 1),
      streak,
      lastSeen: now,
      due: correct ? now + intervalDays * DAY : now,
    };
    return {
      review: { ...p.review, [positionKey]: nextStat },
      reviewCorrect: p.reviewCorrect + (correct ? 1 : 0),
      reviewTotal: p.reviewTotal + 1,
      movesCorrect: p.movesCorrect + (correct ? 1 : 0),
      movesIncorrect: p.movesIncorrect + (correct ? 0 : 1),
      lastPracticed: now,
    };
  });
}

export function setBoardPrefs(patch: Partial<BoardPrefs>) {
  state = { ...state, boardPrefs: { ...DEFAULT_BOARD_PREFS, ...(state.boardPrefs ?? {}), ...patch } };
  write(state);
  emit();
}

export function useBoardPrefs(): BoardPrefs {
  useProgress();
  return state.boardPrefs ?? DEFAULT_BOARD_PREFS;
}

export function setExplorerFen(fen: string) {
  state = { ...state, explorerFen: fen };
  write(state);
}

export function useProgress(): ProgressState {
  const [, setTick] = useState(0);
  useEffect(() => {
    const listener = () => setTick((t) => t + 1);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return state;
}

export function useOpeningProgress(id: string): OpeningProgress {
  useProgress();
  return getOpeningProgress(id);
}

export function resetAllProgress() {
  state = { ...state, openings: {} };
  write(state);
  emit();
}

export function useHashRoute(): [string, (path: string) => void] {
  const get = () => window.location.hash.replace(/^#/, '') || '/';
  const [route, setRoute] = useState(get);
  useEffect(() => {
    const onChange = () => setRoute(get());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  const navigate = useCallback((path: string) => {
    if (get() === path) return;
    window.location.hash = path;
    window.scrollTo({ top: 0 });
  }, []);
  return [route, navigate];
}
