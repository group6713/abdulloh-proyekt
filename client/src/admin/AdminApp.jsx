import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ShoppingCart, Package, FolderTree, Settings, LogOut, ExternalLink, Menu, X, Lock, Eye, EyeOff, FileBarChart } from 'lucide-react';
import { api } from '../lib/api.js';
import { useDocumentTitle, useLockBody } from '../lib/hooks.js';
import { Logo, PageLoader, Spinner } from '../components/ui.jsx';
import { AuthProvider, ConfirmProvider, useAuth } from './shared.jsx';
import Dashboard from './Dashboard.jsx';
import AdminProducts from './AdminProducts.jsx';
import ProductForm from './ProductForm.jsx';
import AdminCategories from './AdminCategories.jsx';
import AdminOrders from './AdminOrders.jsx';
import AdminOrderDetail from './AdminOrderDetail.jsx';
import AdminSettings from './AdminSettings.jsx';
import AdminStats from './AdminStats.jsx';

function Login() {
  useDocumentTitle('Admin panelga kirish');
  const { admin, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (admin) return <Navigate to={location.state?.from || '/admin'} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(username.trim(), password);
      navigate(location.state?.from || '/admin', { replace: true });
    } catch (err) {
      setError(err.message);
      setPassword('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-mist px-4 py-10">
      <div className="w-full max-w-md animate-fade-up">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <form onSubmit={submit} className="rounded-3xl bg-white p-7 shadow-xl shadow-black/5 sm:p-9">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink text-white">
            <Lock size={20} />
          </span>
          <h1 className="mt-5 font-display text-3xl font-semibold">Admin panel</h1>
          <p className="mt-1 text-sm text-muted">Davom etish uchun login va parolni kiriting</p>

          <div className="mt-7 space-y-4">
            <div>
              <label htmlFor="u" className="label">Login</label>
              <input id="u" className="input" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
            </div>
            <div>
              <label htmlFor="p" className="label">Parol</label>
              <div className="relative">
                <input
                  id="p"
                  type={show ? 'text' : 'password'}
                  className="input pr-12"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoFocus
                />
                <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-mist" aria-label={show ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}>
                  {show ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
          </div>

          {error && <p className="mt-4 rounded-xl bg-mist p-3 text-sm font-medium text-red-600" role="alert">{error}</p>}

          <button type="submit" disabled={busy || !password} className="btn-primary mt-6 h-12 w-full">
            {busy && <Spinner size={16} />} Kirish
          </button>
        </form>
        <Link to="/" className="mt-6 block text-center text-sm text-muted hover:text-ink">← Saytga qaytish</Link>
      </div>
    </div>
  );
}

const NAV = [
  { to: '/admin', label: 'Boshqaruv paneli', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Buyurtmalar', icon: ShoppingCart, badge: true },
  { to: '/admin/products', label: 'Mahsulotlar', icon: Package },
  { to: '/admin/categories', label: 'Kategoriyalar', icon: FolderTree },
  { to: '/admin/stats', label: 'Hisobot', icon: FileBarChart },
  { to: '/admin/settings', label: 'Sozlamalar', icon: Settings },
];

function Layout() {
  const { admin, checking, logout } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [newCount, setNewCount] = useState(0);
  useLockBody(open);

  useEffect(() => setOpen(false), [location.pathname]);

  // Poll new-order count for the sidebar badge
  useEffect(() => {
    if (!admin) return undefined;
    let alive = true;
    const load = () =>
      api('/orders?status=new&limit=1', { auth: true })
        .then((r) => alive && setNewCount(r.counts?.new || 0))
        .catch(() => {});
    load();
    const t = setInterval(load, 60000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [admin, location.pathname]);

  if (checking) return <PageLoader />;
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-6 py-6">
        <Link to="/admin"><Logo light /></Link>
        <button type="button" className="text-white/70 lg:hidden" onClick={() => setOpen(false)} aria-label="Yopish"><X size={22} /></button>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {NAV.map(({ to, label, icon: Icon, end, badge }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${isActive ? 'bg-white text-ink' : 'text-white/70 hover:bg-white/10 hover:text-white'}`
            }
          >
            <Icon size={18} strokeWidth={1.8} />
            <span className="flex-1">{label}</span>
            {badge && newCount > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-bold text-ink ring-1 ring-ink/10">{newCount}</span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-1 border-t border-white/10 p-3">
        <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-white/70 transition hover:bg-white/10 hover:text-white">
          <ExternalLink size={18} /> Saytni ko‘rish
        </a>
        <button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-white/70 transition hover:bg-white/10 hover:text-white">
          <LogOut size={18} /> Chiqish
        </button>
        <p className="px-4 pt-2 text-xs text-white/40">Kirgan: {admin.username}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-mist">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-ink lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Yopish" className="absolute inset-0 animate-fade-in bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 animate-slide-in-left bg-ink">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur lg:hidden">
          <button type="button" className="icon-btn" onClick={() => setOpen(true)} aria-label="Menyu"><Menu size={22} /></button>
          <Logo compact />
          <span className="font-semibold">Admin</span>
          {newCount > 0 && (
            <Link to="/admin/orders?status=new" className="ml-auto rounded-full bg-ink px-3 py-1 text-xs font-semibold text-white">
              {newCount} yangi
            </Link>
          )}
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default function AdminApp() {
  return (
    <AuthProvider>
      <ConfirmProvider>
        <Routes>
          <Route path="login" element={<Login />} />
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="orders/:id" element={<AdminOrderDetail />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="products/new" element={<ProductForm key="new" />} />
            <Route path="products/:id" element={<ProductForm key="edit" />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="stats" element={<AdminStats />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>
        </Routes>
      </ConfirmProvider>
    </AuthProvider>
  );
}
