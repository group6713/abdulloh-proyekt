import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, ShoppingBag, Menu, X, Phone, Clock, ChevronRight } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useLockBody } from '../lib/hooks.js';
import { telHref } from '../lib/format.js';
import { Logo, TelegramIcon, InstagramIcon } from './ui.jsx';

const NAV = [
  { to: '/', label: 'Bosh sahifa', end: true },
  { to: '/products', label: 'Mahsulotlar' },
  { to: '/about', label: 'Biz haqimizda' },
  { to: '/contacts', label: 'Aloqa' },
  { to: '/admin/login', label: 'Admin', requireFreshLogin: true },
];

function SearchForm({ onDone, autoFocus = false, className = '' }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const location = useLocation();
  const [q, setQ] = useState('');

  useEffect(() => {
    if (location.pathname === '/products') setQ(params.get('q') || '');
  }, [location.pathname, params]);

  const submit = (e) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (q.trim()) next.set('q', q.trim());
    const cat = location.pathname === '/products' ? params.get('category') : null;
    if (cat) next.set('category', cat);
    navigate(`/products${next.toString() ? `?${next}` : ''}`);
    onDone?.();
  };

  return (
    <form onSubmit={submit} role="search" className={`relative ${className}`}>
      <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoFocus={autoFocus}
        placeholder="Mahsulot qidirish..."
        aria-label="Mahsulot qidirish"
        className="h-11 w-full rounded-full border border-line bg-mist/60 pl-11 pr-4 text-sm outline-none transition focus:border-ink focus:bg-white"
      />
    </form>
  );
}

