export type Side = 'white' | 'black';

export type BranchType = 'common' | 'unusual' | 'attack' | 'mistake' | 'defensive';

export interface MoveNote {
  san: string;
  why: string;
  purpose?: string;
}

export interface Variation {
  id: string;
  name: string;
  type: BranchType;
  intro: string;
  adaptation: string;
  moves: MoveNote[];
}

export type QuizKind =
  | 'Best move'
  | 'Development'
  | 'Center control'
  | 'Piece placement'
  | 'Castling'
  | 'King safety'
  | 'Threat'
  | 'Tactic'
  | 'Continuation';

/** One move the user must play, and the optional automatic reply from the opponent. */
export interface QuizLine {
  /** SAN moves accepted for the user. The first one is the main answer. All must be legal and equally good. */
  accept: string[];
  /** Opponent's automatic reply (SAN) after any accepted move. Omit on the final user move. */
  reply?: string;
  /** Short note shown with the opponent's reply. */
  replyWhy?: string;
}

/** Feedback for a likely wrong move. */
export interface QuizFeedback {
  /** Legal SAN move the user may try. Must not be an accepted move. */
  san: string;
  /** Why this move is worse than the solution. */
  why: string;
  /** Which user step this feedback belongs to (0-based). Defaults to the first step. */
  step?: number;
}

export interface QuizQuestion {
  id: string;
  kind: QuizKind;
  /** SAN prefix from the start position. The quiz position is the position after these moves. */
  moves: string[];
  prompt: string;
  /** One entry per user move. A single-move question has one entry. */
  lines: QuizLine[];
  /** Short idea hint, shown only when the user asks for it. */
  hint: string;
  /** Explanation of the solution and the opening principle behind it. */
  success: string;
  /** Optional feedback for likely wrong moves. */
  wrong?: QuizFeedback[];
}

export interface ExamplePosition {
  title: string;
  moves: string[];
  note: string;
}

export interface Opening {
  id: string;
  name: string;
  /** Name of the main line taught in the lesson, for example "Ruy Lopez, Closed". */
  mainLineLabel: string;
  subtitle: string;
  side: Side;
  vs: string;
  vsLabel: string;
  eco: string;
  summary: string;
  mainLine: MoveNote[];
  goals: { hero: string[]; opponent: string[] };
  beginnerMistakes: { mistake: string; fix: string }[];
  middlegamePlans: { title: string; text: string }[];
  variations: Variation[];
  quiz: QuizQuestion[];
  reference: {
    moveOrder: string;
    piecePlacement: { piece: string; squares: string; note: string }[];
    keyIdeas: string[];
    examplePositions: ExamplePosition[];
  };
}
