import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Icon, LogoMark } from './ui';

// Page links sit in one pill; the current page is a raised white tab.
function tabCls({ isActive }) {
  return `inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition ${
    isActive ? 'bg-card text-ink shadow-[0_2px_8px_rgba(15,29,51,0.12)] ring-1 ring-line' : 'text-ink/70 hover:text-ink'
  }`;
}

function circleCls({ isActive }) {
  return `relative inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full transition ${
    isActive ? 'bg-ink text-cream' : 'bg-card text-ink ring-1 ring-line hover:ring-ink/30'
  }`;
}

export default function Navbar() {
  const { user, role, logout } = useAuth();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onDown(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
        setShowLogoutConfirm(false);
      }
    }
    function onKey(e) {
      if (e.key === 'Escape') { setMenuOpen(false); setShowLogoutConfirm(false); }
    }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  function handleLogout() {
    logout();
    navigate('/');
  }

  function handleSearch(e) {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/listings?q=${encodeURIComponent(q)}` : '/listings');
  }

  const onFeed = location.pathname === '/listings';
  const initial = user?.full_name?.[0]?.toUpperCase() || '?';

  return (
    <header className="sticky top-0 z-50 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center gap-3 px-4">

        <Link to="/" className="flex flex-shrink-0 items-center gap-2.5" aria-label="StrathMart home">
          <LogoMark size={38} />
          <span className="hidden font-display text-xl font-extrabold tracking-tight text-ink sm:inline">StrathMart</span>
        </Link>

        {/* Page links */}
        <nav className="ml-2 flex min-w-0 items-center gap-1 overflow-x-auto rounded-full bg-soft p-1" aria-label="Main">
          <NavLink to="/listings" end className={tabCls}>
            Browse
          </NavLink>
          {user && role === 'seller' && (
            <NavLink to="/listings/my" className={tabCls}>
              My listings
            </NavLink>
          )}
          {user && role === 'admin' && (
            <NavLink to="/admin" className={tabCls}>
              Dashboard
            </NavLink>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {/* Search, hidden on the feed, which has its own */}
          {!onFeed && (
            <form onSubmit={handleSearch} className="relative hidden lg:block" role="search">
              <Icon name="search" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search listings…"
                aria-label="Search listings"
                className="h-11 w-60 rounded-full bg-card pl-11 pr-4 text-sm text-ink ring-1 ring-line placeholder:text-muted/80 focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </form>
          )}

          {!user && (
            <>
              <Link to="/register/buyer" className="btn btn-ghost hidden sm:inline-flex">
                Register
              </Link>
              <a href="/#signin" className="btn btn-ink">
                Sign in
              </a>
            </>
          )}

          {user && role === 'seller' && (
            <>
              <Link to="/listings/create" className="btn btn-ink">
                <Icon name="plus" size={18} strokeWidth={2.4} />
                <span className="hidden sm:inline">Sell an item</span>
              </Link>
              <NavLink to="/conversations" className={circleCls} aria-label="Messages" title="Messages">
                <Icon name="chat" size={19} />
              </NavLink>
            </>
          )}

          {user && (
            <>
              <NavLink to="/account" className={circleCls} aria-label="Settings" title="Settings">
                <Icon name="settings" size={19} />
              </NavLink>

              {/* Avatar menu */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => { setMenuOpen((o) => !o); setShowLogoutConfirm(false); }}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-label="Account menu"
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-accent font-display text-lg font-extrabold text-ink ring-2 ring-card shadow-[0_2px_8px_rgba(15,29,51,0.15)] transition hover:-rotate-6"
                >
                  {initial}
                </button>

                {menuOpen && (
                  <div role="menu" className="absolute right-0 top-[52px] w-64 rounded-card border border-line bg-card p-2 shadow-float">
                    <div className="px-3 py-2.5">
                      <p className="font-display text-base font-bold text-ink">{user.full_name}</p>
                      <p className="truncate text-xs text-muted">{user.email}</p>
                    </div>
                    <div className="my-1 h-px bg-line" />
                    <Link role="menuitem" to={`/profile/${user.id}`} onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold text-ink hover:bg-soft">
                      <Icon name="user" size={18} /> My profile
                    </Link>
                    <Link role="menuitem" to="/account" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold text-ink hover:bg-soft">
                      <Icon name="settings" size={18} /> Account settings
                    </Link>
                    <div className="my-1 h-px bg-line" />
                    {!showLogoutConfirm ? (
                      <button
                        role="menuitem"
                        onClick={() => setShowLogoutConfirm(true)}
                        className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-semibold text-danger hover:bg-danger-soft"
                      >
                        <Icon name="logout" size={18} /> Sign out
                      </button>
                    ) : (
                      <div className="flex items-center justify-between gap-2 rounded-2xl bg-soft px-3 py-2">
                        <span className="text-sm font-semibold text-ink">Sign out?</span>
                        <span className="flex gap-1">
                          <button onClick={() => setShowLogoutConfirm(false)} className="btn btn-ghost btn-sm">No</button>
                          <button onClick={handleLogout} className="btn btn-ink btn-sm">Yes</button>
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      <div className="zigzag" aria-hidden="true" style={{ height: 8 }} />
    </header>
  );
}
