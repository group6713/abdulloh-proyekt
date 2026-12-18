import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Eye, EyeOff } from 'lucide-react';
import { getToken } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useDocumentTitle } from '../lib/hooks.js';
import { Logo, PageLoader, Spinner } from '../components/ui.jsx';

export default function AdminLogin() {
  useDocumentTitle('Admin panelga kirish');
  const { admin, checking, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (checking) return <PageLoader />;

  const redirectTo =
    location.state?.from && location.state.from !== '/admin/login' ? location.state.from : '/admin';

  if (getToken() && admin) return <Navigate to={redirectTo} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(username.trim(), password);
      navigate(redirectTo, { replace: true });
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
              <input
                id="u"
                className="input"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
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
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-mist"
                  aria-label={show ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
                >
                  {show ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-xl bg-mist p-3 text-sm font-medium text-red-600" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy || !password} className="btn-primary mt-6 h-12 w-full">
            {busy && <Spinner size={16} />} Kirish
          </button>
        </form>
        <Link to="/" className="mt-6 block text-center text-sm text-muted hover:text-ink">
          ← Saytga qaytish
        </Link>
      </div>
    </div>
  );
}
