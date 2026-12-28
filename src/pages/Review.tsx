import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { openings } from '../data';
import type { Opening } from '../types';
import { buildReviewQueue, findMoveSquares, learnedIds, reviewPositionsFor, type ReviewPosition } from '../lib/review';
import { emptyOpeningProgress, recordReviewAnswer, useBoardPrefs, useProgress } from '../lib/storage';
import { formatPercent, masteryInfo } from '../lib/mastery';
import ChessBoard, { type BoardArrow } from '../components/ChessBoard';
import { BoardToggles, MasteryBadge, SideBadge } from '../components/ui';

interface SessionResult {
  position: ReviewPosition;
  correct: boolean;
  givenSan: string | null;
}

function sideName(side: 'white' | 'black') {
  return side === 'white' ? 'White' : 'Black';
}

/* ------------------------------------------------------------------ */
/* Route entry: /review (overview) and /opening/:id/review (session)   */
/* ------------------------------------------------------------------ */

export default function Review({
  opening,
  navigate,
  autoStartAll = false,
}: {
  opening?: Opening;
  navigate: (p: string) => void;
  autoStartAll?: boolean;
}) {
  if (opening) {
    return (
      <div className="tab-body review-tab">
        <ReviewSession key={opening.id} openingIds={[opening.id]} opening={opening} navigate={navigate} title={opening.name} />
      </div>
    );
  }
  return <ReviewHub navigate={navigate} autoStartAll={autoStartAll} />;
}

/* ------------------------------------------------------------------ */
/* Hub                                                                 */
/* ------------------------------------------------------------------ */

