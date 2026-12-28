import { useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { openings } from '../data';
import type { Opening, Side } from '../types';
import { START_FEN, buildBook, verboseHistory, type BookMove } from '../lib/chess';
import { getProgress, setExplorerFen, useBoardPrefs } from '../lib/storage';
import ChessBoard, { type BoardArrow } from '../components/ChessBoard';
import { BoardToggles, InlineMoves, MoveList } from '../components/ui';

function replay(baseFen: string, sans: string[]): string {
  try {
    const chess = new Chess(baseFen);
    for (const san of sans) chess.move(san);
    return chess.fen();
  } catch {
    return baseFen;
  }
}

function historyOf(baseFen: string, sans: string[]) {
  try {
    const chess = new Chess(baseFen);
    const out = [];
    for (const san of sans) out.push(chess.move(san));
    return out;
  } catch {
    return [];
  }
}

function bookKey(b: BookMove) {
  return `${b.san}|${b.openingId}|${b.source}`;
}

export default function Explorer({ navigate }: { navigate: (p: string) => void }) {
  const prefs = useBoardPrefs();
  const savedFen = getProgress().explorerFen;
  const initialFen = (() => {
    if (!savedFen) return START_FEN;
    try {
      new Chess(savedFen);
      return savedFen;
    } catch {
      return START_FEN;
    }
  })();

  const [baseFen, setBaseFen] = useState(initialFen);
  const [line, setLine] = useState<string[]>([]);
  const [redo, setRedo] = useState<string[]>([]);
  const [orientation, setOrientation] = useState<Side>(() => (initialFen.split(' ')[1] === 'b' ? 'black' : 'white'));
  const [fenInput, setFenInput] = useState(initialFen);
  const [fenError, setFenError] = useState('');
  const [copied, setCopied] = useState(false);
  const [compareKeys, setCompareKeys] = useState<string[]>([]);

  const book = useMemo(() => buildBook(openings), []);

  const currentFen = useMemo(() => replay(baseFen, line), [baseFen, line]);
  const history = useMemo(() => historyOf(baseFen, line), [baseFen, line]);
  const lastMove = history.length ? { from: history[history.length - 1].from, to: history[history.length - 1].to } : null;
  const arrows: BoardArrow[] = prefs.arrows && lastMove ? [{ from: lastMove.from, to: lastMove.to, tone: 'good' }] : [];
  const bookMoves = book.get(currentFen) ?? [];

  const lastMoveInfo = useMemo(() => {
    if (history.length === 0) return null;
    const prevFen = replay(baseFen, line.slice(0, -1));
    const prevBook = book.get(prevFen) ?? [];
    const san = line[line.length - 1];
    const entries = prevBook.filter((b) => b.san === san);
    return { san, entries };
  }, [baseFen, line, history.length, book]);

  // collect opening info for book entry
  const openingById = useMemo(() => {
    const map: Record<string, Opening> = {};
    openings.forEach((o) => (map[o.id] = o));
    return map;
  }, []);

  function onMove(m: { from: string; to: string; promotion?: string }) {
    try {
      const chess = new Chess(currentFen);
      const mv = chess.move({ from: m.from, to: m.to, promotion: m.promotion });
      const nextLine = [...line, mv.san];
      setLine(nextLine);
      setRedo([]);
      setCompareKeys([]);
      setExplorerFen(replay(baseFen, nextLine));
    } catch {
      // illegal move; ignore
    }
  }

  function undo() {
    if (line.length === 0) return;
    const last = line[line.length - 1];
    const nextLine = line.slice(0, -1);
    setLine(nextLine);
    setRedo([last, ...redo]);
    setCompareKeys([]);
    setExplorerFen(replay(baseFen, nextLine));
  }

  function forward() {
    if (redo.length === 0) return;
    const [next, ...rest] = redo;
    const nextLine = [...line, next];
    setLine(nextLine);
    setRedo(rest);
    setCompareKeys([]);
    setExplorerFen(replay(baseFen, nextLine));
  }

  function jumpTo(k: number) {
    if (k === line.length) return;
    const removed = line.slice(k);
    setLine(line.slice(0, k));
    setRedo([...removed, ...redo]);
    setCompareKeys([]);
    setExplorerFen(replay(baseFen, line.slice(0, k)));
  }

  function loadFen(fen: string) {
    const trimmed = fen.trim();
    try {
      const chess = new Chess(trimmed);
      setBaseFen(chess.fen());
      setLine([]);
      setRedo([]);
      setFenInput(chess.fen());
      setFenError('');
      setCompareKeys([]);
      setOrientation(chess.turn() === 'w' ? 'white' : 'black');
      setExplorerFen(chess.fen());
    } catch {
      setFenError('That is not a valid FEN. Check the piece placement, side to move and castling fields.');
    }
  }

  async function copyFen() {
    try {
      await navigator.clipboard.writeText(currentFen);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setFenError('Copy failed. Select the FEN text below and copy it by hand.');
    }
  }

  function toggleCompare(b: BookMove) {
    const k = bookKey(b);
    setCompareKeys((keys) => (keys.includes(k) ? keys.filter((x) => x !== k) : keys.length >= 2 ? keys : [...keys, k]));
  }

  const compareMoves = bookMoves.filter((b) => compareKeys.includes(bookKey(b)));

  const turn = currentFen.split(' ')[1] === 'b' ? 'Black' : 'White';
  const inCheck = useMemo(() => {
    try {
      return new Chess(currentFen).inCheck();
    } catch {
      return false;
    }
  }, [currentFen]);

  const lineSans = line;

  return (
    <div className="page explorer">
      <div className="section-head">
        <h2>Opening Explorer</h2>
        <p className="muted">
          Set up any position with FEN, play legal moves for both sides, step back and forth, and read the opening ideas that
          belong to the position. Book notes come from the openings in your library.
        </p>
      </div>

      <div className="explorer-grid">
        <div className="board-col">
          <div className="board-card">
            <ChessBoard
              fen={currentFen}
              orientation={orientation}
              interactive
              onMove={onMove}
              lastMove={lastMove}
              arrows={arrows}
              showThreats={prefs.hints}
            />
          </div>
          <div className="board-toolbar">
            <BoardToggles />
          </div>
          <div className="board-controls">
            <button className="btn btn-ghost" onClick={undo} disabled={line.length === 0}>
              ← Back
            </button>
            <button className="btn btn-ghost" onClick={forward} disabled={redo.length === 0}>
              Forward →
            </button>
            <button className="btn btn-ghost" onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}>
              Flip board
            </button>
            <button className="btn btn-ghost" onClick={() => loadFen(START_FEN)}>
              Reset to start position
            </button>
          </div>
          <div className="explorer-status">
            <span className="pill subtle">{turn} to move</span>
            {inCheck && <span className="pill danger-pill">Check</span>}
            <span className="muted small">Click a piece, then a highlighted square. Drag also works.</span>
          </div>
        </div>

        <div className="panel-col">
          <div className="card book-card">
            <div className="card-head">
              <span className="label">Opening ideas in this position</span>
              <span className="muted small">{bookMoves.length > 0 ? `${bookMoves.length} book move${bookMoves.length > 1 ? 's' : ''}` : 'No book notes'}</span>
            </div>
            {bookMoves.length === 0 && (
              <p className="muted">
                This position is not in the opening book of your library yet. You can still play any legal move and return to a
                previous position at any time. Try an opening from the <a href="#/">Library</a> to see explanations.
              </p>
            )}
            <div className="book-list">
              {bookMoves.map((b) => {
                const k = bookKey(b);
                const active = compareKeys.includes(k);
                const op = openingById[b.openingId];
                return (
                  <div className={`book-move ${active ? 'comparing' : ''}`} key={k}>
                    <div className="book-top">
                      <span className="move-san small">{b.san}</span>
                      <span className="muted small">
                        {b.openingName} · {b.source}
                      </span>
                    </div>
                    <p>
                      <strong>Why:</strong> {b.why}
                    </p>
                    {b.purpose && <p className="muted small">Purpose: {b.purpose}</p>}
                    <div className="book-actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => onMove(sanToMove(currentFen, b.san))}>
                        Play {b.san}
                      </button>
                      <button className={`btn btn-sm ${active ? 'btn-primary' : 'btn-ghost'}`} onClick={() => toggleCompare(b)}>
                        {active ? 'Comparing' : 'Compare'}
                      </button>
                      {op && (
                        <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/opening/${op.id}/learn`)}>
                          Open lesson
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {compareMoves.length > 0 && (
            <div className="card compare-card">
              <div className="card-head">
                <span className="label">Compare responses</span>
                <button className="btn btn-ghost btn-sm" onClick={() => setCompareKeys([])}>
                  Clear
                </button>
              </div>
              <div className="compare-grid">
                {compareMoves.map((b) => (
                  <div className="compare-col" key={bookKey(b)}>
                    <div className="compare-head">
                      <span className="move-san small">{b.san}</span>
                      <span className="muted small">{b.source}</span>
                    </div>
                    <p>{b.why}</p>
                    {b.purpose && <p className="muted small">{b.purpose}</p>}
                    <button className="btn btn-primary btn-sm" onClick={() => onMove(sanToMove(currentFen, b.san))}>
                      Play {b.san}
                    </button>
                  </div>
                ))}
                {compareMoves.length === 1 && (
                  <div className="compare-col placeholder">
                    <p className="muted small">Choose a second book move from the list to compare the two ideas side by side.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {lastMoveInfo && (
            <div className="card lastmove-card">
              <div className="card-head">
                <span className="label">Last move</span>
                <span className="move-san small">{lastMoveInfo.san}</span>
              </div>
              {lastMoveInfo.entries.length > 0 ? (
                lastMoveInfo.entries.slice(0, 3).map((b) => (
                  <div key={bookKey(b)} className="lastmove-entry">
                    <span className="muted small">
                      {b.openingName} · {b.source}
                    </span>
                    <p>
                      <strong>Why:</strong> {b.why}
                    </p>
                    {b.purpose && <p className="muted small">Purpose: {b.purpose}</p>}
                  </div>
                ))
              ) : (
                <p className="muted">This move is not part of the library’s opening lines. Use the book ideas above, or go back and try another move.</p>
              )}
            </div>
          )}

          <div className="card notation-card">
            <div className="card-head">
              <span className="label">Move notation</span>
              <span className="muted small">Click a move to return to that position</span>
            </div>
            <div className="full-line">
              {line.length === 0 ? <span className="muted small">No moves played from the set position.</span> : <InlineMoves sans={lineSans} />}
            </div>
            <MoveList sans={lineSans} current={line.length - 1} onSelect={(idx) => jumpTo(idx + 1)} />
          </div>

          <div className="card fen-card">
            <div className="card-head">
              <span className="label">Set up a position (FEN)</span>
              <button className="btn btn-ghost btn-sm" onClick={copyFen}>
                {copied ? '✓ Copied' : 'Copy FEN'}
              </button>
            </div>
            <textarea
              className="fen-input"
              value={fenInput}
              onChange={(e) => setFenInput(e.target.value)}
              rows={2}
              spellCheck={false}
              placeholder="Paste a FEN, for example: rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
            />
            {fenError && <div className="fen-error">{fenError}</div>}
            <div className="fen-actions">
              <button className="btn btn-primary btn-sm" onClick={() => loadFen(fenInput)}>
                Load FEN
              </button>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setFenInput(currentFen);
                  setFenError('');
                }}
              >
                Use current position
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => { setFenInput(START_FEN); loadFen(START_FEN); }}>
                Start position
              </button>
            </div>
            <p className="muted small">
              Loading a FEN sets the starting point of the board. Moves you play next are added on top of it. Castling, en
              passant and promotion are enforced by the chess rules engine.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function sanToMove(fen: string, san: string): { from: string; to: string; promotion?: string } {
  const chess = new Chess(fen);
  const mv = chess.move(san);
  return { from: mv.from, to: mv.to, promotion: mv.promotion || undefined };
}

export { verboseHistory };
