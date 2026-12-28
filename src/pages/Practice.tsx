import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { Opening, Side } from '../types';
import { START_FEN, sideAtPly, verboseHistory } from '../lib/chess';
import { recordMoveAttempt, recordPracticeRun, useBoardPrefs, useOpeningProgress } from '../lib/storage';
import ChessBoard, { type BoardArrow } from '../components/ChessBoard';
import { BoardToggles, MoveList } from '../components/ui';

interface Feedback {
  kind: 'correct' | 'opponent' | 'info';
  san?: string;
  title: string;
  text: string;
  purpose?: string;
}

const LEVEL_LABEL: Record<number, string> = { 1: 'Guided', 2: 'Light hints', 3: 'Test mode' };
const LEVEL_DESC: Record<number, string> = {
  1: 'The correct move is shown with a clue. Finish a clean run to reduce the help.',
  2: 'No clue at first. Press Hint for the idea. Finish a clean run to remove hints.',
  3: 'No hints before you move. Press Hint only to see which piece can move.',
};

export default function Practice({ opening, navigate }: { opening: Opening; navigate: (p: string) => void }) {
  const sans = useMemo(() => opening.mainLine.map((m) => m.san), [opening]);
  const total = sans.length;
  const progress = useOpeningProgress(opening.id);
  const prefs = useBoardPrefs();
  const helpLevel = Math.min(3, 1 + progress.practiceClean);

  const [practiceSide, setPracticeSide] = useState<Side>(opening.side);
  const [ply, setPly] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [wrong, setWrong] = useState<{ san: string; from: string; to: string } | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [done, setDone] = useState(false);
  const recordedRef = useRef(false);

  const history = useMemo(() => verboseHistory(sans.slice(0, ply)), [sans, ply]);
  const fen = history.length ? history[history.length - 1].after : START_FEN;
  const lastMove = history.length ? { from: history[history.length - 1].from, to: history[history.length - 1].to } : null;

  const expectedIndex = ply;
  const expected = expectedIndex < total ? opening.mainLine[expectedIndex] : null;
  const isUserTurn = expectedIndex < total && sideAtPly(expectedIndex) === practiceSide;

  const expectedMove = useMemo(() => {
    if (!expected) return null;
    try {
      const chess = new Chess(fen);
      const mv = chess.move(expected.san);
      return { from: mv.from as string, to: mv.to as string, san: mv.san, flags: mv.flags };
    } catch {
      return null;
    }
  }, [expected, fen]);

  const resetRun = useCallback(() => {
    recordedRef.current = false;
    setPly(0);
    setMistakes(0);
    setWrong(null);
    setFeedback(null);
    setHintOpen(false);
    setDone(false);
  }, []);

  // reset when the opening or side changes
  useEffect(() => {
    resetRun();
  }, [opening.id, practiceSide, resetRun]);

  // opponent moves play automatically
  useEffect(() => {
    if (done || ply >= total) return;
    if (sideAtPly(ply) === practiceSide) return;
    const note = opening.mainLine[ply];
    const t = window.setTimeout(() => {
      setPly((p) => p + 1);
      setFeedback({ kind: 'opponent', san: note.san, title: `Opponent plays ${note.san}`, text: note.why, purpose: note.purpose });
      setWrong(null);
      setHintOpen(false);
    }, ply === 0 ? 500 : 900);
    return () => window.clearTimeout(t);
  }, [ply, total, practiceSide, opening, done]);

  // completion
  useEffect(() => {
    if (ply >= total && !recordedRef.current) {
      recordedRef.current = true;
      setDone(true);
      const clean = mistakes === 0;
      recordPracticeRun(opening.id, clean);
    }
  }, [ply, total, mistakes, opening.id]);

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
      setHintOpen(false);
      setFeedback({ kind: 'correct', san, title: `Correct: ${san}`, text: expected.why, purpose: expected.purpose });
      setPly((p) => p + 1);
    } else {
      recordMoveAttempt(opening.id, false);
      setMistakes((n) => n + 1);
      setWrong({ san, from: m.from, to: m.to });
      setFeedback(null);
    }
  }

  /** Take back the last move (pair) so the user can try again from an earlier position. */
  function undo() {
    if (done) return;
    let k = Math.min(ply, total) - 1;
    while (k >= 0 && sideAtPly(k) !== practiceSide) k--;
    setHintOpen(false);
    setFeedback(null);
    if (k < 0) {
      setWrong(null);
      return;
    }
    setPly(k);
    setWrong(null);
  }

  /** Play the correct move for the user after a wrong attempt. The wrong try is already counted; the solution is not a correct move. */
  function showSolution() {
    if (!expected || !expectedMove || done) return;
    setMistakes((n) => n + 1);
    setWrong(null);
    setHintOpen(false);
    setFeedback({
      kind: 'info',
      san: expected.san,
      title: `Solution: ${expected.san}`,
      text: expected.why,
      purpose: expected.purpose,
    });
    setPly((p) => p + 1);
  }

  const wrongHint = wrong && expectedMove ? { from: expectedMove.from, to: expectedMove.to } : null;

  let hint = null as { from?: string; to?: string } | null;
  if (isUserTurn && expectedMove && prefs.hints) {
    if (wrong) hint = wrongHint;
    else if (helpLevel === 1) hint = { from: expectedMove.from, to: expectedMove.to };
    else if (helpLevel === 3 && hintOpen) hint = { from: expectedMove.from };
  }

  const showGuidedClue = isUserTurn && !wrong && helpLevel === 1 && expected;
  const guideText = expected ? expected.purpose ?? expected.why : '';

  const arrows: BoardArrow[] = [];
  if (prefs.arrows) {
    if (wrong && expectedMove) {
      arrows.push({ from: wrong.from, to: wrong.to, tone: 'bad' });
      arrows.push({ from: expectedMove.from, to: expectedMove.to, tone: 'good' });
    } else if (lastMove) {
      arrows.push({ from: lastMove.from, to: lastMove.to, tone: 'good' });
      if (isUserTurn && !wrong && helpLevel === 1 && expectedMove) {
        arrows.push({ from: expectedMove.from, to: expectedMove.to, tone: 'idea' });
      }
    } else if (isUserTurn && !wrong && helpLevel === 1 && expectedMove) {
      // Position 1: show the first move as a gold idea arrow, in line with the guided clue.
      arrows.push({ from: expectedMove.from, to: expectedMove.to, tone: 'idea' });
    }
  }
  const showUndo = ply > 0 || wrong !== null;
  const undoDisabled = done || (!showUndo && feedback === null);

  return (
    <div className="tab-body">
      <div className="lesson-grid">
        <div className="board-col">
          <div className="board-card">
            <ChessBoard
              fen={fen}
              orientation={practiceSide}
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
            <span className="muted small">Practice as</span>
            <div className="segmented small">
              <button className={`seg ${practiceSide === 'white' ? 'active' : ''}`} onClick={() => setPracticeSide('white')}>
                White
              </button>
              <button className={`seg ${practiceSide === 'black' ? 'active' : ''}`} onClick={() => setPracticeSide('black')}>
                Black
              </button>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={undo} disabled={undoDisabled}>
              Undo
            </button>
            <button className="btn btn-ghost btn-sm" onClick={resetRun}>
              Restart run
            </button>
          </div>
          <div className="board-toolbar">
            <BoardToggles />
            {prefs.arrows && wrong && expectedMove && (
              <span className="arrow-legend small muted">
                <i className="legend-arrow bad" /> your move
                <i className="legend-arrow good" /> correct move
              </span>
            )}
          </div>
          <div className="progress-line">
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${total ? (Math.min(ply, total) / total) * 100 : 0}%` }} />
            </div>
            <span className="muted small">
              {Math.min(ply, total)} / {total} plies
            </span>
          </div>
        </div>

        <div className="panel-col">
          <div className="card practice-status">
            <div className="status-top">
              <span className={`turn-badge ${isUserTurn ? 'you' : 'them'}`}>
                {done ? 'Session complete' : isUserTurn ? 'Your move' : 'Opponent is playing…'}
              </span>
              <span className="muted small">Mistakes this run: {mistakes}</span>
            </div>

            {!done && isUserTurn && !wrong && (
              <div className="prompt">
                <h3>Find the next move</h3>
                <p className="muted">
                  Move {Math.floor(expectedIndex / 2) + 1} for {practiceSide === 'white' ? 'White' : 'Black'}. Play the move you
                  believe is right on the board.
                </p>
              </div>
            )}

            {!done && !isUserTurn && (
              <div className="prompt">
                <h3>Watch your opponent</h3>
                <p className="muted">The {practiceSide === 'white' ? 'Black' : 'White'} move is played for you. Look at the idea before your next move.</p>
              </div>
            )}

            {showGuidedClue && (
              <div className="clue-box">
                <span className="label">Clue</span>
                <p>{guideText}</p>
                <span className="muted small">
                  {prefs.hints || prefs.arrows
                    ? 'The highlighted piece and square show the move. Turn arrows and visual hints on or off below the board.'
                    : 'Arrows and visual hints are off. Turn them on below the board if you want to see the move.'}
                </span>
              </div>
            )}

            {isUserTurn && helpLevel === 3 && hintOpen && !wrong && (
              <div className="clue-box">
                <span className="label">Small hint</span>
                <p>The highlighted piece is the one to move.</p>
              </div>
            )}

            {isUserTurn && !wrong && (
              <div className="hint-row">
                {helpLevel === 2 && (
                  <button className="btn btn-ghost btn-sm" onClick={() => setHintOpen(true)} disabled={hintOpen}>
                    Hint: show the idea
                  </button>
                )}
                {helpLevel === 3 && (
                  <button className="btn btn-ghost btn-sm" onClick={() => setHintOpen(true)} disabled={hintOpen}>
                    Hint: which piece?
                  </button>
                )}
              </div>
            )}

            {wrong && expected && expectedMove && (
              <div className="feedback wrong-feedback">
                <div className="feedback-head">
                  <span className="fb-icon">✗</span>
                  <strong>Not quite: you played {wrong.san}</strong>
                </div>
                <p>
                  {wrong.san} is legal, but it is not the main idea in this position. It does not do the job this move needs to do:
                </p>
                <div className="answer-box">
                  <div className="answer-line">
                    The correct move is <span className="move-san small">{expected.san}</span>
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
                <p className="muted small">The correct move is highlighted on the board. Take another look, then try again, or view the solution.</p>
                <div className="feedback-actions">
                  <button className="btn btn-primary" onClick={() => { setWrong(null); setHintOpen(false); }}>
                    Try again
                  </button>
                  <button className="btn btn-ghost" onClick={showSolution}>
                    Show solution
                  </button>
                </div>
              </div>
            )}

            {feedback && !wrong && (
              <div className={`feedback ${feedback.kind === 'correct' ? 'correct-feedback' : 'info-feedback'}`}>
                <div className="feedback-head">
                  <span className="fb-icon">{feedback.kind === 'correct' ? '✓' : '●'}</span>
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
                <span className="done-mark">{mistakes === 0 ? 'Clean run' : 'Complete'}</span>
                <h3>{mistakes === 0 ? 'Clean run' : 'Practice complete'}</h3>
                <p>
                  You played all {total} plies as {practiceSide === 'white' ? 'White' : 'Black'} with {mistakes}{' '}
                  mistake{mistakes === 1 ? '' : 's'}.
                </p>
                {mistakes === 0 && helpLevel < 3 && (
                  <p className="muted">Hints are now reduced for your next run: level {Math.max(1, helpLevel + 1)} ({LEVEL_LABEL[Math.min(3, helpLevel + 1)]}).</p>
                )}
                <div className="done-actions">
                  <button className="btn btn-primary" onClick={resetRun}>
                    Practice again
                  </button>
                  <button className="btn btn-ghost" onClick={() => navigate(`/opening/${opening.id}/responses`)}>
                    Train opponent responses
                  </button>
                  <button className="btn btn-ghost" onClick={() => navigate(`/opening/${opening.id}/review`)}>
                    Review from memory
                  </button>
                  <button className="btn btn-ghost" onClick={() => navigate(`/opening/${opening.id}/quiz`)}>
                    Board quiz
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="card hint-level-card">
            <div className="card-head">
              <span className="label">Hint level</span>
              <span className="muted small">Clean runs reduce the help automatically</span>
            </div>
            <div className="levels">
              {[1, 2, 3].map((l) => (
                <div className={`level ${helpLevel === l ? 'active' : helpLevel > l ? 'passed' : ''}`} key={l}>
                  <span className="level-dot">{helpLevel > l ? '✓' : l}</span>
                  <div>
                    <strong>{LEVEL_LABEL[l]}</strong>
                    <span className="muted small">{LEVEL_DESC[l]}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="level-stats">
              <span className="pill subtle">Clean runs: {progress.practiceClean}</span>
              <span className="pill subtle">Total runs: {progress.practiceRuns}</span>
            </div>
          </div>

          <div className="card notation-card">
            <div className="card-head">
              <span className="label">Moves so far</span>
              <span className="muted small">{practiceSide === 'white' ? 'White' : 'Black'} to practise</span>
            </div>
            <MoveList sans={sans.slice(0, Math.min(ply, total))} current={Math.min(ply, total) - 1} />
          </div>
        </div>
      </div>
    </div>
  );
}
