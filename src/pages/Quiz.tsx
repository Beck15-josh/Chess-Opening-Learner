import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Opening, QuizQuestion } from '../types';
import { START_FEN, verboseHistory } from '../lib/chess';
import { recordMoveAttempt, recordQuizAnswer, recordQuizRun, useBoardPrefs, useOpeningProgress } from '../lib/storage';
import ChessBoard, { type BoardArrow } from '../components/ChessBoard';
import { BoardToggles, MoveList } from '../components/ui';

interface WrongState {
  san: string;
  from: string;
  to: string;
  why: string;
}

function Player({
  opening,
  question,
  index,
  total,
  onSolved,
  onNext,
}: {
  opening: Opening;
  question: QuizQuestion;
  index: number;
  total: number;
  onSolved: (clean: boolean) => void;
  onNext: () => void;
}) {
  const prefix = question.moves;
  const userSide = opening.side;
  const prefs = useBoardPrefs();

  const [step, setStep] = useState(0);
  const [played, setPlayed] = useState<string[]>([]);
  const [phase, setPhase] = useState<'playing' | 'replying' | 'solved'>('playing');
  const [wrong, setWrong] = useState<WrongState | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [lastResult, setLastResult] = useState<{ san: string; reply?: string; replyWhy?: string; solution?: boolean } | null>(null);
  const solvedRef = useRef(false);
  const mistakeRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  const line = question.lines[step] ?? question.lines[question.lines.length - 1];
  const isFinalStep = step === question.lines.length - 1;

  const history = useMemo(() => {
    try {
      return verboseHistory([...prefix, ...played]);
    } catch {
      return [];
    }
  }, [prefix, played]);
  const fen = history.length ? history[history.length - 1].after : START_FEN;
  const lastMove = history.length ? { from: history[history.length - 1].from, to: history[history.length - 1].to } : null;

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  // Hint highlights the piece of the main accepted move at the current step.
  const hintMove = useMemo(() => {
    if (!hintOpen || phase !== 'playing' || wrong || !prefs.hints) return null;
    try {
      const chess = new Chess(fen);
      const mv = chess.move(line.accept[0]);
      return { from: mv.from as string };
    } catch {
      return null;
    }
  }, [hintOpen, phase, wrong, fen, line, prefs.hints]);

  // The accepted move for the current position, used for the green arrow after a wrong try.
  const solutionMove = useMemo(() => {
    if (!wrong) return null;
    try {
      const chess = new Chess(fen);
      const mv = chess.move(line.accept[0]);
      return { from: mv.from as string, to: mv.to as string };
    } catch {
      return null;
    }
  }, [wrong, fen, line]);

  const arrows: BoardArrow[] = useMemo(() => {
    if (!prefs.arrows) return [];
    if (wrong) {
      const out: BoardArrow[] = [{ from: wrong.from, to: wrong.to, tone: 'bad' }];
      if (solutionMove) out.push({ from: solutionMove.from, to: solutionMove.to, tone: 'good' });
      return out;
    }
    if (lastMove) return [{ from: lastMove.from, to: lastMove.to, tone: 'good' }];
    return [];
  }, [prefs.arrows, wrong, solutionMove, lastMove]);

  function finishQuestion() {
    if (solvedRef.current) return;
    solvedRef.current = true;
    setPhase('solved');
    onSolved(!mistakeRef.current);
  }

  function acceptMove(san: string, solution: boolean) {
    // The user's accepted move counts as a correct move. A shown solution does not.
    if (!solution) recordMoveAttempt(opening.id, true);
    setWrong(null);
    setLastResult(null);
    setHintOpen(false);
    const withMove = [...played, san];
    setPlayed(withMove);

    if (line.reply) {
      setPhase('replying');
      timerRef.current = window.setTimeout(() => {
        setPlayed([...withMove, line.reply as string]);
        setStep((s) => s + 1);
        setPhase('playing');
        setLastResult({ san, reply: line.reply, replyWhy: line.replyWhy, solution });
      }, 650);
    } else {
      setLastResult({ san, solution });
      finishQuestion();
    }
  }

  function onBoardMove(m: { from: string; to: string; promotion?: string }) {
    if (phase !== 'playing') return;
    let san = '';
    try {
      const chess = new Chess(fen);
      san = chess.move({ from: m.from, to: m.to, promotion: m.promotion }).san;
    } catch {
      return;
    }
    setHintOpen(false);

    if (!line.accept.includes(san)) {
      const specific = (question.wrong ?? []).find((w) => (w.step ?? 0) === step && w.san === san);
      recordMoveAttempt(opening.id, false);
      mistakeRef.current = true;
      setWrong({
        san,
        from: m.from,
        to: m.to,
        why: specific?.why ?? 'That move is legal, but it is not the best move in this position. Look again at the pawns, the centre and the safety of both kings.',
      });
      return;
    }

    acceptMove(san, false);
  }

  /** After a wrong attempt: play the accepted move for the user. It counts as a mistake. */
  function showSolution() {
    if (phase !== 'playing') return;
    try {
      const chess = new Chess(fen);
      const mv = chess.move(line.accept[0]);
      recordMoveAttempt(opening.id, false);
      mistakeRef.current = true;
      acceptMove(mv.san, true);
    } catch {
      // ignore
    }
  }

  const interactive = phase === 'playing' && !wrong;
  const progressText =
    question.lines.length > 1 ? `Move ${Math.min(step + 1, question.lines.length)} of ${question.lines.length}` : 'Find the best move';
  const sideName = userSide === 'white' ? 'White' : 'Black';

  return (
    <>
      <div className="quiz-grid">
        <div className="board-col">
          <div className="board-card">
            <ChessBoard
              fen={fen}
              orientation={userSide}
              interactive={interactive}
              onMove={onBoardMove}
              lastMove={lastMove}
              hint={hintMove}
              wrong={wrong ? { from: wrong.from, to: wrong.to } : null}
              arrows={arrows}
              showThreats={prefs.hints && interactive}
            />
          </div>
          <div className="board-toolbar">
            <BoardToggles />
            {prefs.arrows && wrong && (
              <span className="arrow-legend small muted">
                <i className="legend-arrow bad" /> your move
                <i className="legend-arrow good" /> best move
              </span>
            )}
          </div>
          <div className="quiz-board-bar">
            <span className="pill subtle">{sideName} to move</span>
            <span className="muted small">Drag a piece, or tap a piece and then its target square.</span>
          </div>
        </div>

        <div className="panel-col">
          <div className="card quiz-card">
            <div className="quiz-card-top">
              <span className="badge kind-badge">{question.kind}</span>
              <span className="muted small">{progressText}</span>
            </div>
            <h3>{question.prompt}</h3>
            <p className="muted small">You play {sideName}. Move the pieces on the board to answer.</p>

            {wrong && (
              <div className="feedback wrong-feedback" role="alert">
                <div className="feedback-head">
                  <span className="fb-icon">×</span>
                  <strong>{wrong.san} is not the move here</strong>
                </div>
                <p>{wrong.why}</p>
                <p className="muted small">The position has not changed. Try another move, or view the solution.</p>
                <div className="feedback-actions">
                  <button className="btn btn-primary btn-sm" onClick={() => setWrong(null)}>
                    Try again
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={showSolution}>
                    Show solution
                  </button>
                </div>
              </div>
            )}

            {!wrong && phase === 'replying' && lastResult === null && (
              <div className="feedback info-feedback">
                <div className="feedback-head">
                  <span className="fb-icon">✓</span>
                  <strong>Correct.</strong>
                </div>
                <p className="muted small">Your opponent is replying…</p>
              </div>
            )}

            {!wrong && lastResult && (
              <div className={`feedback ${lastResult.solution ? 'info-feedback' : 'correct-feedback'}`}>
                <div className="feedback-head">
                  <span className="fb-icon">{lastResult.solution ? '●' : '✓'}</span>
                  <strong>
                    {lastResult.solution
                      ? `Solution: ${lastResult.san}`
                      : lastResult.reply
                        ? `Correct: ${lastResult.san}`
                        : `Solved: ${lastResult.san}`}
                  </strong>
                </div>
                {lastResult.reply && (
                  <p>
                    <strong>Opponent replies {lastResult.reply.split(' ')[0]}.</strong> {lastResult.replyWhy}
                  </p>
                )}
                {!lastResult.solution && !lastResult.reply && isFinalStep && phase === 'solved' && (
                  <p className="muted small">Solved without a wrong try.</p>
                )}
                {phase === 'solved' && (
                  <>
                    <div className="quiz-success">
                      <span className="label">Why it works</span>
                      <p>{question.success}</p>
                    </div>
                    <button className="btn btn-primary" onClick={onNext}>
                      {index + 1 >= total ? 'See results' : 'Next question →'}
                    </button>
                  </>
                )}
              </div>
            )}

            {hintOpen && !wrong && phase !== 'solved' && (
              <div className="clue-box">
                <span className="label">Hint</span>
                <p>{question.hint}</p>
                <p className="muted small">
                  {prefs.hints
                    ? 'The piece to move is highlighted on the board.'
                    : 'Visual hints are off. Turn them on below the board to highlight the piece.'}
                </p>
              </div>
            )}

            {!hintOpen && phase === 'playing' && !wrong && (
              <div className="hint-row">
                <button className="btn btn-ghost btn-sm" onClick={() => setHintOpen(true)}>
                  Show hint
                </button>
              </div>
            )}
            {hintOpen && phase !== 'solved' && !wrong && (
              <div className="hint-row">
                <button className="btn btn-ghost btn-sm" onClick={() => setHintOpen(false)}>
                  Hide hint
                </button>
              </div>
            )}
          </div>

          <div className="card notation-card">
            <div className="card-head">
              <span className="label">Moves</span>
              <span className="muted small">Position starts after move {Math.ceil(prefix.length / 2)}</span>
            </div>
            <MoveList sans={[...prefix, ...played]} current={prefix.length + played.length - 1} />
          </div>
        </div>
      </div>
    </>
  );
}

