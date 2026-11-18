import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, ImagePlus, X, ArrowLeft, ArrowRight, Star } from 'lucide-react';
import { api, getToken, setToken } from '../lib/api.js';
import { ORDER_STATUS } from '../lib/constants.js';
import { useLockBody } from '../lib/hooks.js';
import { SmartImage, Spinner } from '../components/ui.jsx';
import { useToast } from '../context/ToastContext.jsx';

/* ---------------- Auth ---------------- */
const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    api('/auth/me', { auth: true })
      .then((r) => setAdmin(r.admin))
      .catch(() => setAdmin(null))
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    const onLogout = () => setAdmin(null);
    window.addEventListener('cds:admin-logout', onLogout);
    return () => window.removeEventListener('cds:admin-logout', onLogout);
  }, []);

  const login = useCallback(async (username, password) => {
    const r = await api('/auth/login', { method: 'POST', body: { username, password } });
    setToken(r.token);
    setAdmin(r.admin);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setAdmin(null);
  }, []);

  return <AuthCtx.Provider value={{ admin, checking, login, logout }}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);

/* ---------------- UI bits ---------------- */
export function StatusBadge({ status }) {
  const s = ORDER_STATUS[status] || { label: status, className: 'bg-mist' };
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${s.className}`}>{s.label}</span>;
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <label className={`inline-flex cursor-pointer select-none items-center gap-3 ${disabled ? 'opacity-50' : ''}`}>
      <span className="relative">
        <input type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        <span className="block h-6 w-11 rounded-full bg-line transition peer-checked:bg-ink peer-focus-visible:ring-4 peer-focus-visible:ring-ink/10" />
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
      {label && <span className="text-sm font-medium">{label}</span>}
    </label>
  );
}

const ConfirmCtx = createContext(null);

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null);
  const resolver = useRef(null);
  useLockBody(Boolean(state));

  const confirm = useCallback(
    (opts) =>
      new Promise((resolve) => {
        resolver.current = resolve;
        setState(opts);
      }),
    []
  );
  const close = (v) => {
    resolver.current?.(v);
    setState(null);
  };

  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      {state && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center p-4 sm:items-center" role="alertdialog" aria-modal="true">
          <button type="button" aria-label="Yopish" className="absolute inset-0 animate-fade-in bg-black/50" onClick={() => close(false)} />
          <div className="relative w-full max-w-md animate-fade-up rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-mist">
              <AlertTriangle size={22} />
            </span>
            <h3 className="mt-5 text-lg font-bold">{state.title}</h3>
            {state.text && <p className="mt-2 text-sm leading-relaxed text-muted">{state.text}</p>}
            <div className="mt-7 grid grid-cols-2 gap-3">
              <button type="button" className="btn-soft" onClick={() => close(false)} autoFocus>
                Bekor qilish
              </button>
              <button type="button" className="btn-primary" onClick={() => close(true)}>
                {state.confirmText || 'Tasdiqlash'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmCtx.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmCtx);

/* ---------------- Image upload ---------------- */
export async function uploadFiles(files) {
  const fd = new FormData();
  [...files].slice(0, 10).forEach((f) => fd.append('images', f));
  const r = await api('/upload', { method: 'POST', auth: true, formData: fd });
  return r.images;
}

export function ImageManager({ images, onChange, max = 12, single = false }) {
  const toast = useToast();
  const [uploading, setUploading] = useState(false);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef(null);

  const handle = async (fileList) => {
    const files = [...fileList].filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    const room = single ? 1 : max - images.length;
    if (room <= 0) {
      toast.error(`Ko‘pi bilan ${max} ta rasm qo‘shish mumkin`);
      return;
    }
    const tooBig = files.find((f) => f.size > 8 * 1024 * 1024);
    if (tooBig) {
      toast.error(`“${tooBig.name}” hajmi 8 MB dan katta`);
      return;
    }
    setUploading(true);
    try {
      const uploaded = await uploadFiles(files.slice(0, room));
      onChange(single ? uploaded.slice(0, 1) : [...images, ...uploaded]);
      toast.success(`${uploaded.length} ta rasm yuklandi`);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const move = (i, d) => {
    const next = [...images];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const makeMain = (i) => {
    const next = [...images];
    const [it] = next.splice(i, 1);
    onChange([it, ...next]);
  };

  return (
    <div>
      <div className={`grid gap-3 ${single ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'}`}>
        {images.map((im, i) => (
          <div key={im.publicId || im.url} className="group relative overflow-hidden rounded-xl border border-line">
            <SmartImage src={im.url} alt="" width={400} className="aspect-square w-full" />
            {!single && i === 0 && (
              <span className="absolute left-2 top-2 rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold text-white">Asosiy</span>
            )}
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/70 to-transparent p-2">
              {!single ? (
                <div className="flex gap-1">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 disabled:opacity-30" aria-label="Chapga">
                    <ArrowLeft size={13} />
                  </button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1} className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 disabled:opacity-30" aria-label="O‘ngga">
                    <ArrowRight size={13} />
                  </button>
                  {i !== 0 && (
                    <button type="button" onClick={() => makeMain(i)} className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90" aria-label="Asosiy qilish" title="Asosiy qilish">
                      <Star size={13} />
                    </button>
                  )}
                </div>
              ) : <span />}
              <button type="button" onClick={() => onChange(images.filter((_, k) => k !== i))} className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-ink" aria-label="Rasmni olib tashlash">
                <X size={14} />
              </button>
            </div>
          </div>
        ))}

        {(single ? images.length === 0 : images.length < max) && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files); }}
            disabled={uploading}
            className={`flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-sm transition ${drag ? 'border-ink bg-mist' : 'border-line hover:border-ink hover:bg-mist/50'}`}
          >
            {uploading ? <Spinner size={22} /> : <ImagePlus size={24} strokeWidth={1.5} />}
            <span className="px-2 text-center font-medium">{uploading ? 'Yuklanmoqda…' : single ? 'Rasm yuklash' : 'Rasm qo‘shish'}</span>
            {!uploading && <span className="text-[11px] text-muted">JPG, PNG, WEBP · 8 MB gacha</span>}
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        multiple={!single}
        className="hidden"
        onChange={(e) => handle(e.target.files)}
      />
    </div>
  );
}
