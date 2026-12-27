import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { Side } from '../types';

interface BoardMove {
  from: string;
  to: string;
  promotion?: string;
}

interface Props {
  fen: string;
  orientation?: Side;
  interactive?: boolean;
  onMove?: (m: BoardMove) => void;
  lastMove?: { from: string; to: string } | null;
  hint?: { from?: string; to?: string } | null;
  wrong?: { from?: string; to?: string } | null;
  showCoords?: boolean;
  mini?: boolean;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

function displayPos(sq: string, orientation: Side): { col: number; row: number } {
  const file = FILES.indexOf(sq[0]);
  const rank = Number(sq[1]) - 1;
  if (orientation === 'white') return { col: file, row: 7 - rank };
  return { col: 7 - file, row: rank };
}

function pieceSrc(piece: { color: string; type: string }) {
  return `${import.meta.env.BASE_URL}pieces/${piece.color}${piece.type.toUpperCase()}.svg`;
}

export default function ChessBoard({
  fen,
  orientation = 'white',
  interactive = false,
  onMove,
  lastMove = null,
  hint = null,
  wrong = null,
  showCoords = true,
  mini = false,
}: Props) {
  const boardRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ from: string; x: number; y: number; piece: string; size: number; moved: boolean } | null>(null);
  const [promo, setPromo] = useState<{ from: string; to: string } | null>(null);
  const dragRef = useRef(drag);
  dragRef.current = drag;

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  useEffect(() => {
    setSelected(null);
    setPromo(null);
  }, [fen]);

  const turn = chess.turn();
  const checkSquare = useMemo(() => {
    if (!chess.inCheck()) return null;
    for (const row of chess.board()) {
      for (const cell of row) {
        if (cell && cell.type === 'k' && cell.color === turn) return cell.square;
      }
    }
    return null;
  }, [chess, turn]);

  const targets = useMemo(() => {
    if (!selected) return new Set<string>();
    try {
      return new Set(chess.moves({ square: selected as Square, verbose: true }).map((m) => m.to as string));
    } catch {
      return new Set<string>();
    }
  }, [chess, selected]);

  const lastMoveKey = lastMove ? `${lastMove.from}${lastMove.to}` : '';

  function commitMove(from: string, to: string) {
    const moves = chess.moves({ square: from as Square, verbose: true }).filter((m) => m.to === to);
    if (moves.length === 0) return;
    if (moves.some((m) => m.promotion)) {
      setPromo({ from, to });
      return;
    }
    setSelected(null);
    onMove?.({ from, to });
  }

  function squareFromPoint(clientX: number, clientY: number): string | null {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null;
    const col = Math.floor((x / rect.width) * 8);
    const row = Math.floor((y / rect.height) * 8);
    if (orientation === 'white') return FILES[col] + (8 - row);
    return FILES[7 - col] + (row + 1);
  }

  function onCellPointerDown(e: React.PointerEvent, sq: string, occupant: { color: string; type: string } | null) {
    if (!interactive || mini) return;
    e.preventDefault();
    if (dragRef.current) return;
    if (promo) return;
    if (selected && targets.has(sq)) {
      commitMove(selected, sq);
      return;
    }
    if (occupant && occupant.color === turn) {
      const rect = boardRef.current?.getBoundingClientRect();
      const size = rect ? rect.width / 8 : 60;
      setSelected(sq);
      setDrag({ from: sq, x: e.clientX, y: e.clientY, piece: pieceSrc(occupant), size, moved: false });
      try {
        boardRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      return;
    }
    if (selected) setSelected(null);
  }

  function onPointerMove(e: React.PointerEvent) {
    const d = dragRef.current;
    if (!d) return;
    if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 3 || d.moved) {
      setDrag({ ...d, x: e.clientX, y: e.clientY, moved: true });
    }
  }

  function onPointerUp(e: React.PointerEvent) {
    const d = dragRef.current;
    if (!d) return;
    setDrag(null);
    const target = squareFromPoint(e.clientX, e.clientY);
    if (target && target !== d.from) {
      commitMove(d.from, target);
    } else if (target === d.from) {
      // simple click: keep the piece selected
    } else if (!d.moved) {
      setSelected(null);
    }
  }

