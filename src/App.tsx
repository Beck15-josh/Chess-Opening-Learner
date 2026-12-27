import { useEffect } from 'react';
import { useHashRoute } from './lib/storage';
import { getOpening } from './data';
import Library from './pages/Library';
import OpeningPage from './pages/OpeningPage';
import Explorer from './pages/Explorer';

function KnightLogo() {
  return <img className="logo-piece" src={`${import.meta.env.BASE_URL}pieces/wN.svg`} alt="" />;
}

export default function App() {
  const [rawRoute, navigate] = useHashRoute();
  const [route, queryString = ''] = rawRoute.split('?');
  const query = new URLSearchParams(queryString);
  const parts = route.split('/').filter(Boolean);
  // routes: / | /explorer | /opening/:id | /opening/:id/:tab
  const opening = parts[0] === 'opening' && parts[1] ? getOpening(parts[1]) : undefined;
  const tab = parts[2] ?? 'learn';
  const isLibrary = parts.length === 0 || (parts[0] === 'opening' && !opening);
  const isExplorer = parts[0] === 'explorer';

  useEffect(() => {
    if (!window.location.hash) window.location.hash = '/';
  }, []);

  useEffect(() => {
    document.title = opening ? `${opening.name} — OpeningLab` : isExplorer ? 'Opening Explorer — OpeningLab' : 'OpeningLab — Learn Chess Openings';
  }, [opening, isExplorer]);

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
          <nav className="topnav">
            <a className={`navlink ${isLibrary ? 'active' : ''}`} href="#/">
              Library
            </a>
            <a className={`navlink ${isExplorer ? 'active' : ''}`} href="#/explorer">
              Explorer
            </a>
          </nav>
          <div className="topbar-right">
            <span className="pill subtle" title="Your progress is stored in this browser only">
              Saved locally
            </span>
          </div>
        </div>
      </header>

      <main className="main">
        {isExplorer ? (
          <Explorer navigate={navigate} />
        ) : opening ? (
          <OpeningPage key={`${opening.id}:${tab}`} opening={opening} tab={tab} query={query} navigate={navigate} />
        ) : (
          <Library navigate={navigate} />
        )}
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <span>OpeningLab · Learn the why, not only the moves.</span>
          <span className="muted">Use arrows ← → on the lesson board or the buttons to step through moves.</span>
        </div>
      </footer>
    </div>
  );
}

