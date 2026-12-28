import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { Side } from '../types';

interface BoardMove {
  from: string;
  to: string;
  promotion?: string;
}

export type ArrowTone = 'good' | 'idea' | 'bad' | 'alt';
export interface BoardArrow {
  from: string;
  to: string;
  tone?: ArrowTone;
}

export interface BoardMark {
  square: string;
  tone?: 'good' | 'idea' | 'bad';
}

interface Props {
  fen: string;
  orientation?: Side;
  interactive?: boolean;
  onMove?: (m: BoardMove) => void;
  lastMove?: { from: string; to: string } | null;
  hint?: { from?: string; to?: string } | null;
  wrong?: { from?: string; to?: string } | null;
  /** Arrows to draw on the board. Each one is a real move or a real plan. */
  arrows?: BoardArrow[];
  /** Subtle marks on key squares. */
  marks?: BoardMark[];
  /** Show subtle indicators on pieces that the opponent can win. */
  showThreats?: boolean;
  showCoords?: boolean;
  mini?: boolean;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const VALUES: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

function displayPos(sq: string, orientation: Side): { col: number; row: number } {
  const file = FILES.indexOf(sq[0]);
  const rank = Number(sq[1]) - 1;
  if (orientation === 'white') return { col: file, row: 7 - rank };
  return { col: 7 - file, row: rank };
}

function pieceSrc(piece: { color: string; type: string }) {
  return `${import.meta.env.BASE_URL}pieces/${piece.color}${piece.type.toUpperCase()}.svg`;
}

function arrowGeometry(a: BoardArrow, orientation: Side) {
  const p1 = displayPos(a.from, orientation);
  const p2 = displayPos(a.to, orientation);
  const x1 = p1.col + 0.5;
  const y1 = p1.row + 0.5;
  const x2 = p2.col + 0.5;
  const y2 = p2.row + 0.5;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const sx = x1 + ux * 0.34;
  const sy = y1 + uy * 0.34;
  const tipX = x2 - ux * 0.16;
  const tipY = y2 - uy * 0.16;
  const baseX = tipX - ux * 0.32;
  const baseY = tipY - uy * 0.32;
  const px = -uy;
  const py = ux;
  const half = 0.19;
  return {
    sx,
    sy,
    ex: baseX,
    ey: baseY,
    points: `${tipX},${tipY} ${baseX + px * half},${baseY + py * half} ${baseX - px * half},${baseY - py * half}`,
  };
}

export default function ChessBoard({
  fen,
  orientation = 'white',
  interactive = false,
  onMove,
  lastMove = null,
  hint = null,
  wrong = null,
  arrows = [],
  marks = [],
  showThreats = false,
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

  /** Own pieces that the opponent can win: attacked by a pawn, by a cheaper piece, or left undefended. */
  const threatened = useMemo(() => {
    const out = new Set<string>();
    if (!showThreats || mini) return out;
    const enemy = turn === 'w' ? 'b' : 'w';
    try {
      for (const row of chess.board()) {
        for (const cell of row) {
          if (!cell || cell.color !== turn || cell.type === 'k') continue;
          if (checkSquare === cell.square) continue;
          const attackers = chess.attackers(cell.square, enemy);
          if (attackers.length === 0) continue;
          const attackersCheap = attackers.some((sq) => {
            const att = chess.get(sq);
            return att ? VALUES[att.type] < VALUES[cell.type] : false;
          });
          const defenders = chess.attackers(cell.square, turn);
          if (attackersCheap || defenders.length === 0) out.add(cell.square);
        }
      }
    } catch {
      // ignore positions chess.js cannot analyse
    }
    return out;
  }, [chess, turn, showThreats, mini, checkSquare]);

  const markMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const m of marks) map[m.square] = m.tone ?? 'idea';
    return map;
  }, [marks]);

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
  const visibleArrows = mini ? [] : arrows.filter((a) => a.from && a.to && a.from !== a.to && FILES.includes(a.from[0]) && FILES.includes(a.to[0]));
  const visibleMarks = mini ? [] : marks;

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
          const markTone = markMap[sq];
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
              {markTone && <span className={`square-mark mark-${markTone}`} />}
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
              {threatened.has(sq) && <span className="threat-mark" aria-hidden="true" />}
            </div>
          );
        })}

        {visibleArrows.length > 0 && (
          <svg className="board-arrows" viewBox="0 0 8 8" preserveAspectRatio="none" aria-hidden="true">
            {visibleArrows.map((a, i) => {
              const g = arrowGeometry(a, orientation);
              return (
                <g key={`${a.from}-${a.to}-${i}`} className={`arrow arrow-${a.tone ?? 'good'}`}>
                  <line x1={g.sx} y1={g.sy} x2={g.ex} y2={g.ey} strokeLinecap="round" />
                  <polygon points={g.points} />
                </g>
              );
            })}
          </svg>
        )}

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
      {visibleMarks.length > 0 && (
        <div className="board-legend" aria-hidden="true">
          {visibleMarks.some((m) => m.tone === 'idea') && <span><i className="legend-dot idea" /> Key square</span>}
          {visibleMarks.some((m) => m.tone === 'good') && <span><i className="legend-dot good" /> Target square</span>}
          {visibleMarks.some((m) => m.tone === 'bad') && <span><i className="legend-dot bad" /> Weak square</span>}
        </div>
      )}
    </div>
  );
}
