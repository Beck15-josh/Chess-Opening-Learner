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

export interface QuizQuestion {
  id: string;
  kind: 'Best move' | 'Why this move' | 'Development' | 'Threat' | 'Strategy' | 'Variation' | 'Response';
  moves?: string[];
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface ExamplePosition {
  title: string;
  moves: string[];
  note: string;
}

export interface Opening {
  id: string;
  name: string;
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
