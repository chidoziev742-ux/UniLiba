import { NavLink, Link, useLocation } from 'react-router-dom';
import { BookMarked, Compass, LibraryBig, Settings, Home } from 'lucide-react';
import { useThemeStore } from '../stores/themeStore';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/explore', label: 'Explore' },
  { to: '/categories', label: 'Categories' },
  { to: '/library', label: 'My Library' },
  { to: '/about', label: 'About' },
];

const mobileLinks = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/library', label: 'My Library', icon: LibraryBig },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function ThemeToggle() {
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const next = theme === 'dark' ? 'light' : theme === 'light' ? 'system' : 'dark';
  const label = { light: 'Light', dark: 'Dark', system: 'System' }[next];
  const resolved = theme === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : theme;
  return (
    <button
      className="btn btn-ghost"
      style={{ padding: '0.4rem 0.75rem', fontSize: '0.82rem' }}
      onClick={() => setTheme(next)}
      aria-label={`Theme is ${theme}${theme === 'system' ? ` (resolves to ${resolved})` : ''}. Click to switch to ${label.toLowerCase()}`}
    >
      Theme: {label}
    </button>
  );
}

export default function AppLayout({ children }) {
  const location = useLocation();
  // The reader page renders its own full-screen chrome.
  if (location.pathname.startsWith('/read/')) return <main>{children}</main>;

  return (
    <>
      <header className="nav">
        <div className="container nav-inner">
          <Link to="/" className="brand" aria-label="UniLiba home">
            <BookMarked size={22} aria-hidden /> UniLiba
          </Link>
          <nav aria-label="Main navigation">
            <ul className="nav-links">
              {links.map((l) => (
                <li key={l.to}>
                  <NavLink to={l.to} end={l.end} className={({ isActive }) => (isActive ? 'active' : '')}>
                    {l.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <ThemeToggle />
        </div>
      </header>

      <main>{children}</main>

      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <Link to="/" className="brand">
                <BookMarked size={20} aria-hidden /> UniLiba
              </Link>
              <p style={{ marginTop: 'var(--space-3)', maxWidth: '34ch' }}>
                A premium digital academic library — textbooks, literature and research in one place.
              </p>
            </div>
            <div>
              <h4>Explore</h4>
              <ul>
                <li><Link to="/explore">Explore</Link></li>
                <li><Link to="/categories">Categories</Link></li>
                <li><Link to="/search">Search</Link></li>
              </ul>
            </div>
            <div>
              <h4>Library</h4>
              <ul>
                <li><Link to="/library">My Library</Link></li>
                <li><Link to="/downloads">Downloads</Link></li>
                <li><Link to="/settings">Settings</Link></li>
                <li><Link to="/about">About</Link></li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            © {new Date().getFullYear()} UniLiba. Open-access books from public digital libraries.
          </div>
        </div>
      </footer>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        <ul>
          {mobileLinks.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}>
                <Icon size={20} aria-hidden />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
