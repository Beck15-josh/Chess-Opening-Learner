import { useMemo, useState } from 'react';
import type { Opening } from '../types';
import { fenAfter, verboseHistory } from '../lib/chess';
import { setExplorerFen, useBoardPrefs } from '../lib/storage';
import ChessBoard, { type BoardArrow } from '../components/ChessBoard';
import { InlineMoves, TypeBadge } from '../components/ui';

export default function Reference({ opening, navigate }: { opening: Opening; navigate: (p: string) => void }) {
  const mainSans = useMemo(() => opening.mainLine.map((m) => m.san), [opening]);
  const prefs = useBoardPrefs();
  const [exIndex, setExIndex] = useState(0);
  const example = opening.reference.examplePositions[exIndex] ?? opening.reference.examplePositions[0];
  const examplePos = useMemo(() => {
    if (!example) return null;
    const history = verboseHistory(example.moves);
    const last = history[history.length - 1];
    return {
      fen: fenAfter(example.moves),
      lastMove: last ? { from: last.from, to: last.to } : null,
    };
  }, [example]);

  function openInExplorer(sans: string[]) {
    setExplorerFen(fenAfter(sans));
    navigate('/explorer');
  }

  const exampleArrows: BoardArrow[] =
    prefs.arrows && examplePos?.lastMove ? [{ from: examplePos.lastMove.from, to: examplePos.lastMove.to, tone: 'good' }] : [];

  return (
    <div className="tab-body reference">
      <div className="ref-actions">
        <button className="btn btn-primary" onClick={() => navigate(`/opening/${opening.id}/practice`)}>
          Practice this opening
        </button>
        <button className="btn btn-ghost" onClick={() => navigate(`/opening/${opening.id}/review`)}>
          Review from memory
        </button>
        <button className="btn btn-ghost" onClick={() => navigate(`/opening/${opening.id}/quiz`)}>
          Take the quiz
        </button>
        <button className="btn btn-ghost" onClick={() => openInExplorer(mainSans)}>
          Open main line in Explorer
        </button>
      </div>

      <div className="ref-grid">
        <section className="card ref-card wide">
          <h2>
            Main move sequence <span className="ref-line-name">{opening.mainLineLabel}</span>
          </h2>
          <div className="ref-sequence">
            {mainSans.map((san, i) => (
              <span className="ref-move" key={i}>
                {i % 2 === 0 && <span className="mvnum">{i / 2 + 1}.</span>}
                <span className="mv">{san}</span>
              </span>
            ))}
          </div>
          <p className="muted small">Move order: {opening.reference.moveOrder}</p>
        </section>

        <section className="card ref-card">
          <h2>Typical piece placement</h2>
          <div className="placement-list">
            {opening.reference.piecePlacement.map((p, i) => (
              <div className="placement" key={i}>
                <div className="placement-head">
                  <strong>{p.piece}</strong>
                  <span className="pill subtle">{p.squares}</span>
                </div>
                <p className="muted small">{p.note}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="card ref-card">
          <h2>Main strategic ideas</h2>
          <ul className="idea-list">
            {opening.reference.keyIdeas.map((idea, i) => (
              <li key={i}>{idea}</li>
            ))}
          </ul>
          <h3 className="sub-h">Middlegame plans</h3>
          <ul className="idea-list">
            {opening.middlegamePlans.map((p, i) => (
              <li key={i}>
                <strong>{p.title}.</strong> <span className="muted">{p.text}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card ref-card wide">
          <h2>Important variations</h2>
          <div className="ref-variations">
            {opening.variations.map((v) => (
              <div className="ref-var" key={v.id}>
                <div className="ref-var-head">
                  <div className="ref-var-title">
                    <TypeBadge type={v.type} />
                    <strong>{v.name}</strong>
                  </div>
                  <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/opening/${opening.id}/responses?v=${v.id}`)}>
                    Train
                  </button>
                </div>
                <div className="ref-var-line">
                  <InlineMoves sans={v.moves.map((m) => m.san)} />
                </div>
                <p className="muted small">{v.intro}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="card ref-card">
          <h2>If the opponent deviates</h2>
          <div className="deviation-list">
            {opening.variations.map((v) => (
              <div key={v.id} className="deviation">
                <div className="deviation-head">
                  <TypeBadge type={v.type} />
                  <strong>{v.name}</strong>
                </div>
                <p className="muted small">{v.adaptation}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="card ref-card">
          <h2>Common mistakes</h2>
          <div className="mistake-list">
            {opening.beginnerMistakes.map((m, i) => (
              <div className="mistake" key={i}>
                <div className="mistake-x">✗</div>
                <div>
                  <strong>{m.mistake}</strong>
                  <p className="muted small">{m.fix}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card ref-card wide">
          <h2>Example positions</h2>
          {example && examplePos && (
            <div className="example-grid">
              <div className="example-list">
                {opening.reference.examplePositions.map((e, i) => (
                  <button key={i} className={`example-item ${i === exIndex ? 'active' : ''}`} onClick={() => setExIndex(i)}>
                    <span className="example-num">{i + 1}</span>
                    <span>
                      <strong>{e.title}</strong>
                      <span className="muted small">{e.moves.length} plies</span>
                    </span>
                  </button>
                ))}
              </div>
              <div className="example-board">
                <div className="board-card small">
                  <ChessBoard
                    fen={examplePos.fen}
                    orientation={opening.side}
                    lastMove={examplePos.lastMove}
                    arrows={exampleArrows}
                    interactive={false}
                  />
                </div>
              </div>
              <div className="example-info">
                <h3>{example.title}</h3>
                <p>{example.note}</p>
                <div className="ref-var-line">
                  <InlineMoves sans={example.moves} />
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => openInExplorer(example.moves)}>
                  Open this position in Explorer
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
