import type { Opening } from '../types';
import { SideBadge } from '../components/ui';
import Learn from './Learn';
import Practice from './Practice';
import Responses from './Responses';
import Quiz from './Quiz';
import Reference from './Reference';
import Review from './Review';

const TABS = [
  { id: 'learn', label: 'Learn' },
  { id: 'review', label: 'Review' },
  { id: 'practice', label: 'Practice' },
  { id: 'responses', label: 'Opponent Responses', short: 'Responses' },
  { id: 'reference', label: 'Reference' },
];

export default function OpeningPage({
  opening,
  tab,
  query,
  navigate,
}: {
  opening: Opening;
  tab: string;
  query: URLSearchParams;
  navigate: (p: string) => void;
}) {
  const known = TABS.some((t) => t.id === tab) || tab === 'quiz';
  const active = known ? tab : 'learn';
  return (
    <div className="page opening-page">
      <div className="opening-head">
        <div className="crumbs">
          <a href="#/" onClick={() => navigate('/')}>
            ← Library
          </a>
        </div>
        <div className="opening-title-row">
          <h1>{opening.name}</h1>
          <div className="title-badges">
            <SideBadge side={opening.side} />
            <span className="pill subtle">{opening.vsLabel}</span>
            <span className="pill subtle eco">{opening.eco}</span>
            <span className="pill subtle hide-sm">{opening.mainLineLabel}</span>
          </div>
        </div>
        <p className="opening-summary">{opening.summary}</p>
        <div className="tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={active === t.id}
              className={`tab ${active === t.id ? 'active' : ''}`}
              onClick={() => navigate(`/opening/${opening.id}/${t.id}`)}
            >
              {t.short ? (
                <>
                  <span className="tab-long">{t.label}</span>
                  <span className="tab-short">{t.short}</span>
                </>
              ) : (
                t.label
              )}
            </button>
          ))}
        </div>
      </div>

      {active === 'learn' && <Learn opening={opening} navigate={navigate} />}
      {active === 'review' && <Review opening={opening} navigate={navigate} />}
      {active === 'practice' && <Practice opening={opening} navigate={navigate} />}
      {active === 'responses' && <Responses opening={opening} initialVariation={query.get('v') ?? undefined} />}
      {active === 'quiz' && <Quiz opening={opening} navigate={navigate} />}
      {active === 'reference' && <Reference opening={opening} navigate={navigate} />}
    </div>
  );
}
