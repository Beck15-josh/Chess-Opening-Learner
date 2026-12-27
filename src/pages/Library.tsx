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

  const saved = useProgress();
  const totalDone = openings.filter((o) => saved.openings[o.id]?.lessonDone).length;
  const totalResp = openings.reduce((n, o) => n + (saved.openings[o.id]?.responsesDone.length ?? 0), 0);
  const totalVar = openings.reduce((n, o) => n + o.variations.length, 0);

  return (
    <div className="page library">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">Interactive chess opening tutor</span>
          <h1>
            Understand openings. <span className="accent">Remember the ideas.</span>
          </h1>
          <p>
            Learn why each move is played, practice the moves yourself, and train what to do when your opponent leaves the
            main line. No ratings, no streaks — just openings.
          </p>
          <div className="hero-actions">
            <button className="btn btn-primary btn-lg" onClick={() => navigate('/opening/italian/learn')}>
              Start with the Italian Game
            </button>
            <button className="btn btn-ghost btn-lg" onClick={() => navigate('/explorer')}>
              Open the Explorer
            </button>
          </div>
          <div className="hero-stats">
            <div>
              <strong>{openings.length}</strong>
              <span>openings</span>
            </div>
            <div>
              <strong>{totalVar}</strong>
              <span>branch variations</span>
            </div>
            <div>
              <strong>{openings.reduce((n, o) => n + o.quiz.length, 0)}</strong>
              <span>quiz questions</span>
            </div>
            <div>
              <strong>
                {totalDone + totalResp}
              </strong>
              <span>things learned</span>
            </div>
          </div>
        </div>
        <div className="hero-board">
          <ChessBoard
            fen="r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 w - - 0 7"
            orientation="white"
            interactive={false}
            showCoords={false}
          />
        </div>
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

      <section className="how-grid">
        <div className="how-card">
          <span className="how-num">1</span>
          <h3>Learn the ideas</h3>
          <p>Step through every move of the main line. Each move comes with the reason behind it and the plan it serves.</p>
        </div>
        <div className="how-card">
          <span className="how-num">2</span>
          <h3>Practice on the board</h3>
          <p>Play the moves yourself against the line. Make a mistake and you get the explanation, the correct move and a retry. Hints get smaller as you improve.</p>
        </div>
        <div className="how-card">
          <span className="how-num">3</span>
          <h3>Meet the deviations</h3>
          <p>Train what to do when your opponent plays a common move, an unusual move, an early attack or a mistake.</p>
        </div>
        <div className="how-card">
          <span className="how-num">4</span>
          <h3>Explore and quiz</h3>
          <p>Use the Explorer to try any move from any position. Then solve board quizzes: you play the answer on the board and get the reason behind it.</p>
        </div>
      </section>
    </div>
  );
}