  function pickPromotion(piece: string) {
    if (!promo) return;
    const from = promo.from;
    const to = promo.to;
    setPromo(null);
    setSelected(null);
    onMove?.({ from, to, promotion: piece });
  }

  // Build the 64 cells in display order so the board flips correctly for Black.
  const cells: { sq: string; piece: { color: string; type: string; square: string } | null }[] = [];
  const grid = chess.board();
  for (let dRow = 0; dRow < 8; dRow++) {
    for (let dCol = 0; dCol < 8; dCol++) {
      const file = orientation === 'white' ? dCol : 7 - dCol;
      const rankIdx = orientation === 'white' ? 7 - dRow : dRow;
      const sq = FILES[file] + (rankIdx + 1);
      const cell = grid[7 - rankIdx][file];
      cells.push({ sq, piece: cell ? { color: cell.color, type: cell.type, square: cell.square } : null });
    }
  }

  const pieces = cells.filter((c) => c.piece);

  return (
    <div className={`board-wrap ${mini ? 'board-mini' : ''}`}>
      <div
        ref={boardRef}
        className={`board ${interactive ? 'board-interactive' : ''}`}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => setDrag(null)}
        onContextMenu={(e) => e.preventDefault()}
      >
        {cells.map(({ sq, piece }, i) => {
          const col = i % 8;
          const row = Math.floor(i / 8);
          const isLight = (col + row) % 2 === 0;
          const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
          const isHint = hint && (hint.from === sq || hint.to === sq);
          const isWrong = wrong && (wrong.from === sq || wrong.to === sq);
          const cls = [
            'square',
            isLight ? 'light' : 'dark',
            isLast ? 'last' : '',
            selected === sq ? 'selected' : '',
            isHint ? 'hint' : '',
            isWrong ? 'wrong' : '',
            checkSquare === sq ? 'in-check' : '',
            targets.has(sq) ? 'target' : '',
            targets.has(sq) && piece ? 'target-capture' : '',
          ]
            .filter(Boolean)
            .join(' ');
          const showFile = showCoords && row === 7;
          const showRank = showCoords && col === 0;
          return (
            <div
              key={sq}
              className={cls}
              data-square={sq}
              onPointerDown={(e) => onCellPointerDown(e, sq, piece)}
            >
              {showFile && <span className="coord coord-file">{sq[0]}</span>}
              {showRank && <span className="coord coord-rank">{sq[1]}</span>}
              {targets.has(sq) && !piece && <span className="move-dot" />}
            </div>
          );
        })}

        {pieces.map(({ sq, piece }) => {
          const p = piece!;
          const style: React.CSSProperties = {};
          const pos = displayPos(sq, orientation);
          style.left = `${pos.col * 12.5}%`;
          style.top = `${pos.row * 12.5}%`;
          let isAnimating = false;
          if (lastMove && lastMove.to === sq && lastMove.from !== lastMove.to) {
            const fromPos = displayPos(lastMove.from, orientation);
            (style as Record<string, string>)['--dx'] = String(fromPos.col - pos.col);
            (style as Record<string, string>)['--dy'] = String(fromPos.row - pos.row);
            isAnimating = true;
          }
          const isDragged = drag && drag.from === sq && drag.moved;
          const key = isAnimating ? `${sq}-${lastMoveKey}` : sq;
          return (
            <div
              key={key}
              className={`piece ${p.color === 'w' ? 'white' : 'black'} ${isAnimating ? 'slide' : ''} ${isDragged ? 'dragging' : ''}`}
              style={style}
              data-piece={sq}
            >
              <img src={pieceSrc(p)} alt="" draggable={false} />
            </div>
          );
        })}

        {drag && drag.moved && (
          <img
            className="drag-piece"
            src={drag.piece}
            alt=""
            style={{ left: drag.x, top: drag.y, width: drag.size, height: drag.size }}
          />
        )}

        {promo && (
          <div className="promo-overlay" onPointerDown={(e) => e.stopPropagation()}>
            <div className="promo-box">
              <div className="promo-title">Promote to</div>
              {['q', 'r', 'b', 'n'].map((t) => (
                <button key={t} className="promo-btn" onClick={() => pickPromotion(t)}>
                  <img src={pieceSrc({ color: turn, type: t })} alt={t} />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
