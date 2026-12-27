import { useCallback, useEffect, useState } from 'react';

const KEY = 'openinglab.v1';

export interface OpeningProgress {
  lessonDone: boolean;
  practiceClean: number;
  practiceRuns: number;
  responsesDone: string[];
  quizBest: number;
  quizTotal: number;
  helpLevel: number | null;
}

export interface ProgressState {
  openings: Record<string, OpeningProgress>;
  explorerFen?: string;
}

export function emptyOpeningProgress(): OpeningProgress {
  return { lessonDone: false, practiceClean: 0, practiceRuns: 0, responsesDone: [], quizBest: 0, quizTotal: 0, helpLevel: null };
}

function read(): ProgressState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { openings: {} };
    const parsed = JSON.parse(raw) as ProgressState;
    if (!parsed.openings) parsed.openings = {};
    return parsed;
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
  listeners.forEach((l) => l());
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
  state = { openings: {} };
  write(state);
  listeners.forEach((l) => l());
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
