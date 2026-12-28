import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Opening, Variation } from '../types';
import { START_FEN, deviationPly, sideAtPly, verboseHistory } from '../lib/chess';
import { recordMoveAttempt, updateOpeningProgress, useBoardPrefs, useOpeningProgress } from '../lib/storage';
import ChessBoard, { type BoardArrow } from '../components/ChessBoard';
import { BoardToggles, InlineMoves, MoveList, TypeBadge } from '../components/ui';

interface Feedback {
  kind: 'correct' | 'opponent' | 'deviation';
  title: string;
  text: string;
  purpose?: string;
}

function Trainer({ opening, variation, onPick }: { opening: Opening; variation: Variation; onPick: (id: string | null) => void }) {
  const sans = useMemo(() => variation.moves.map((m) => m.san), [variation]);
  const total = sans.length;
  const dev = useMemo(() => deviationPly(opening, variation), [opening, variation]);
  const hero = opening.side;
  const progress = useOpeningProgress(opening.id);
  const prefs = useBoardPrefs();
  const trained = progress.responsesDone.includes(variation.id);

  const [ply, setPly] = useState(0);
  const [wrong, setWrong] = useState<{ san: string; from: string; to: string } | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [done, setDone] = useState(false);
  const recordedRef = useRef(false);

  const history = useMemo(() => verboseHistory(sans.slice(0, ply)), [sans, ply]);
  const fen = history.length ? history[history.length - 1].after : START_FEN;
  const lastMove = history.length ? { from: history[history.length - 1].from, to: history[history.length - 1].to } : null;

  const expectedIndex = ply;
  const expected = expectedIndex < total ? variation.moves[expectedIndex] : null;
  const pastDeviation = expectedIndex > dev;
  const isUserTurn = expectedIndex < total && pastDeviation && sideAtPly(expectedIndex) === hero;

  const expectedMove = useMemo(() => {
    if (!expected) return null;
    try {
      const chess = new Chess(fen);
      const mv = chess.move(expected.san);
      return { from: mv.from as string, to: mv.to as string, san: mv.san };
    } catch {
      return null;
    }
  }, [expected, fen]);

  function restart() {
    recordedRef.current = false;
    setPly(0);
    setWrong(null);
    setMistakes(0);
    setFeedback(null);
    setDone(false);
  }

  // auto-play opponent moves and the main-line prefix
  useEffect(() => {
    if (done || ply >= total) return;
    if (ply > dev && sideAtPly(ply) === hero) return; // user's turn after the deviation
    const note = variation.moves[ply];
    const isDevMove = ply === dev;
    const isPrefix = ply < dev;
    const t = window.setTimeout(
      () => {
        setPly((p) => p + 1);
        setWrong(null);
        if (isDevMove) {
          setFeedback({ kind: 'deviation', title: `Opponent plays ${note.san} — a deviation!`, text: variation.intro });
        } else if (!isPrefix) {
          setFeedback({ kind: 'opponent', title: `Opponent plays ${note.san}`, text: note.why, purpose: note.purpose });
        }
      },
      isPrefix ? 260 : isDevMove ? 1000 : 850,
    );
    return () => window.clearTimeout(t);
  }, [ply, total, dev, hero, variation, done]);

  // mark complete
  useEffect(() => {
    if (ply >= total && total > 0 && !recordedRef.current) {
      recordedRef.current = true;
      setDone(true);
      updateOpeningProgress(opening.id, (p) => ({
        responsesDone: p.responsesDone.includes(variation.id) ? p.responsesDone : [...p.responsesDone, variation.id],
      }));
    }
  }, [ply, total, opening.id, variation.id]);

  function onBoardMove(m: { from: string; to: string; promotion?: string }) {
    if (!expected || !expectedMove || done) return;
    if (!isUserTurn) return;
    let san = '';
    try {
      const chess = new Chess(fen);
      san = chess.move({ from: m.from, to: m.to, promotion: m.promotion }).san;
    } catch {
      return;
    }
    if (san === expected.san) {
      recordMoveAttempt(opening.id, true);
      setWrong(null);
      setFeedback({ kind: 'correct', title: `Correct: ${san}`, text: expected.why, purpose: expected.purpose });
      setPly((p) => p + 1);
    } else {
      recordMoveAttempt(opening.id, false);
      setMistakes((n) => n + 1);
      setWrong({ san, from: m.from, to: m.to });
      setFeedback(null);
    }
  }

  /** After a wrong try, play the correct response so the user can see the idea. The wrong try is already counted. */
  function showSolution() {
    if (!expected || !expectedMove || done) return;
    setMistakes((n) => n + 1);
    setWrong(null);
    setFeedback({ kind: 'opponent', title: `Solution: ${expected.san}`, text: expected.why, purpose: expected.purpose });
    setPly((p) => p + 1);
  }

  const hint = wrong && expectedMove && prefs.hints ? { from: expectedMove.from, to: expectedMove.to } : null;
  const waitingAtDeviation = ply === dev;
  const nextVariation = opening.variations[(opening.variations.findIndex((v) => v.id === variation.id) + 1) % opening.variations.length];

  const arrows: BoardArrow[] = [];
  if (prefs.arrows) {
    if (wrong && expectedMove) {
      arrows.push({ from: wrong.from, to: wrong.to, tone: 'bad' });
      arrows.push({ from: expectedMove.from, to: expectedMove.to, tone: 'good' });
    } else if (lastMove) {
      arrows.push({ from: lastMove.from, to: lastMove.to, tone: 'good' });
    }
  }

  return (
    <div className="lesson-grid">
      <div className="board-col">
        <div className="board-card">
          <ChessBoard
            fen={fen}
            orientation={hero}
            interactive={!done && isUserTurn}
            onMove={onBoardMove}
            lastMove={lastMove}
            hint={hint}
            wrong={wrong}
            arrows={arrows}
            showThreats={prefs.hints && !done && isUserTurn && !wrong}
          />
        </div>
        <div className="practice-side">
          <button className="btn btn-ghost btn-sm" onClick={() => onPick(null)}>
            ← All branches
          </button>
          <button className="btn btn-ghost btn-sm" onClick={restart}>
            Restart branch
          </button>
        </div>
        <div className="board-toolbar">
          <BoardToggles />
          {prefs.arrows && wrong && expectedMove && (
            <span className="arrow-legend small muted">
              <i className="legend-arrow bad" /> your move
              <i className="legend-arrow good" /> best response
            </span>
          )}
        </div>
      </div>

      <div className="panel-col">
        <div className="card practice-status">
          <div className="status-top">
            <TypeBadge type={variation.type} />
            <span className="muted small">
              You train as {hero === 'white' ? 'White' : 'Black'}
              {trained ? ' · ✓ trained' : ''}
            </span>
          </div>
          <h3 className="branch-title">{variation.name}</h3>

          <div className="branch-intro">
            <span className="label">What is happening</span>
            <p>{variation.intro}</p>
          </div>
          <div className="branch-adapt">
            <span className="label">How to adapt</span>
            <p>{variation.adaptation}</p>
          </div>

          {!done && isUserTurn && !wrong && (
            <div className="prompt">
              <h3>Find the response</h3>
              <p className="muted">
                The opponent has left the main line. Play the best move for {hero === 'white' ? 'White' : 'Black'} on the board.
              </p>
            </div>
          )}
          {!done && waitingAtDeviation && (
            <div className="prompt">
              <h3>The opponent deviates…</h3>
              <p className="muted">Look at the board and get ready to answer.</p>
            </div>
          )}

          {wrong && expected && expectedMove && (
            <div className="feedback wrong-feedback">
              <div className="feedback-head">
                <span className="fb-icon">✗</span>
                <strong>Not quite: you played {wrong.san}</strong>
              </div>
              <p>{wrong.san} is legal, but it is not the best way to meet this deviation.</p>
              <div className="answer-box">
                <div className="answer-line">
                  The correct response is <span className="move-san small">{expected.san}</span>
                </div>
                <p>
                  <strong>Why:</strong> {expected.why}
                </p>
                {expected.purpose && (
                  <p>
                    <strong>Purpose:</strong> {expected.purpose}
                  </p>
                )}
              </div>
              <p className="muted small">The correct move is highlighted on the board. Try again, or view the solution.</p>
              <div className="feedback-actions">
                <button className="btn btn-primary" onClick={() => setWrong(null)}>
                  Try again
                </button>
                <button className="btn btn-ghost" onClick={showSolution}>
                  Show solution
                </button>
              </div>
            </div>
          )}

          {feedback && !wrong && (
            <div className={`feedback ${feedback.kind === 'correct' ? 'correct-feedback' : feedback.kind === 'deviation' ? 'deviation-feedback' : 'info-feedback'}`}>
              <div className="feedback-head">
                <span className="fb-icon">{feedback.kind === 'correct' ? '✓' : feedback.kind === 'deviation' ? '!' : '●'}</span>
                <strong>{feedback.title}</strong>
              </div>
              <p>{feedback.text}</p>
              {feedback.purpose && (
                <p>
                  <strong>Purpose:</strong> {feedback.purpose}
                </p>
              )}
            </div>
          )}

          {done && (
            <div className="done-box">
              <span className="done-mark">{mistakes === 0 ? 'Clean' : 'Complete'}</span>
              <h3>{mistakes === 0 ? 'Branch mastered with no mistakes' : 'Branch complete'}</h3>
              <p>
                You answered the deviation in {variation.name} with {mistakes} mistake{mistakes === 1 ? '' : 's'}. Remember the idea: {variation.adaptation}
              </p>
              <div className="done-actions">
                <button className="btn btn-primary" onClick={() => onPick(nextVariation.id)}>
                  Next branch
                </button>
                <button className="btn btn-ghost" onClick={restart}>
                  Try again
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="card notation-card">
          <div className="card-head">
            <span className="label">Variation line</span>
            <span className="muted small">
              {deviationPly(opening, variation) + 1 <= total ? `Deviation at ply ${dev + 1}` : ''}
            </span>
          </div>
          <div className="full-line">
            {done ? (
              <InlineMoves sans={sans} />
            ) : (
              <span className="muted small">The full line is shown when you finish the branch. Play the answer on the board first.</span>
            )}
          </div>
          <div className="card-head" style={{ marginTop: 12 }}>
            <span className="label">Progress</span>
            <span className="muted small">
              {Math.min(ply, total)} / {total} plies
            </span>
          </div>
          <MoveList sans={sans.slice(0, Math.min(ply, total))} current={Math.min(ply, total) - 1} />
        </div>
      </div>
    </div>
  );
}

export default function Responses({ opening, initialVariation }: { opening: Opening; initialVariation?: string }) {
  const [selected, setSelected] = useState<string | null>(
    initialVariation && opening.variations.some((v) => v.id === initialVariation) ? initialVariation : null,
  );
  const progress = useOpeningProgress(opening.id);
  const variation = opening.variations.find((v) => v.id === selected) ?? null;

  return (
    <div className="tab-body">
      <div className="section-head compact">
        <h2>Opponent response training</h2>
        <p className="muted">
          Learn what to do when the opponent leaves the main line. Each branch is a real deviation. You play the answer, and the
          app explains why it works. Trained {progress.responsesDone.length} of {opening.variations.length} branches.
        </p>
      </div>

      <div className="branch-list">
        {opening.variations.map((v) => (
          <button
            key={v.id}
            className={`branch-pill ${selected === v.id ? 'active' : ''} ${progress.responsesDone.includes(v.id) ? 'done' : ''}`}
            onClick={() => setSelected(v.id)}
          >
            <span className="branch-pill-top">
              <TypeBadge type={v.type} />
              {progress.responsesDone.includes(v.id) && <span className="tick small">✓</span>}
            </span>
            <span className="branch-pill-name">{v.name}</span>
          </button>
        ))}
      </div>

      {variation ? (
        <Trainer key={variation.id} opening={opening} variation={variation} onPick={setSelected} />
      ) : (
        <div className="empty-state">
          <h3>Pick a branch to train</h3>
          <p className="muted">
            Choose a common reply, an unusual move, an early attack, a mistake or a defensive setup above. The board plays the
            main line quickly and stops at the moment your opponent deviates.
          </p>
        </div>
      )}
    </div>
  );
}
