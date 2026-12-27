import { useMemo, useState } from 'react';
import { openings } from '../data';
import type { Opening, Side } from '../types';
import { fenAfter, movesToSans } from '../lib/chess';
import { emptyOpeningProgress, useProgress } from '../lib/storage';
import ChessBoard from '../components/ChessBoard';
import { SideBadge } from '../components/ui';

function helpLabel(level: number) {
  return level <= 1 ? 'Guided' : level === 2 ? 'Light hints' : 'Test mode';
}

function OpeningCard({ opening, navigate }: { opening: Opening; navigate: (p: string) => void }) {
  const progressState = useProgress();
  const p = progressState.openings[opening.id] ?? emptyOpeningProgress();
  const practiced = p.responsesDone.length;
  const finalFen = useMemo(() => fenAfter(movesToSans(opening.mainLine)), [opening]);
  const quizPct = p.quizTotal ? Math.round((p.quizBest / p.quizTotal) * 100) : 0;
  return (
    <article className="opening-card">
      <button className="card-board" onClick={() => navigate(`/opening/${opening.id}/learn`)} aria-label={`Open ${opening.name}`}>
        <ChessBoard fen={finalFen} orientation={opening.side} interactive={false} showCoords={false} mini />
      </button>
      <div className="card-body">
        <div className="card-top">
          <SideBadge side={opening.side} />
          <span className="pill subtle">{opening.vsLabel}</span>
          <span className="pill subtle eco">{opening.eco}</span>
        </div>
        <h3>{opening.name}</h3>
        <p className="card-sub">{opening.subtitle}</p>
        <div className="progress-row">
          <span className={`chip ${p.lessonDone ? 'done' : ''}`} title="Lesson">
            {p.lessonDone ? '✓' : '○'} Lesson
          </span>
          <span className={`chip ${p.practiceClean > 0 ? 'done' : ''}`} title="Practice help level">
            {p.practiceClean > 0 ? '✓' : '○'} Practice: {helpLabel(Math.min(3, 1 + p.practiceClean))}
          </span>
          <span className={`chip ${practiced === opening.variations.length ? 'done' : ''}`}>
            {practiced === opening.variations.length ? '✓' : '○'} Responses {practiced}/{opening.variations.length}
          </span>
          <span className={`chip ${quizPct >= 80 ? 'done' : ''}`}>
            {quizPct >= 80 ? '✓' : '○'} Quiz {p.quizTotal ? `${p.quizBest}/${p.quizTotal}` : `–/${opening.quiz.length}`}
          </span>
        </div>
        <div className="card-actions">
          <button className="btn btn-primary" onClick={() => navigate(`/opening/${opening.id}/learn`)}>
            Learn
          </button>
          <button className="btn btn-ghost" onClick={() => navigate(`/opening/${opening.id}/practice`)}>
            Practice
          </button>
          <button className="btn btn-ghost" onClick={() => navigate(`/opening/${opening.id}/reference`)}>
            Reference
          </button>
        </div>
      </div>
    </article>
  );
}

export default function Library({ navigate }: { navigate: (p: string) => void }) {
  const [side, setSide] = useState<'all' | Side>('all');
  const [vs, setVs] = useState('all');

  const vsOptions = useMemo(() => {
    const map = new Map<string, string>();
    openings.forEach((o) => map.set(o.vs, o.vsLabel));
    return Array.from(map.entries());
  }, []);

  const filtered = openings.filter((o) => (side === 'all' || o.side === side) && (vs === 'all' || o.vs === vs));
  const white = filtered.filter((o) => o.side === 'white');
  const black = filtered.filter((o) => o.side === 'black');
  const totalVar = openings.reduce((n, o) => n + o.variations.length, 0);
  const totalQuiz = openings.reduce((n, o) => n + o.quiz.length, 0);

  return (
    <div className="page library">
      <section className="hero">
        <div className="hero-head">
          <span className="eyebrow">A short course in chess openings</span>
          <h1>Chess openings, move by move.</h1>
          <p>
            Four openings that cover most of what you will meet as White and as Black. Step through the main lines, play
            the moves yourself, and learn what to do when your opponent leaves the book.
          </p>
        </div>
        <div className="hero-board">
          <ChessBoard
            fen="r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 w - - 0 7"
            orientation="white"
            interactive={false}
            showCoords={false}
          />
        </div>
        <div className="hero-actions">
          <button className="btn btn-primary btn-lg" onClick={() => navigate('/opening/italian/learn')}>
            Start with the Italian Game
          </button>
          <button className="btn btn-ghost btn-lg" onClick={() => navigate('/explorer')}>
            Open the Explorer
          </button>
        </div>
        <div className="hero-stats">
          <span>
            <strong>{openings.length}</strong> openings
          </span>
          <span>
            <strong>{totalVar}</strong> branches
          </span>
          <span>
            <strong>{totalQuiz}</strong> board quizzes
          </span>
        </div>
        <p className="hero-note">Your progress is saved in this browser.</p>
      </section>

      <section className="filters">
        <div className="segmented" role="tablist" aria-label="Filter by side">
          {(['all', 'white', 'black'] as const).map((s) => (
            <button key={s} className={`seg ${side === s ? 'active' : ''}`} onClick={() => setSide(s)}>
              {s === 'all' ? 'All openings' : s === 'white' ? 'Playing as White' : 'Playing as Black'}
            </button>
          ))}
        </div>
        <label className="select-wrap">
          <span className="muted small">Opponent’s first move</span>
          <select value={vs} onChange={(e) => setVs(e.target.value)}>
            <option value="all">All</option>
            {vsOptions.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </section>

      {white.length > 0 && (
        <section className="group">
          <div className="group-head">
            <h2>
              <span className="side-dot white" /> Playing as White
            </h2>
            <span className="muted small">{white.length} opening{white.length > 1 ? 's' : ''}</span>
          </div>
          <div className="cards">
            {white.map((o) => (
              <OpeningCard key={o.id} opening={o} navigate={navigate} />
            ))}
          </div>
        </section>
      )}

      {black.length > 0 && (
        <section className="group">
          <div className="group-head">
            <h2>
              <span className="side-dot black" /> Playing as Black
            </h2>
            <span className="muted small">{black.length} opening{black.length > 1 ? 's' : ''}</span>
          </div>
          <div className="cards">
            {black.map((o) => (
              <OpeningCard key={o.id} opening={o} navigate={navigate} />
            ))}
          </div>
        </section>
      )}

      {filtered.length === 0 && (
        <div className="empty-state">
          <h3>No openings match this filter</h3>
          <p className="muted">Choose another side or opponent first move. More openings can be added to the library data at any time.</p>
        </div>
      )}

      <section className="how">
        <h2>How to use the site</h2>
        <ol>
          <li>
            <strong>Learn.</strong> Step through the main line. Each move comes with the reason behind it and the plan it
            serves.
          </li>
          <li>
            <strong>Practise.</strong> Play the moves yourself on the board. If you go wrong, you get the explanation and a
            retry. Hints get smaller as you improve.
          </li>
          <li>
            <strong>Meet the deviations.</strong> Train what to do when your opponent plays a common move, an unusual move,
            an early attack or a mistake.
          </li>
          <li>
            <strong>Explore and quiz.</strong> Try any move in the Explorer, then answer the board quizzes by playing the
            move.
          </li>
        </ol>
      </section>
    </div>
  );
}