function ReviewHub({ navigate, autoStartAll }: { navigate: (p: string) => void; autoStartAll: boolean }) {
  const state = useProgress();
  const learned = learnedIds();
  const [sessionIds, setSessionIds] = useState<string[] | null>(autoStartAll && learned.length > 0 ? learned : null);
  const now = Date.now();

  // Auto-start once when the hub opens from the homepage "Start review" button,
  // even when the hub was already mounted on the plain /review route.
  const autoHandled = useRef(sessionIds !== null);
  const learnedKey = learned.join(',');
  useEffect(() => {
    if (autoHandled.current) return;
    if (autoStartAll && learned.length > 0) {
      autoHandled.current = true;
      setSessionIds(learned);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStartAll, learnedKey]);

  // Going to plain #/review (for example with the top-bar Review link) shows the overview again.
  useEffect(() => {
    if (!autoStartAll) {
      setSessionIds(null);
      autoHandled.current = false;
    }
  }, [autoStartAll]);

  if (sessionIds) {
    return (
      <div className="page review-page">
        <div className="review-back-row">
          <button className="btn btn-ghost btn-sm" onClick={() => setSessionIds(null)}>
            ← Review overview
          </button>
        </div>
        <ReviewSession
          openingIds={sessionIds}
          navigate={navigate}
          onExit={() => setSessionIds(null)}
          title={sessionIds.length === 1 ? openings.find((o) => o.id === sessionIds[0])?.name : 'All learned openings'}
        />
      </div>
    );
  }

  return (
    <div className="page review-page">
      <div className="section-head">
        <span className="eyebrow">Review from memory</span>
        <h2>Do you remember the moves?</h2>
        <p className="muted">
          Review shows real positions from the openings you have learned and asks you to play the next move on the board. No move
          list, no clue. Wrong positions come back more often until you know them.
        </p>
      </div>

      <section className="review-start card">
        <div>
          <h3>Review all learned openings</h3>
          <p className="muted">
            {learned.length === 0
              ? 'No opening is learned yet. Open a lesson first; after that your openings appear here for review.'
              : `A mixed set of positions from ${learned.length} learned opening${learned.length > 1 ? 's' : ''}, starting with the ones you know least well.`}
          </p>
          {learned.length > 0 && (
            <div className="review-due-row">
              {openings
                .filter((o) => learned.includes(o.id))
                .map((o) => {
                  const info = masteryInfo(o, state.openings[o.id] ?? emptyOpeningProgress(), now);
                  return (
                    <span className="review-due-item" key={o.id}>
                      <span>{o.name}</span>
                      <span className="muted small">{info.positionsDue} due</span>
                    </span>
                  );
                })}
            </div>
          )}
        </div>
        <button className="btn btn-primary btn-lg" disabled={learned.length === 0} onClick={() => setSessionIds(learned)}>
          Start review
        </button>
      </section>

      <section className="section-block">
        <div className="section-head compact">
          <h2>Review one opening</h2>
          <p className="muted">Use the positions of a single opening. Good when you want to train one line before a game.</p>
        </div>
        <div className="review-opening-list">
          {openings.map((o) => {
            const p = state.openings[o.id] ?? emptyOpeningProgress();
            const info = masteryInfo(o, p, now);
            const positions = reviewPositionsFor(o).length;
            return (
              <div className="review-opening-row" key={o.id}>
                <div className="review-opening-main">
                  <div className="card-top">
                    <SideBadge side={o.side} />
                    <span className="pill subtle">{o.vsLabel}</span>
                  </div>
                  <h3>{o.name}</h3>
                  <p className="muted small">
                    {info.positionsDue} of {positions} positions due · {info.positionsSeen} recalled
                    {info.reviewAccuracy !== null ? ` · ${formatPercent(info.reviewAccuracy)} correct` : ''}
                  </p>
                </div>
                <div className="review-opening-side">
                  <MasteryBadge level={info.level} score={info.score} />
                  <button className="btn btn-ghost" onClick={() => setSessionIds([o.id])}>
                    Review
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="how review-how">
        <h2>How review works</h2>
        <ol>
          <li>
            <strong>Play from memory.</strong> Move the piece on the board, then check your move. The move list stays hidden until
            you answer.
          </li>
          <li>
            <strong>Learn from a miss.</strong> A wrong move is shown in red and the move the opening calls for in green, with the
            reason behind it.
          </li>
          <li>
            <strong>Repeat what is weak.</strong> A wrong position comes back at the end of the session and more often in later
            sessions. Correct positions wait 1, 3, 7 and then 21 days.
          </li>
        </ol>
      </section>

      <div className="review-footer-link">
        <button className="btn btn-ghost" onClick={() => navigate('/')}>
          ← Back to the library
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Session: one opening or all learned openings                        */
/* ------------------------------------------------------------------ */

function ReviewSession({
  openingIds,
  opening,
  navigate,
  onExit,
  title,
}: {
  openingIds: string[];
  opening?: Opening;
  navigate: (p: string) => void;
  onExit?: () => void;
  title?: string;
}) {
  useProgress();
  const prefs = useBoardPrefs();
  const [queue, setQueue] = useState<ReviewPosition[]>(() => buildReviewQueue(openingIds));
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<SessionResult[]>([]);
  const [phase, setPhase] = useState<'answering' | 'correct' | 'wrong'>('answering');
  const [pending, setPending] = useState<{ from: string; to: string; san: string; fen: string } | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [requeued, setRequeued] = useState<string[]>([]);

  const finished = index >= queue.length;
  const pos = finished ? null : queue[index];
  const positionOpening = pos ? openings.find((o) => o.id === pos.openingId) : undefined;

  const correctSquares = useMemo(() => (pos ? findMoveSquares(pos.fen, pos.answerSan) : null), [pos]);

  function restart() {
    setQueue(buildReviewQueue(openingIds));
    setIndex(0);
    setResults([]);
    setPhase('answering');
    setPending(null);
    setHintOpen(false);
    setRequeued([]);
  }

  function onBoardMove(m: { from: string; to: string; promotion?: string }) {
    if (!pos || phase !== 'answering' || pending) return;
    try {
      const chess = new Chess(pos.fen);
      const mv = chess.move({ from: m.from, to: m.to, promotion: m.promotion });
      setPending({ from: mv.from, to: mv.to, san: mv.san, fen: chess.fen() });
      setHintOpen(false);
    } catch {
      // illegal move: ignore
    }
  }

  function checkAnswer() {
    if (!pos || !pending || phase !== 'answering') return;
    const correct = pending.san === pos.answerSan;
    recordReviewAnswer(pos.openingId, pos.key, correct);
    setResults((r) => [...r, { position: pos, correct, givenSan: pending.san }]);
    setPhase(correct ? 'correct' : 'wrong');
    if (!correct && !requeued.includes(pos.key)) {
      setRequeued((keys) => [...keys, pos.key]);
      setQueue((q) => [...q, pos]);
    }
  }

  function nextPosition() {
    setIndex((i) => i + 1);
    setPending(null);
    setHintOpen(false);
    setPhase('answering');
  }

  if (finished || !pos) {
    return (
      <ReviewSummary
        results={results}
        openingIds={openingIds}
        opening={opening}
        navigate={navigate}
        onExit={onExit}
        title={title}
        onRestart={restart}
      />
    );
  }

  const correctCount = results.filter((r) => r.correct).length;
  const last = index + 1 >= queue.length;
  const arrows: BoardArrow[] = [];
  let boardFen = pos.fen;
  let lastMove: { from: string; to: string } | null = null;
  if (phase === 'answering' && pending) {
    boardFen = pending.fen;
    lastMove = { from: pending.from, to: pending.to };
    if (prefs.arrows) arrows.push({ from: pending.from, to: pending.to, tone: 'alt' });
  } else if (phase === 'correct' && pending) {
    boardFen = pending.fen;
    lastMove = { from: pending.from, to: pending.to };
    if (prefs.arrows) arrows.push({ from: pending.from, to: pending.to, tone: 'good' });
  } else if (phase === 'wrong' && correctSquares) {
    boardFen = pos.fen;
    lastMove = correctSquares;
    if (prefs.arrows) {
      if (pending && pending.san !== pos.answerSan) arrows.push({ from: pending.from, to: pending.to, tone: 'bad' });
      arrows.push({ from: correctSquares.from, to: correctSquares.to, tone: 'good' });
    }
  }
  const hint = phase === 'answering' && hintOpen && prefs.hints && correctSquares ? { from: correctSquares.from } : null;
  const shownMoves = [...pos.movesBefore, pos.answerSan];

  return (
    <div className="review-session">
      <div className="review-head">
        <div>
          <span className="label review-label">Review from memory{title ? ` · ${title}` : ''}</span>
          <h2 className="review-opening-name">{pos.openingName}</h2>
        </div>
        <div className="review-meta">
          <span className="pill subtle">
            Position {index + 1} of {queue.length}
          </span>
          <span className="pill subtle">Correct: {correctCount}</span>
        </div>
      </div>
      <div className="progress-line">
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${(index / queue.length) * 100}%` }} />
        </div>
        <span className="muted small">
          {index} / {queue.length}
        </span>
      </div>

      <div className="lesson-grid review-grid">
        <div className="board-col">
          <div className="board-card">
            <ChessBoard
              fen={boardFen}
              orientation={pos.openingSide}
              interactive={phase === 'answering' && !pending}
              onMove={onBoardMove}
              lastMove={lastMove}
              arrows={arrows}
              hint={hint}
              showThreats={prefs.hints && phase === 'answering'}
            />
          </div>
          <div className="board-toolbar">
            <BoardToggles />
            {prefs.arrows && phase !== 'answering' && (
              <span className="arrow-legend small muted">
                {phase === 'wrong' ? (
                  <>
                    <i className="legend-arrow good" /> correct move
                    <i className="legend-arrow bad" /> your move
                  </>
                ) : (
                  <>
                    <i className="legend-arrow good" /> the move you played
                  </>
                )}
              </span>
            )}
          </div>
        </div>

        <div className="panel-col">
          <div className="card practice-status review-card">
            <div className="status-top">
              <span className={`turn-badge ${phase === 'wrong' ? 'them' : 'you'}`}>
                {phase === 'correct' ? 'Correct' : phase === 'wrong' ? 'Not this time' : 'Your move'}
              </span>
              <span className="review-side muted small">
                <SideBadge side={pos.openingSide} />
                <span>Move {pos.moveNumber}</span>
              </span>
            </div>

            {phase === 'answering' && (
              <>
                <div className="prompt">
                  <h3>Play the next move from memory</h3>
                  <p className="muted">
                    You play {sideName(pos.openingSide)}. Move a piece on the board, then check your move. The move list stays
                    hidden until you answer.
                  </p>
                </div>

                {hintOpen && (
                  <div className="clue-box">
                    <span className="label">Hint</span>
                    <p>{pos.purpose ?? pos.why}</p>
                    <p className="muted small">
                      {prefs.hints
                        ? 'The piece to move is highlighted on the board. The target square is not shown.'
                        : 'Visual hints are off. Turn them on below the board to highlight the piece.'}
                    </p>
                  </div>
                )}

                <div className="review-controls">
                  <button className="btn btn-primary" onClick={checkAnswer} disabled={!pending}>
                    Check move
                  </button>
                  <button
                    className="btn btn-ghost"
                    onClick={() => {
                      setPending(null);
                      setHintOpen(false);
                    }}
                    disabled={!pending}
                  >
                    Undo
                  </button>
                  <button className="btn btn-ghost" onClick={() => setHintOpen((v) => !v)}>
                    {hintOpen ? 'Hide hint' : 'Show hint'}
                  </button>
                </div>
              </>
            )}

            {phase === 'correct' && pending && positionOpening && (
              <div className="feedback correct-feedback">
                <div className="feedback-head">
                  <span className="fb-icon">✓</span>
                  <strong>Correct: {pos.answerSan}</strong>
                </div>
                <p>{pos.why}</p>
                {pos.purpose && (
                  <p>
                    <strong>Purpose:</strong> {pos.purpose}
                  </p>
                )}
                <p className="muted small">
                  {last ? 'This is the last position in the set.' : 'This position is scheduled further into the future.'}
                </p>
                <button className="btn btn-primary" onClick={nextPosition}>
                  {last ? 'See results →' : 'Next position →'}
                </button>
              </div>
            )}

            {phase === 'wrong' && pending && correctSquares && (
              <div className="feedback wrong-feedback">
                <div className="feedback-head">
                  <span className="fb-icon">✗</span>
                  <strong>Not quite: you played {pending.san}</strong>
                </div>
                <p>{pending.san} is a legal move, but it is not the next move of the {pos.openingName} line here.</p>
                <div className="answer-box">
                  <div className="answer-line">
                    The correct move is <span className="move-san small">{pos.answerSan}</span>
                  </div>
                  <p>
                    <strong>Why:</strong> {pos.why}
                  </p>
                  {pos.purpose && (
                    <p>
                      <strong>Purpose:</strong> {pos.purpose}
                    </p>
                  )}
                </div>
                <p className="muted small">
                  The correct move is shown with a green arrow on the board. This position will come back at the end of the session.
                </p>
                <button className="btn btn-primary" onClick={nextPosition}>
                  {last ? 'See results →' : 'Next position →'}
                </button>
              </div>
            )}
          </div>

          {phase !== 'answering' && (
            <div className="card notation-card">
              <div className="card-head">
                <span className="label">Line so far</span>
                <span className="muted small">Shown after you answer</span>
              </div>
              <div className="review-line">
                {shownMoves.map((san, i) => (
                  <span className={`review-line-move ${i === shownMoves.length - 1 ? 'is-answer' : ''}`} key={i}>
                    {i % 2 === 0 && <span className="mvnum">{i / 2 + 1}.</span>}
                    <span className="mv">{san}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Summary                                                             */
/* ------------------------------------------------------------------ */

function ReviewSummary({
  results,
  openingIds,
  opening,
  navigate,
  onExit,
  title,
  onRestart,
}: {
  results: SessionResult[];
  openingIds: string[];
  opening?: Opening;
  navigate: (p: string) => void;
  onExit?: () => void;
  title?: string;
  onRestart: () => void;
}) {
  const state = useProgress();
  const now = Date.now();

  const uniqueKeys: string[] = [];
  const firstResult = new Map<string, SessionResult>();
  const missed = new Map<string, { result: SessionResult; attempts: number; fixed: boolean }>();
  const attemptsByKey = new Map<string, number>();
  const lastByKey = new Map<string, boolean>();
  for (const r of results) {
    if (!firstResult.has(r.position.key)) {
      firstResult.set(r.position.key, r);
      uniqueKeys.push(r.position.key);
    }
    attemptsByKey.set(r.position.key, (attemptsByKey.get(r.position.key) ?? 0) + 1);
    lastByKey.set(r.position.key, r.correct);
    if (!r.correct && !missed.has(r.position.key)) {
      missed.set(r.position.key, { result: r, attempts: 0, fixed: false });
    }
  }
  for (const [key, entry] of missed) {
    entry.attempts = attemptsByKey.get(key) ?? 0;
    entry.fixed = lastByKey.get(key) === true;
  }
  const total = uniqueKeys.length;
  const firstTryCorrect = uniqueKeys.filter((k) => firstResult.get(k)?.correct).length;
  const pct = total ? Math.round((firstTryCorrect / total) * 100) : 0;
  const missedList = Array.from(missed.values());

  const perOpening = openingIds
    .map((id) => openings.find((o) => o.id === id))
    .filter((o): o is Opening => Boolean(o));

  return (
    <div className="tab-body review-summary">
      <div className="card result-card review-result">
        <span className="label">Review complete{title ? ` · ${title}` : ''}</span>
        <h2>
          {firstTryCorrect} of {total} correct on the first try
        </h2>
        <p className="muted">
          {total === 0
            ? 'There were no positions to review. Learn an opening first, then come back.'
            : pct === 100
              ? 'Every position recalled without help. Mastery has gone up.'
              : pct >= 60
                ? 'A solid set. The positions below are the ones to look at again.'
                : 'These positions need more practice. Open the lesson or run a short review again.'}
        </p>
        <div className="result-bar">
          <div className="progress-track big">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="result-stats">
          <span className="pill subtle">
            {total} position{total === 1 ? '' : 's'} practised
          </span>
          <span className="pill subtle">
            {results.length} answer{results.length === 1 ? '' : 's'}
          </span>
          <span className="pill subtle">{pct}% first-try accuracy</span>
        </div>

        {perOpening.length > 0 && (
          <div className="summary-mastery">
            <span className="label">Mastery now</span>
            <div className="summary-mastery-list">
              {perOpening.map((o) => {
                const info = masteryInfo(o, state.openings[o.id] ?? emptyOpeningProgress(), now);
                return (
                  <div className="summary-mastery-row" key={o.id}>
                    <span>{o.name}</span>
                    <MasteryBadge level={info.level} score={info.score} />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {missedList.length > 0 && (
          <div className="missed-block">
            <span className="label">Practice these more</span>
            <div className="missed-list">
              {missedList.map(({ result, fixed }) => (
                <div className="missed-row" key={result.position.key}>
                  <div className="missed-top">
                    <strong>{result.position.openingName}</strong>
                    <span className="move-counter">Move {result.position.moveNumber}</span>
                  </div>
                  <p>
                    Correct move: <span className="move-san small">{result.position.answerSan}</span>
                    {result.givenSan ? ` · you played ${result.givenSan}` : ''}
                    {fixed ? ' · correct on the retry' : ''}
                  </p>
                  <p className="muted small">{result.position.why}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {missedList.length === 0 && total > 0 && (
          <p className="muted small">
            Nothing to repeat. The next review is scheduled automatically: correct positions come back in 1, 3, 7 and then 21 days.
          </p>
        )}

        <div className="done-actions">
          <button className="btn btn-primary" onClick={onRestart}>
            Review again
          </button>
          {opening && (
            <>
              <button className="btn btn-ghost" onClick={() => navigate(`/opening/${opening.id}/practice`)}>
                Practise the moves
              </button>
              <button className="btn btn-ghost" onClick={() => navigate(`/opening/${opening.id}/learn`)}>
                Back to the lesson
              </button>
            </>
          )}
          {onExit && (
            <button className="btn btn-ghost" onClick={onExit}>
              Done — review overview
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
