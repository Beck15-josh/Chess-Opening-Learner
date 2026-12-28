import { useEffect, useState } from 'react';
import { useHashRoute } from './lib/storage';
import { getOpening } from './data';
import Library from './pages/Library';
import OpeningPage from './pages/OpeningPage';
import Explorer from './pages/Explorer';
import Review from './pages/Review';

function KnightLogo() {
  return <img className="logo-piece" src={`${import.meta.env.BASE_URL}pieces/wN.svg`} alt="" />;
}

const SECTIONS = [
  { id: 'learn', label: 'Learn' },
  { id: 'review', label: 'Review' },
  { id: 'practice', label: 'Practice' },
  { id: 'responses', label: 'Opponent Responses' },
  { id: 'reference', label: 'Reference' },
];

export default function App() {
  const [rawRoute, navigate] = useHashRoute();
  const [menuOpen, setMenuOpen] = useState(false);
  const [route, queryString = ''] = rawRoute.split('?');
  const query = new URLSearchParams(queryString);
  const parts = route.split('/').filter(Boolean);
  // routes: / | /review | /explorer | /opening/:id | /opening/:id/:tab
  const opening = parts[0] === 'opening' && parts[1] ? getOpening(parts[1]) : undefined;
  const tab = parts[2] ?? 'learn';
  const isLibrary = parts.length === 0 || (parts[0] === 'opening' && !opening);
  const isExplorer = parts[0] === 'explorer';
  const isReview = parts[0] === 'review';

  useEffect(() => {
    if (!window.location.hash) window.location.hash = '/';
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [rawRoute]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  useEffect(() => {
    document.title = opening
      ? `${opening.name} — OpeningLab`
      : isExplorer
        ? 'Opening Explorer — OpeningLab'
        : isReview
          ? 'Review from memory — OpeningLab'
          : 'OpeningLab — Learn Chess Openings';
  }, [opening, isExplorer, isReview]);

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <a className="brand" href="#/" onClick={() => navigate('/')}>
            <span className="brand-mark">
              <KnightLogo />
            </span>
            <span className="brand-text">
              Opening<span>Lab</span>
            </span>
          </a>
          <nav className="topnav" aria-label="Main">
            <a className={`navlink ${isLibrary ? 'active' : ''}`} href="#/">
              Library
            </a>
            <a className={`navlink ${isReview ? 'active' : ''}`} href="#/review">
              Review
            </a>
            <a className={`navlink ${isExplorer ? 'active' : ''}`} href="#/explorer">
              Explorer
            </a>
          </nav>
          <button
            className="menu-btn"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>
        {menuOpen && (
          <nav className="mobile-menu" id="mobile-menu" aria-label="Site sections">
            <a className={`mobile-menu-link ${isLibrary ? 'active' : ''}`} href="#/" onClick={() => setMenuOpen(false)}>
              Library
            </a>
            <a className={`mobile-menu-link ${isReview ? 'active' : ''}`} href="#/review" onClick={() => setMenuOpen(false)}>
              Review
            </a>
            <a className={`mobile-menu-link ${isExplorer ? 'active' : ''}`} href="#/explorer" onClick={() => setMenuOpen(false)}>
              Explorer
            </a>
            {opening && (
              <>
                <span className="mobile-menu-head">{opening.name}</span>
                {SECTIONS.map((s) => (
                  <a
                    key={s.id}
                    className={`mobile-menu-link ${tab === s.id ? 'active' : ''}`}
                    href={`#/opening/${opening.id}/${s.id}`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {s.label}
                  </a>
                ))}
                <a
                  className={`mobile-menu-link ${tab === 'quiz' ? 'active' : ''}`}
                  href={`#/opening/${opening.id}/quiz`}
                  onClick={() => setMenuOpen(false)}
                >
                  Board quiz
                </a>
              </>
            )}
          </nav>
        )}
      </header>

      <main className="main">
        {isReview ? (
          <Review navigate={navigate} autoStartAll={query.get('start') === 'all'} />
        ) : isExplorer ? (
          <Explorer navigate={navigate} />
        ) : opening ? (
          <OpeningPage key={`${opening.id}:${tab}`} opening={opening} tab={tab} query={query} navigate={navigate} />
        ) : (
          <Library navigate={navigate} />
        )}
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <span>OpeningLab. Chess openings with the reasons behind each move.</span>
          <span>Progress is saved in this browser only.</span>
        </div>
      </footer>
    </div>
  );
}