export default function Header() {
  const { count } = useCart();
  const { logout } = useAuth();
  const { settings, categories } = useStore();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [bump, setBump] = useState(false);
  const location = useLocation();
  const [params] = useSearchParams();
  const activeCat = location.pathname === '/products' ? params.get('category') : null;

  useLockBody(open);

  useEffect(() => setOpen(false), [location.pathname, location.search]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!count) return undefined;
    setBump(true);
    const t = setTimeout(() => setBump(false), 400);
    return () => clearTimeout(t);
  }, [count]);

  const firstHours = settings.workingHours?.[0];

  return (
    <>
      {/* Top bar */}
      <div className="hidden bg-ink text-white/80 md:block">
        <div className="container-x flex h-9 items-center justify-between text-xs">
          <div className="flex items-center gap-6">
            {settings.phone && (
              <a href={telHref(settings.phone)} className="flex items-center gap-2 transition hover:text-white">
                <Phone size={13} /> {settings.phone}
              </a>
            )}
            {firstHours && (
              <span className="flex items-center gap-2">
                <Clock size={13} /> {firstHours.days}: {firstHours.time}
              </span>
            )}
          </div>
          <div className="flex items-center gap-4">
            {settings.telegram && (
              <a href={settings.telegram} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 transition hover:text-white">
                <TelegramIcon size={14} /> Telegram
              </a>
            )}
            {settings.instagram && (
              <a href={settings.instagram} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 transition hover:text-white">
                <InstagramIcon size={14} /> Instagram
              </a>
            )}
          </div>
        </div>
      </div>

      <header
        className={`sticky top-0 z-40 border-b bg-white/90 backdrop-blur-xl transition-shadow duration-300 ${
          scrolled ? 'border-line shadow-[0_8px_30px_-12px_rgba(0,0,0,0.12)]' : 'border-transparent'
        }`}
      >
        <div className="container-x flex h-16 items-center gap-4 lg:h-[76px]">
          <button type="button" className="icon-btn -ml-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Menyuni ochish">
            <Menu size={22} />
          </button>

          <Link to="/" className="shrink-0" aria-label="CORNICE DECOR STORE — bosh sahifa">
            <Logo />
          </Link>

          <nav className="ml-4 hidden items-center gap-0.5 lg:flex xl:ml-8 xl:gap-1">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                onClick={() => {
                  if (n.requireFreshLogin) logout();
                }}
                className={({ isActive }) =>
                  `relative whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium transition xl:px-4 ${
                    isActive ? 'text-ink' : 'text-muted hover:text-ink'
                  } after:absolute after:bottom-0.5 after:left-1/2 after:h-[2px] after:-translate-x-1/2 after:rounded-full after:bg-ink after:transition-all ${
                    isActive ? 'after:w-5' : 'after:w-0'
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <SearchForm className="hidden w-64 md:block lg:w-52 xl:w-80" />
            <Link
              to="/cart"
              className="relative flex h-11 items-center gap-2 rounded-full bg-ink pl-4 pr-4 text-sm font-semibold text-white transition hover:bg-graphite"
              aria-label={`Savat, ${count} ta mahsulot`}
            >
              <ShoppingBag size={18} />
              <span className="hidden sm:inline">Savat</span>
              <span
                className={`flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-bold text-ink ${
                  bump ? 'animate-pop' : ''
                }`}
              >
                {count > 99 ? '99+' : count}
              </span>
            </Link>
          </div>
        </div>

        {/* Mobile search */}
        <div className="container-x pb-3 md:hidden">
          <SearchForm />
        </div>

        {/* Category menu */}
        <div className="border-t border-line/70">
          <div className="container-x">
            <ul className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto py-2">
              <li>
                <Link
                  to="/products"
                  className={`block whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] font-medium transition ${
                    location.pathname === '/products' && !activeCat ? 'bg-ink text-white' : 'text-muted hover:bg-mist hover:text-ink'
                  }`}
                >
                  Barchasi
                </Link>
              </li>
              {categories.map((c) => {
                const isActive = activeCat === c.slug || c.subcategories?.some((s) => s.slug === activeCat);
                return (
                  <li key={c._id}>
                    <Link
                      to={`/products?category=${c.slug}`}
                      className={`block whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] font-medium transition ${
                        isActive ? 'bg-ink text-white' : 'text-muted hover:bg-mist hover:text-ink'
                      }`}
                    >
                      {c.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menyu">
          <button type="button" className="absolute inset-0 animate-fade-in bg-black/50" onClick={() => setOpen(false)} aria-label="Yopish" />
          <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm animate-slide-in-left flex-col overflow-y-auto bg-white">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <Logo />
              <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="Menyuni yopish">
                <X size={22} />
              </button>
            </div>
            <div className="p-5">
              <SearchForm onDone={() => setOpen(false)} />
            </div>
            <nav className="px-3">
              {NAV.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.end}
                  onClick={() => {
                    if (n.requireFreshLogin) logout();
                  }}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-xl px-3 py-3.5 text-[15px] font-semibold ${
                      isActive ? 'bg-mist text-ink' : 'text-graphite'
                    }`
                  }
                >
                  {n.label} <ChevronRight size={16} className="text-muted" />
                </NavLink>
              ))}
            </nav>
            <div className="mt-4 border-t border-line px-6 pt-5">
              <p className="eyebrow mb-3">Kategoriyalar</p>
              <ul className="space-y-1">
                {categories.map((c) => (
                  <li key={c._id}>
                    <Link to={`/products?category=${c.slug}`} className="flex items-center justify-between py-2 text-sm text-graphite">
                      {c.name}
                      <span className="text-xs text-muted">
                        {c.subcategories?.length ? `${c.subcategories.length} ta` : c.productCount}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-auto space-y-3 bg-mist p-6 text-sm">
              {settings.phone && (
                <a href={telHref(settings.phone)} className="flex items-center gap-3 font-semibold">
                  <Phone size={16} /> {settings.phone}
                </a>
              )}
              <div className="flex gap-2 pt-1">
                {settings.telegram && (
                  <a href={settings.telegram} target="_blank" rel="noreferrer" className="btn-primary btn-sm flex-1">
                    <TelegramIcon size={15} /> Telegram
                  </a>
                )}
                {settings.instagram && (
                  <a href={settings.instagram} target="_blank" rel="noreferrer" className="btn-outline btn-sm flex-1">
                    <InstagramIcon size={15} /> Instagram
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
