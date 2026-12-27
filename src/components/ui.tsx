import { useEffect, useRef } from 'react';
import type { BranchType, Side } from '../types';

export function SideBadge({ side }: { side: Side }) {
  return (
    <span className={`badge side-${side}`}>
      <span className={`side-dot ${side}`} />
      {side === 'white' ? 'White' : 'Black'}
    </span>
  );
}

const TYPE_LABELS: Record<BranchType, string> = {
  common: 'Common',
  unusual: 'Unusual',
  attack: 'Early attack',
  mistake: 'Mistake',
  defensive: 'Defensive',
};

export function TypeBadge({ type }: { type: BranchType }) {
  return <span className={`badge type-${type}`}>{TYPE_LABELS[type]}</span>;
}

export function InlineMoves({ sans }: { sans: string[] }) {
  return (
    <span className="inline-moves">
      {sans.map((san, i) => (
        <span key={i}>
          {i % 2 === 0 && <span className="mvnum">{i / 2 + 1}.</span>}
          <span className="mv">{san}</span>{' '}
        </span>
      ))}
    </span>
  );
}

export function MoveList({
  sans,
  current = -1,
  onSelect,
}: {
  sans: string[];
  current?: number;
  onSelect?: (ply: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector('.mv.current') as HTMLElement | null;
    if (el && ref.current) {
      const top = el.offsetTop - ref.current.clientHeight / 2;
      ref.current.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  }, [current, sans.length]);

  const rows: { no: number; white?: { san: string; idx: number }; black?: { san: string; idx: number } }[] = [];
  for (let i = 0; i < sans.length; i += 2) {
    rows.push({
      no: i / 2 + 1,
      white: { san: sans[i], idx: i },
      black: sans[i + 1] ? { san: sans[i + 1], idx: i + 1 } : undefined,
    });
  }
  return (
    <div className="movelist" ref={ref}>
      {rows.map((r) => (
        <div className="mvrow" key={r.no}>
          <span className="mvnum">{r.no}.</span>
          {r.white && (
            <button
              className={`mv ${r.white.idx === current ? 'current' : ''} ${onSelect ? 'clickable' : ''}`}
              onClick={() => onSelect?.(r.white!.idx)}
            >
              {r.white.san}
            </button>
          )}
          {r.black && (
            <button
              className={`mv ${r.black.idx === current ? 'current' : ''} ${onSelect ? 'clickable' : ''}`}
              onClick={() => onSelect?.(r.black!.idx)}
            >
              {r.black.san}
            </button>
          )}
        </div>
      ))}
      {sans.length === 0 && <div className="muted small">No moves yet.</div>}
    </div>
  );
}

export function IconButton({
  label,
  onClick,
  disabled,
  children,
  title,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <button className="btn btn-ghost icon-btn" onClick={onClick} disabled={disabled} title={title ?? label} aria-label={label}>
      {children}
    </button>
  );
}