export default function Quiz({ opening, navigate }: { opening: Opening; navigate: (p: string) => void }) {
  const questions = opening.quiz;
  const progress = useOpeningProgress(opening.id);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const q = questions[index];

  function solved(clean: boolean) {
    recordQuizAnswer(opening.id, clean);
    if (clean) setScore((s) => s + 1);
  }

  function next() {
    if (index + 1 >= questions.length) {
      setFinished(true);
      recordQuizRun(opening.id, score, questions.length);
    } else {
      setIndex((n) => n + 1);
    }
  }

  function restart() {
    setIndex(0);
    setScore(0);
    setFinished(false);
  }

  if (finished) {
    const pct = Math.round((score / questions.length) * 100);
    const best = Math.max(progress.quizBest, score);
    return (
      <div className="tab-body">
        <div className="card result-card">
          <span className="label">Quiz complete</span>
          <h2>
            {score} / {questions.length} solved on the first try
          </h2>
          <p className="muted">
            {pct === 100
              ? 'Every position solved without a mistake. You know the ideas of this opening well.'
              : pct >= 60
                ? 'Good work. Review the question you found hardest in the Reference tab, then try again.'
                : 'Go back to the Lesson and the Reference tab, then try again. The ideas matter more than the score.'}
          </p>
          <div className="result-bar">
            <div className="progress-track big">
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <div className="result-stats">
            <span className="pill subtle">
              Best: {best} / {questions.length}
            </span>
            <span className="pill subtle">
              This run: {score} / {questions.length}
            </span>
          </div>
          <div className="done-actions">
            <button className="btn btn-primary" onClick={restart}>
              Try the quiz again
            </button>
            <button className="btn btn-ghost" onClick={() => navigate(`/opening/${opening.id}/review`)}>
              Review from memory
            </button>
            <button className="btn btn-ghost" onClick={() => navigate(`/opening/${opening.id}/learn`)}>
              Back to the lesson
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="tab-body">
      <div className="quiz-head">
        <div>
          <h2>Board quiz: {opening.name}</h2>
          <p className="muted">Find the move on the board. A wrong try costs nothing: read the reason and try again.</p>
        </div>
        <div className="quiz-meta">
          <span className="pill subtle">
            Question {index + 1} / {questions.length}
          </span>
          <span className="pill subtle">First-try score: {score}</span>
          {progress.quizTotal > 0 && (
            <span className="pill subtle">
              Best: {progress.quizBest}/{progress.quizTotal}
            </span>
          )}
        </div>
      </div>

      <div className="quiz-progress" aria-hidden="true">
        {questions.map((qq, i) => (
          <span key={qq.id} className={`qdot ${i === index ? 'current' : i < index ? 'done' : ''}`} />
        ))}
      </div>

      <Player key={q.id} opening={opening} question={q} index={index} total={questions.length} onSolved={solved} onNext={next} />
    </div>
  );
}
