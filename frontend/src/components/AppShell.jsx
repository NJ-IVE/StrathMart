import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, matchPath, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Icon, LogoMark } from './ui';

// Page titles shown in the top bar, first match wins.
const TITLES = [
  ['/', ''],
  ['/listings', 'Browse'],
  ['/listings/my', 'My listings'],
  ['/listings/create', 'New listing'],
  ['/listings/:listingId/edit', 'Edit listing'],
  ['/listings/:listingId', 'Listing'],
  ['/chat/:listingId', 'Chat'],
  ['/conversations', 'Messages'],
  ['/transaction/:transactionId', 'Payment'],
  ['/profile/:userId', 'Profile'],
  ['/admin', 'Admin'],
  ['/admin/analytics', 'Analytics'],
  ['/account', 'Settings'],
  ['/register/buyer', 'Join StrathMart'],
  ['/register/seller', 'Become a seller'],
  ['/forgot-password', 'Account recovery'],
  ['/reset-password', 'Account recovery'],
];

function pageTitle(pathname) {
  for (const [pattern, title] of TITLES) {
    if (matchPath({ path: pattern, end: true }, pathname)) return title;
  }
  return '';
}

function navItems(user, role) {
  const items = [{ to: '/listings', label: 'Browse', icon: 'grid', end: true }];
  if (user && role === 'seller') {
    items.push(
      { to: '/listings/my', label: 'My listings', icon: 'box' },
      { to: '/conversations', label: 'Messages', icon: 'chat' },
    );
  }
  if (user && role === 'admin') {
    items.push(
      { to: '/admin', label: 'Dashboard', icon: 'shield', end: true },
      { to: '/admin/analytics', label: 'Analytics', icon: 'chart' },
    );
  }
  if (user) {
    items.push(
      { to: `/profile/${user.id}`, label: 'Profile', icon: 'user' },
      { to: '/account', label: 'Settings', icon: 'settings' },
    );
  }
  return items;
}

// Sidebar link: the current page is a raised white tab, as in the reference layout.
function sideCls({ isActive }) {
  return `flex min-h-[48px] items-center gap-3 rounded-2xl px-4 text-[15px] font-semibold transition ${
    isActive
      ? 'bg-card text-ink shadow-[0_1px_2px_rgba(15,29,51,0.06),0_8px_20px_-10px_rgba(15,29,51,0.25)]'
      : 'text-ink/65 hover:bg-card/60 hover:text-ink'
  }`;
}

// Phone bottom bar: Njia's nav panel, with the tilted marigold sticker on the current tab.
function bottomCls({ isActive }) {
  return `flex min-w-[64px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-bold transition ${
    isActive ? 'bg-accent text-ink -rotate-3 shadow-[0_2px_0_rgba(0,0,0,0.35)]' : 'text-cream/80'
  }`;
}

function circleCls({ isActive }) {
  return `relative inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full transition ${
    isActive ? 'bg-ink text-cream' : 'bg-card text-ink shadow-[0_1px_2px_rgba(15,29,51,0.06)] ring-1 ring-ink/[0.08] hover:ring-ink/30'
  }`;
}

