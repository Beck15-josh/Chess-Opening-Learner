import type { Opening } from '../types';
import { italian } from './italian';
import { london } from './london';
import { openGame } from './openGame';
import { qgd } from './qgd';

/**
 * Add more openings here. Copy an existing data file, follow the Opening type,
 * and export the new object in this list. The library, practice, quiz, explorer
 * and reference pages are all generated from this data.
 */
export const openings: Opening[] = [italian, london, openGame, qgd];

export function getOpening(id: string): Opening | undefined {
  return openings.find((o) => o.id === id);
}

export function sideLabel(side: Opening['side']): string {
  return side === 'white' ? 'Playing as White' : 'Playing as Black';
}
