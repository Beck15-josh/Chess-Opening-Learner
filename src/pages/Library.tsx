import { useMemo, useState } from 'react';
import { openings } from '../data';
import type { Opening, Side } from '../types';
import { emptyOpeningProgress, useProgress, type OpeningProgress } from '../lib/storage';
import { dueCountFor, isLearned } from '../lib/review';
import {
  formatDate,
  formatPercent,
  masteryInfo,
  nextStepFor,
  overallStats,
  type MasteryInfo,
} from '../lib/mastery';
import { MasteryBadge, SideBadge } from '../components/ui';

function OpeningCard({
  opening,
  progress,
  mastery,
  navigate,
}: {
  opening: Opening;
  progress: OpeningProgress;
  mastery: MasteryInfo;
  navigate: (p: string) => void;
}) {
  const step = nextStepFor(opening, progress);
  const started = mastery.started;
  const quizBest = progress.quizTotal > 0 ? `${progress.quizBest}/${progress.quizTotal}` : `–/${opening.quiz.length}`;
  return (
    <article className="opening-card">
      <div className="card-main">
        <div className="card-top">
          <SideBadge side={opening.side} />
          <span className="pill subtle">{opening.vsLabel}</span>
          <span className="pill subtle eco">{opening.eco}</span>
        </div>
        <h3>{opening.name}</h3>
        <p className="card-sub">{opening.subtitle}</p>
        <div className="card-mastery-row">
          <MasteryBadge level={mastery.level} score={mastery.score} />
          <span className="muted small">
            {mastery.positionsDue > 0 && started
              ? `${mastery.positionsDue} position${mastery.positionsDue === 1 ? '' : 's'} to review`
              : mastery.strong
                ? 'Strong — nothing due'
                : started
                  ? 'Keep going'
                  : 'Not started'}
          </span>
        </div>
        <div className="progress-track card-progress" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${mastery.score}%` }} />
        </div>
        <p className="card-facts muted small">
          Lesson {progress.lessonDone ? 'done' : 'not started'} · Practice {progress.practiceRuns} run
          {progress.practiceRuns === 1 ? '' : 's'} · Responses {progress.responsesDone.length}/{opening.variations.length} · Quiz{' '}
          {quizBest}
        </p>
        <div className="card-actions">
          <button className="btn btn-primary" onClick={() => navigate(`/opening/${opening.id}/${step.tab}`)}>
            {started ? 'Continue' : 'Start'}
          </button>
          {started && mastery.positionsDue > 0 && (
            <button className="btn btn-ghost" onClick={() => navigate(`/opening/${opening.id}/review`)}>
              Review
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default function Library({ navigate }: { navigate: (p: string) => void }) {
  const state = useProgress();
  const [side, setSide] = useState<'all' | Side>('all');
  const [vs, setVs] = useState('all');
  const now = Date.now();

  const stats = useMemo(() => overallStats(state, now), [state, now]);
  const all = stats.perOpening;

  const learned = all.filter((x) => x.mastery.started);
  const dueLearn = learned.reduce((n, x) => n + dueCountFor(x.opening, x.progress, now), 0);

  const vsOptions = useMemo(() => {
    const map = new Map<string, string>();
    openings.forEach((o) => map.set(o.vs, o.vsLabel));
    return Array.from(map.entries());
  }, []);

  const filtered = openings.filter((o) => (side === 'all' || o.side === side) && (vs === 'all' || o.vs === vs));
  const white = filtered.filter((o) => o.side === 'white');
  const black = filtered.filter((o) => o.side === 'black');

  const byId = new Map(all.map((x) => [x.opening.id, x]));
  const inProgress = [...learned].sort((a, b) => (b.progress.lastPracticed ?? 0) - (a.progress.lastPracticed ?? 0));
  const continueList = (inProgress.length > 0 ? inProgress : all.slice(0, 1)).slice(0, 2);

  const masterySorted = [...all].sort((a, b) => b.mastery.score - a.mastery.score);

  return (
    <div className="page library">
      <section className="home-hero">
        <span className="eyebrow">A chess opening trainer</span>
        <h1>Learn the opening. Then prove you remember it.</h1>
        <p>
          Four openings cover most of what you meet as White and as Black. Study the reasons behind each move, play the moves on the
          board, and review them from memory until they stick.
        </p>
      </section>

      {/* 1. Continue Learning */}
      <section className="home-section">
        <div className="home-head">
          <h2>Continue Learning</h2>
          <span className="muted small">
            {learned.length > 0 ? `${learned.length} of ${openings.length} openings started` : 'New here? Start with the Italian Game.'}
          </span>
        </div>
        <div className="continue-grid">
          {continueList.map(({ opening, progress, mastery }) => {
            const step = nextStepFor(opening, progress);
            return (
              <article className="continue-card" key={opening.id}>
                <div className="continue-main">
                  <span className="label">{mastery.started ? 'Next step' : 'Recommended start'}</span>
                  <h3>{opening.name}</h3>
                  <p className="muted">{step.title}</p>
                </div>
                <div className="continue-side">
                  <MasteryBadge level={mastery.level} score={mastery.score} />
                  <button className="btn btn-primary" onClick={() => navigate(`/opening/${opening.id}/${step.tab}`)}>
                    {mastery.started ? step.label : 'Start lesson'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 2. Review Due */}
      <section className="home-section">
        <div className="home-head">
          <h2>Review Due</h2>
          {learned.length > 0 && (
            <span className="muted small">
              {dueLearn === 0 ? 'Nothing due right now.' : `${dueLearn} position${dueLearn === 1 ? '' : 's'} ready to review`}
            </span>
          )}
        </div>
        {learned.length === 0 ? (
          <div className="home-empty">
            <p className="muted">
              Nothing to review yet. When you start an opening, the moves you learn appear here for memory review. Wrong answers
              come back sooner; correct ones wait longer.
            </p>
            <button className="btn btn-ghost" onClick={() => navigate('/review')}>
              See how Review works
            </button>
          </div>
        ) : (
          <div className="review-due-panel">
            <div className="review-due-list">
              {learned.map(({ opening, progress, mastery }) => {
                const due = dueCountFor(opening, progress, now);
                return (
                  <div className="review-due-row" key={opening.id}>
                    <div className="review-due-main">
                      <strong>{opening.name}</strong>
                      <span className="muted small">
                        {due} of {mastery.positionCount} due · last practised {formatDate(progress.lastPracticed)}
                      </span>
                    </div>
                    <div className="review-due-actions">
                      <MasteryBadge level={mastery.level} />
                      <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/opening/${opening.id}/review`)}>
                        Review
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="review-due-cta">
              <button className="btn btn-primary btn-lg" onClick={() => navigate('/review?start=all')}>
                Start review
              </button>
              <span className="muted small">
                {dueLearn === 0
                  ? 'All reviewed positions are scheduled for later. A new set mixes in earlier moves.'
                  : 'A set of 10 positions, weakest and oldest first.'}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* 3. Overall Progress */}
      <section className="home-section">
        <div className="home-head">
          <h2>Overall Progress</h2>
          <span className="muted small">Results come from lessons, quizzes, practice and review.</span>
        </div>
        <div className="overall-panel">
          <div className="overall-top">
            <div className="overall-score">
              <span className="label">Overall mastery</span>
              <div className="overall-number">
                <strong>{stats.overallScore}%</strong>
                <MasteryBadge level={stats.overallLevel} />
              </div>
              <div className="progress-track big">
                <div className="progress-fill" style={{ width: `${stats.overallScore}%` }} />
              </div>
            </div>
            <dl className="overall-stats">
              <div>
                <dt>Lessons completed</dt>
                <dd>
                  {stats.lessonsDone} / {openings.length}
                </dd>
              </div>
              <div>
                <dt>Quiz accuracy</dt>
                <dd>
                  {formatPercent(stats.quizAccuracy)}
                  {stats.quizAnswered > 0 && <span className="muted small"> ({stats.quizCorrect}/{stats.quizAnswered})</span>}
                </dd>
              </div>
              <div>
                <dt>Review accuracy</dt>
                <dd>
                  {formatPercent(stats.reviewAccuracy)}
                  {stats.reviewTotal > 0 && <span className="muted small"> ({stats.reviewCorrect}/{stats.reviewTotal})</span>}
                </dd>
              </div>
              <div>
                <dt>Correct moves</dt>
                <dd>{stats.movesCorrect}</dd>
              </div>
              <div>
                <dt>Incorrect moves</dt>
                <dd>{stats.movesIncorrect}</dd>
              </div>
              <div>
                <dt>Last practised</dt>
                <dd>{formatDate(stats.lastPracticed)}</dd>
              </div>
            </dl>
          </div>

          <div className="mastery-table">
            <div className="mastery-table-head">
              <span className="label">Opening mastery</span>
              <span className="muted small">Strong openings first</span>
            </div>
            {masterySorted.map(({ opening, mastery }) => {
              const needsWork = mastery.started && (!mastery.strong || mastery.positionsWrong > 0);
              return (
                <div className="mastery-row" key={opening.id}>
                  <div className="mastery-row-main">
                    <strong>{opening.name}</strong>
                    <span className="muted small">
                      {!mastery.started
                        ? 'Not started'
                        : mastery.positionsWrong > 0
                          ? `${mastery.positionsWrong} position${mastery.positionsWrong === 1 ? '' : 's'} answered wrong before`
                          : mastery.positionsDue > 0
                            ? `${mastery.positionsDue} position${mastery.positionsDue === 1 ? '' : 's'} to review`
                            : 'All review positions recalled'}
                    </span>
                  </div>
                  <div className="mastery-row-bar">
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${mastery.score}%` }} />
                    </div>
                  </div>
                  <div className="mastery-row-side">
                    <MasteryBadge level={mastery.level} score={mastery.score} />
                    <span className={`strength-tag ${mastery.strong ? 'strong' : needsWork ? 'weak' : ''}`}>
                      {mastery.strong ? 'Strong' : needsWork ? 'Needs practice' : mastery.started ? 'In progress' : '—'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Opening Library */}
      <section className="home-section library-section">
        <div className="home-head">
          <h2>Opening Library</h2>
          <span className="muted small">
            {openings.length} openings · {openings.reduce((n, o) => n + o.variations.length, 0)} branches ·{' '}
            {openings.reduce((n, o) => n + o.quiz.length, 0)} board quizzes
          </span>
        </div>

        <div className="filters">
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
        </div>

        {white.length > 0 && (
          <section className="group">
            <div className="group-head">
              <h2>
                <span className="side-dot white" /> Playing as White
              </h2>
              <span className="muted small">
                {white.length} opening{white.length > 1 ? 's' : ''}
              </span>
            </div>
            <div className="cards">
              {white.map((o) => {
                const item = byId.get(o.id)!;
                return (
                  <OpeningCard key={o.id} opening={o} progress={item.progress} mastery={item.mastery} navigate={navigate} />
                );
              })}
            </div>
          </section>
        )}

        {black.length > 0 && (
          <section className="group">
            <div className="group-head">
              <h2>
                <span className="side-dot black" /> Playing as Black
              </h2>
              <span className="muted small">
                {black.length} opening{black.length > 1 ? 's' : ''}
              </span>
            </div>
            <div className="cards">
              {black.map((o) => {
                const item = byId.get(o.id)!;
                return (
                  <OpeningCard key={o.id} opening={o} progress={item.progress} mastery={item.mastery} navigate={navigate} />
                );
              })}
            </div>
          </section>
        )}

        {filtered.length === 0 && (
          <div className="empty-state">
            <h3>No openings match this filter</h3>
            <p className="muted">Choose another side or opponent first move. More openings can be added to the library data at any time.</p>
          </div>
        )}
      </section>

      <section className="how">
        <h2>How to use the site</h2>
        <ol>
          <li>
            <strong>Learn.</strong> Step through the main line. Each move shows the reason behind it, the plan it serves, and arrows
            for the move and the next idea.
          </li>
          <li>
            <strong>Practise and meet the deviations.</strong> Play the moves yourself on the board. A wrong try shows the right
            move and why it works; you can undo, ask for a hint, or view the solution.
          </li>
          <li>
            <strong>Review from memory.</strong> See a real position and play the next move without help. Wrong positions come back
            more often, and your mastery level grows with repeated correct answers.
          </li>
        </ol>
      </section>
    </div>
  );
}
