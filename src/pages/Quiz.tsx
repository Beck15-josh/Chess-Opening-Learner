import { useMemo, useState } from 'react';
import type { Opening } from '../types';
import { START_FEN, fenAfter, verboseHistory } from '../lib/chess';
import { updateOpeningProgress, useOpeningProgress } from '../lib/storage';
import ChessBoard from '../components/ChessBoard';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export default function Quiz({ opening }: { opening: Opening }) {
  const questions = opening.quiz;
  const progress = useOpeningProgress(opening.id);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const q = questions[index];
  const position = useMemo(() => {
    if (!q.moves || q.moves.length === 0) return null;
    const history = verboseHistory(q.moves);
    const last = history[history.length - 1];
    return {
      fen: history.length ? fenAfter(q.moves) : START_FEN,
      lastMove: last ? { from: last.from, to: last.to } : null,
    };
  }, [q]);

  function choose(i: number) {
    if (selected !== null) return;
    setSelected(i);
    if (i === q.answer) setScore((s) => s + 1);
  }

  function next() {
    if (index + 1 >= questions.length) {
      const finalScore = score;
      setFinished(true);
      updateOpeningProgress(opening.id, (p) => ({
        quizBest: Math.max(p.quizBest, finalScore),
        quizTotal: questions.length,
      }));
    } else {
      setIndex((n) => n + 1);
      setSelected(null);
    }
  }

  function restart() {
    setIndex(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
  }

  if (finished) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <div className="tab-body">
        <div className="card result-card">
          <div className="done-emoji">{pct === 100 ? '🏆' : pct >= 60 ? '👍' : '📘'}</div>
          <h2>
            You scored {score} / {questions.length}
          </h2>
          <p className="muted">
            {pct === 100
              ? 'Perfect score. You know the ideas of this opening well.'
              : pct >= 60
                ? 'Good work. Review the reference page, then try again to get a higher score.'
                : 'Go back to the lesson and the reference page, then try the quiz again. Understanding the ideas matters more than the score.'}
          </p>
          <div className="result-bar">
            <div className="progress-track big">
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <div className="result-stats">
            <span className="pill subtle">Best score: {Math.max(progress.quizBest, score)} / {questions.length}</span>
            <span className="pill subtle">Last score: {score} / {questions.length}</span>
          </div>
          <div className="done-actions">
            <button className="btn btn-primary" onClick={restart}>
              Try the quiz again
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
          <h2>Opening quiz: {opening.name}</h2>
          <p className="muted">Choose the best answer. Every question comes with an explanation, right or wrong.</p>
        </div>
        <div className="quiz-meta">
          <span className="pill subtle">
            Question {index + 1} / {questions.length}
          </span>
          <span className="pill subtle">Score: {score}</span>
          {progress.quizTotal > 0 && <span className="pill subtle">Best: {progress.quizBest}/{progress.quizTotal}</span>}
        </div>
      </div>

      <div className="quiz-progress">
        {questions.map((qq, i) => (
          <span key={qq.id} className={`qdot ${i === index ? 'current' : i < index ? 'done' : ''}`} />
        ))}
      </div>

      <div className={`quiz-grid ${position ? '' : 'no-board'}`}>
        {position && (
          <div className="board-col">
            <div className="board-card">
              <ChessBoard fen={position.fen} orientation={opening.side} lastMove={position.lastMove} interactive={false} />
            </div>
          </div>
        )}
        <div className="card quiz-card">
          <div className="quiz-top">
            <span className="badge kind-badge">{q.kind}</span>
          </div>
          <h3>{q.prompt}</h3>
          <div className="options">
            {q.options.map((opt, i) => {
              let cls = '';
              if (selected !== null) {
                if (i === q.answer) cls = 'correct';
                else if (i === selected) cls = 'incorrect';
              }
              return (
                <button key={i} className={`option ${cls}`} onClick={() => choose(i)} disabled={selected !== null}>
                  <span className="opt-letter">{LETTERS[i]}</span>
                  <span className="opt-text">{opt}</span>
                  {selected !== null && i === q.answer && <span className="opt-mark">✓</span>}
                  {selected !== null && i === selected && i !== q.answer && <span className="opt-mark">✗</span>}
                </button>
              );
            })}
          </div>

          {selected !== null && (
            <div className={`explanation ${selected === q.answer ? 'good' : 'bad'}`}>
              <div className="feedback-head">
                <span className="fb-icon">{selected === q.answer ? '✓' : '✗'}</span>
                <strong>{selected === q.answer ? 'Correct!' : 'Not quite.'}</strong>
              </div>
              <p>{q.explanation}</p>
              <button className="btn btn-primary" onClick={next}>
                {index + 1 >= questions.length ? 'See results' : 'Next question →'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
