import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Opening } from '../types';
import { START_FEN, sideAtPly, verboseHistory } from '../lib/chess';
import { recordLessonFinished, useBoardPrefs, useOpeningProgress } from '../lib/storage';
import ChessBoard, { type BoardArrow } from '../components/ChessBoard';
import { BoardToggles, InlineMoves, MoveList, TypeBadge } from '../components/ui';

export default function Learn({ opening, navigate }: { opening: Opening; navigate: (p: string) => void }) {
  const sans = useMemo(() => opening.mainLine.map((m) => m.san), [opening]);
  const total = sans.length;
  const [ply, setPly] = useState(0); // number of plies shown (0 = start position)
  const [playing, setPlaying] = useState(false);
  const progress = useOpeningProgress(opening.id);
  const prefs = useBoardPrefs();
  const recordedRef = useRef(false);

  const history = useMemo(() => verboseHistory(sans.slice(0, ply)), [sans, ply]);
  const fen = history.length ? history[history.length - 1].after : START_FEN;
  const lastMove = history.length ? { from: history[history.length - 1].from, to: history[history.length - 1].to } : null;
  const note = ply > 0 ? opening.mainLine[ply - 1] : null;
  const moveNo = Math.ceil(ply / 2);
  const mover = ply > 0 ? sideAtPly(ply - 1) : null;

  /*
   * Gold "next idea" arrow: the next main-line move for the opening side, if that
   * move is already legal in the position on the board. It is a real move from the
   * opening data, never a decorative arrow.
   */
  const nextIdea = useMemo(() => {
    if (ply >= total) return null;
    let j = ply;
    while (j < total && sideAtPly(j) !== opening.side) j++;
    if (j >= total) return null;
    try {
      // Play the opponent's planned reply (if any) first, then try the opening side's next move.
      const chess = new Chess(fen);
      for (let k = ply; k < j; k++) chess.move(opening.mainLine[k].san);
      const mv = chess.move(opening.mainLine[j].san);
      // The piece that moves must still stand on its square in the position on the board.
      const current = new Chess(fen);
      const piece = current.get(mv.from);
      const heroColor = opening.side === 'white' ? 'w' : 'b';
      if (!piece || piece.color !== heroColor) return null;
      return { from: mv.from as string, to: mv.to as string, san: mv.san };
    } catch {
      return null;
    }
  }, [fen, ply, total, opening]);

  const arrows: BoardArrow[] = useMemo(() => {
    if (!prefs.arrows) return [];
    const out: BoardArrow[] = [];
    if (lastMove) out.push({ from: lastMove.from, to: lastMove.to, tone: 'good' });
    if (nextIdea) out.push({ from: nextIdea.from, to: nextIdea.to, tone: 'idea' });
    return out;
  }, [prefs.arrows, lastMove, nextIdea]);

  useEffect(() => {
    if (ply === total && !recordedRef.current) {
      recordedRef.current = true;
      recordLessonFinished(opening.id);
    }
  }, [ply, total, opening.id]);

  useEffect(() => {
    if (!playing) return;
    if (ply >= total) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => setPly((p) => Math.min(total, p + 1)), 1700);
    return () => window.clearTimeout(t);
  }, [playing, ply, total]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setPlaying(false);
        setPly((p) => Math.min(total, p + 1));
      } else if (e.key === 'ArrowLeft') {
        setPlaying(false);
        setPly((p) => Math.max(0, p - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [total]);

  return (
    <div className="tab-body">
      <div className="lesson-grid lesson-reflow">
        <div className="board-col">
          <div className="board-card">
            <ChessBoard
              fen={fen}
              orientation={opening.side}
              lastMove={lastMove}
              arrows={arrows}
              showThreats={prefs.hints}
              interactive={false}
            />
          </div>
          <div className="board-controls lesson-controls">
            <button className="btn btn-ghost btn-start" onClick={() => { setPlaying(false); setPly(0); }} disabled={ply === 0}>
              Start
            </button>
            <button className="btn btn-ghost btn-back" onClick={() => { setPlaying(false); setPly((p) => Math.max(0, p - 1)); }} disabled={ply === 0}>
              ← Back
            </button>
            <button className="btn btn-primary btn-play" onClick={() => setPlaying((v) => !v)} disabled={ply >= total && !playing}>
              {playing ? 'Pause' : 'Play'}
            </button>
            <button className="btn btn-ghost btn-next" onClick={() => { setPlaying(false); setPly((p) => Math.min(total, p + 1)); }} disabled={ply >= total}>
              Next →
            </button>
            <button className="btn btn-ghost btn-end" onClick={() => { setPlaying(false); setPly(total); }} disabled={ply === total}>
              End
            </button>
          </div>
          <div className="board-toolbar">
            <BoardToggles />
            {prefs.arrows && (
              <span className="arrow-legend small muted">
                <i className="legend-arrow good" /> this move
                <i className="legend-arrow idea" /> next idea for {opening.side === 'white' ? 'White' : 'Black'}
              </span>
            )}
          </div>
          <div className="progress-line">
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${total ? (ply / total) * 100 : 0}%` }} />
            </div>
            <span className="muted small">
              {ply} / {total} plies
            </span>
          </div>
          <div className="side-legend">
            <span className="muted small">Board from {opening.side === 'white' ? 'White' : 'Black'}’s side.</span>
            <span className="board-keys muted small">← → keys work too</span>
          </div>
        </div>

        <div className="panel-col">
          <div className="card explain-card">
            {ply === 0 ? (
              <>
                <span className="eyebrow">Main line · {opening.mainLineLabel}</span>
                <h3>How this opening works</h3>
                <p className="muted">{opening.subtitle}</p>
                <p>
                  Press <strong>Play</strong> or <strong>Next</strong> to step through the main line. At each move you will see the
                  reason for the move and the plan behind it.
                </p>
              </>
            ) : (
              <>
                <div className="move-head">
                  <span className="move-counter">
                    Move {moveNo} · {mover === 'white' ? 'White' : 'Black'}
                  </span>
                  <span className="move-san">{note!.san}</span>
                </div>
                <div className="explain-block">
                  <span className="label">Why this move</span>
                  <p>{note!.why}</p>
                </div>
                {note!.purpose && (
                  <div className="explain-block purpose">
                    <span className="label">The plan</span>
                    <p>{note!.purpose}</p>
                  </div>
                )}
              </>
            )}
            {ply === total && (
              <div className="lesson-complete">
                <span className="tick">✓</span>
                <div>
                  <strong>Main line complete.</strong> You have seen all {total} plies of the {opening.name}.
                </div>
              </div>
            )}
          </div>

          <div className="card notation-card">
            <div className="card-head">
              <span className="label">Main line · {opening.mainLineLabel}</span>
              <span className="muted small">Click any move to jump to it</span>
            </div>
            <MoveList sans={sans} current={ply - 1} onSelect={(idx) => { setPlaying(false); setPly(idx + 1); }} />
          </div>

          <div className="card goals-card">
            <div className="goal-col">
              <span className="label">{opening.side === 'white' ? 'White' : 'Black'} (the opening player) wants</span>
              <ul>
                {opening.goals.hero.map((g, i) => (
                  <li key={i}>{g}</li>
                ))}
              </ul>
            </div>
            <div className="goal-col">
              <span className="label">{opening.side === 'white' ? 'Black' : 'White'} (the opponent) wants</span>
              <ul>
                {opening.goals.opponent.map((g, i) => (
                  <li key={i}>{g}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="cta-row">
            <button className="btn btn-primary btn-lg" onClick={() => navigate(`/opening/${opening.id}/practice`)}>
              Practice these moves
            </button>
            <button className="btn btn-ghost btn-lg" onClick={() => navigate(`/opening/${opening.id}/review`)}>
              Review from memory
            </button>
            <button className="btn btn-ghost btn-lg" onClick={() => navigate(`/opening/${opening.id}/quiz`)}>
              Board quiz
            </button>
            {progress.lessonDone && <span className="pill done-pill">✓ Lesson complete</span>}
          </div>
        </div>
      </div>

      <section className="section-block">
        <div className="section-head">
          <h2>Common opponent responses</h2>
          <p className="muted">Your opponent will not always follow the main line. Open a branch to see the idea, or train it on the board.</p>
        </div>
        <div className="variation-grid">
          {opening.variations.map((v) => (
            <article className="variation-card" key={v.id}>
              <div className="variation-top">
                <TypeBadge type={v.type} />
                <span className="muted small">{v.moves.length} plies</span>
              </div>
              <h3>{v.name}</h3>
              <p className="muted small">{v.intro}</p>
              <div className="mini-moves">
                <InlineMoves sans={v.moves.slice(0, 8).map((m) => m.san)} />
                {v.moves.length > 8 ? ' …' : ''}
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/opening/${opening.id}/responses?v=${v.id}`)}>
                Train this branch →
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="section-block two-col">
        <div className="card">
          <h2>Common beginner mistakes</h2>
          <div className="mistake-list">
            {opening.beginnerMistakes.map((m, i) => (
              <div className="mistake" key={i}>
                <div className="mistake-x">✗</div>
                <div>
                  <strong>{m.mistake}</strong>
                  <p className="muted">{m.fix}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h2>Typical middlegame plans</h2>
          <div className="plan-list">
            {opening.middlegamePlans.map((p, i) => (
              <div className="plan" key={i}>
                <span className="plan-num">{i + 1}</span>
                <div>
                  <strong>{p.title}</strong>
                  <p className="muted">{p.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