function AccountMenu({ user, onSignOut }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e) {
      if (ref.current && !ref.current.contains(e.target)) { setOpen(false); setConfirm(false); }
    }
    function onKey(e) {
      if (e.key === 'Escape') { setOpen(false); setConfirm(false); }
    }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const initial = user.full_name?.[0]?.toUpperCase() || '?';

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => { setOpen((o) => !o); setConfirm(false); }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="flex h-11 w-11 items-center justify-center rounded-full bg-accent font-display text-lg font-extrabold text-ink ring-[3px] ring-card shadow-[0_2px_8px_rgba(15,29,51,0.18)] transition hover:-rotate-6"
      >
        {initial}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-[54px] z-50 w-64 rounded-card bg-card p-2 shadow-float ring-1 ring-ink/[0.08]">
          <div className="px-3 py-2.5">
            <p className="font-display text-base font-bold text-ink">{user.full_name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <div className="my-1 h-px bg-line" />
          <Link role="menuitem" to={`/profile/${user.id}`} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold text-ink hover:bg-soft">
            <Icon name="user" size={18} /> My profile
          </Link>
          <Link role="menuitem" to="/account" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold text-ink hover:bg-soft">
            <Icon name="settings" size={18} /> Account settings
          </Link>
          <div className="my-1 h-px bg-line" />
          {!confirm ? (
            <button role="menuitem" onClick={() => setConfirm(true)} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-semibold text-danger hover:bg-danger-soft">
              <Icon name="logout" size={18} /> Sign out
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-2xl bg-soft px-3 py-2">
              <span className="text-sm font-semibold text-ink">Sign out?</span>
              <span className="flex gap-1">
                <button onClick={() => setConfirm(false)} className="btn btn-ghost btn-sm">No</button>
                <button onClick={onSignOut} className="btn btn-ink btn-sm">Yes</button>
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AppShell({ children }) {
  const { user, role, logout } = useAuth();
  const [query, setQuery] = useState('');
  const [sidebarConfirm, setSidebarConfirm] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const title = pageTitle(pathname);
  const items = navItems(user, role);
  const onFeed = pathname === '/listings';

  function handleSignOut() {
    logout();
    setSidebarConfirm(false);
    navigate('/');
  }

  function handleSearch(e) {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/listings?q=${encodeURIComponent(q)}` : '/listings');
  }

  return (
    <div className="min-h-screen bg-cream">
      {/* Sidebar (tablet and up) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-ink/[0.06] bg-cream px-4 pb-5 pt-5 md:flex">
        <Link to="/" className="flex items-center gap-3 px-2" aria-label="StrathMart home">
          <LogoMark size={42} />
          <span className="font-display text-[22px] font-extrabold tracking-tight text-ink">StrathMart</span>
        </Link>

        <nav className="mt-10 flex flex-col gap-1.5" aria-label="Main">
          {items.map((it) => (
            <NavLink key={it.to} to={it.to} end={it.end} className={sideCls}>
              <Icon name={it.icon} size={20} />
              {it.label}
            </NavLink>
          ))}
        </nav>

        {user && role === 'seller' && (
          <Link to="/listings/create" className="mt-6 flex items-center gap-3 rounded-2xl border-2 border-dashed border-ink/25 px-4 py-3 text-sm font-semibold text-ink transition hover:border-ink/50">
            <Icon name="plus" size={18} strokeWidth={2.4} /> List an item
          </Link>
        )}

        <div className="mt-auto flex flex-col gap-4">
          <div className="zigzag" aria-hidden="true" style={{ height: 8 }} />
          {user ? (
            <div className="flex items-center gap-3 rounded-2xl bg-card p-2.5 pr-2 shadow-[0_1px_2px_rgba(15,29,51,0.05)]">
              <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-accent font-display text-base font-extrabold text-ink">
                {user.full_name?.[0]?.toUpperCase() || '?'}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-sm font-bold text-ink">{user.full_name}</p>
                <p className="text-xs capitalize text-muted">{role}</p>
              </div>
              {!sidebarConfirm ? (
                <button onClick={() => setSidebarConfirm(true)} aria-label="Sign out" title="Sign out" className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition hover:bg-danger-soft hover:text-danger">
                  <Icon name="logout" size={18} />
                </button>
              ) : (
                <span className="flex gap-1">
                  <button onClick={() => setSidebarConfirm(false)} className="rounded-full px-2 py-1 text-xs font-bold text-muted hover:text-ink">No</button>
                  <button onClick={handleSignOut} className="rounded-full bg-ink px-2.5 py-1 text-xs font-bold text-cream">Sign out</button>
                </span>
              )}
            </div>
          ) : (
            <div className="rounded-card bg-ink p-4 text-cream">
              <p className="font-display text-lg font-bold leading-tight">Karibu!</p>
              <p className="mt-1 text-xs text-cream/75">Sign in with your Strathmore email to chat and buy.</p>
              <a href="/#signin" className="btn btn-accent btn-sm mt-3 w-full">Sign in</a>
            </div>
          )}
        </div>
      </aside>

      <div className="flex min-h-screen flex-col md:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-cream/90 backdrop-blur">
          <div className="flex h-16 max-w-[1240px] items-center gap-3 px-4 md:h-20 md:px-8">
            <Link to="/" className="md:hidden" aria-label="StrathMart home">
              <LogoMark size={36} />
            </Link>
            {title && <p className="truncate font-display text-2xl font-extrabold tracking-tight text-ink md:text-[32px]">{title}</p>}

            <div className="ml-auto flex items-center gap-2">
              {!onFeed && (
                <form onSubmit={handleSearch} className="relative hidden lg:block" role="search">
                  <Icon name="search" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search listings…"
                    aria-label="Search listings"
                    className="h-12 w-72 rounded-full bg-card pl-11 pr-4 text-sm text-ink shadow-[0_1px_2px_rgba(15,29,51,0.05)] ring-1 ring-ink/[0.08] placeholder:text-muted/80 focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </form>
              )}

              {!user && (
                <>
                  <Link to="/register/buyer" className="btn btn-ghost hidden sm:inline-flex">Register</Link>
                  <a href="/#signin" className="btn btn-ink">Sign in</a>
                </>
              )}

              {user && role === 'seller' && (
                <>
                  <Link to="/listings/create" className="btn btn-ink h-12 px-6">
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
                  <NavLink to="/account" className={(s) => `${circleCls(s)} hidden sm:inline-flex`} aria-label="Settings" title="Settings">
                    <Icon name="settings" size={19} />
                  </NavLink>
                  <AccountMenu user={user} onSignOut={handleSignOut} />
                </>
              )}
            </div>
          </div>
        </header>

        <main className="w-full max-w-[1240px] flex-1 pb-24 md:pb-0">{children}</main>
      </div>

      {/* Phone bottom bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 bg-ink md:hidden" aria-label="Main">
        <div className="zigzag" aria-hidden="true" style={{ height: 8 }} />
        <div className="flex items-stretch gap-1 px-2 pb-[max(10px,env(safe-area-inset-bottom))] pt-1.5">
          {items.slice(0, 5).map((it) => (
            <NavLink key={it.to} to={it.to} end={it.end} className={bottomCls}>
              <Icon name={it.icon} size={20} />
              {it.label}
            </NavLink>
          ))}
          {!user && (
            <a href="/#signin" className="flex min-w-[64px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-bold text-cream/80">
              <Icon name="user" size={20} />
              Sign in
            </a>
          )}
        </div>
      </nav>
    </div>
  );
}
