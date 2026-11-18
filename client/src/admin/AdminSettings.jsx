import { useEffect, useState } from 'react';
import { Plus, Trash2, Save, KeyRound, ImageIcon, Info } from 'lucide-react';
import { api, setToken } from '../lib/api.js';
import { useDocumentTitle } from '../lib/hooks.js';
import { useStore } from '../context/StoreContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { SmartImage, Spinner } from '../components/ui.jsx';
import { PageHeader, uploadFiles } from './shared.jsx';

function Section({ title, desc, children }) {
  return (
    <section className="rounded-2xl bg-white p-5 sm:p-6">
      <h2 className="font-semibold">{title}</h2>
      {desc && <p className="mt-1 text-xs text-muted">{desc}</p>}
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}

function Input({ label, hint, ...props }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input className="input" {...props} />
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

// Users often paste the whole <iframe ...> code — take the src out of it
function extractSrc(value) {
  const m = String(value).match(/src=["']([^"']+)["']/i);
  return (m ? m[1] : value).trim();
}

function PasswordForm() {
  const toast = useToast();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (f.newPassword.length < 6) return toast.error('Yangi parol kamida 6 ta belgi bo‘lsin');
    if (f.newPassword !== f.confirm) return toast.error('Yangi parollar mos kelmadi');
    setBusy(true);
    try {
      const r = await api('/auth/password', { method: 'PUT', auth: true, body: { currentPassword: f.currentPassword, newPassword: f.newPassword } });
      setToken(r.token);
      setF({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Parol yangilandi. Boshqa qurilmalardagi sessiyalar yopildi');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  return (
    <form onSubmit={submit}>
      <Section title="Parolni o‘zgartirish" desc="Parol serverda bcrypt bilan xeshlangan holda saqlanadi.">
        <Input label="Joriy parol" type="password" autoComplete="current-password" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} required />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Yangi parol" type="password" autoComplete="new-password" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} required minLength={6} />
          <Input label="Yangi parolni takrorlang" type="password" autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} required />
        </div>
        <button type="submit" disabled={busy} className="btn-primary btn-sm">
          {busy ? <Spinner size={14} /> : <KeyRound size={14} />} Parolni yangilash
        </button>
      </Section>
    </form>
  );
}

export default function AdminSettings() {
  useDocumentTitle('Admin — Sozlamalar');
  const { settings, setSettings } = useStore();
  const toast = useToast();
  const [f, setF] = useState(null);
  const [saving, setSaving] = useState(false);
  const [heroUploading, setHeroUploading] = useState(false);

  useEffect(() => {
    api('/settings').then((s) => setF(s)).catch(() => setF(settings));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!f) return <div className="flex justify-center py-20"><Spinner size={26} /></div>;

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setHour = (i, k, v) => setF({ ...f, workingHours: f.workingHours.map((h, j) => (j === i ? { ...h, [k]: v } : h)) });

  const uploadHero = async (file) => {
    if (!file) return;
    setHeroUploading(true);
    try {
      const [im] = await uploadFiles([file]);
      setF((x) => ({ ...x, heroImage: im.url }));
      toast.success('Rasm yuklandi. “Saqlash” tugmasini bosing');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setHeroUploading(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = { ...f, mapEmbed: extractSrc(f.mapEmbed || '') };
      const s = await api('/settings', { method: 'PUT', auth: true, body });
      setF(s);
      setSettings((prev) => ({ ...prev, ...s }));
      toast.success('Sozlamalar saqlandi');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Sozlamalar" subtitle="Aloqa ma’lumotlari, ish vaqti va sayt matnlari" />
      <form onSubmit={save} className="space-y-4">
        <Section title="Aloqa ma’lumotlari">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Asosiy telefon" value={f.phone} onChange={set('phone')} placeholder="+998 90 123 45 67" />
            <Input label="Qo‘shimcha telefon" value={f.phone2} onChange={set('phone2')} placeholder="Ixtiyoriy" />
            <Input label="Telegram havolasi" value={f.telegram} onChange={set('telegram')} placeholder="https://t.me/username" />
            <Input label="Instagram havolasi" value={f.instagram} onChange={set('instagram')} placeholder="https://instagram.com/username" />
            <Input label="Email" type="email" value={f.email} onChange={set('email')} placeholder="Ixtiyoriy" />
            <Input label="Manzil" value={f.address} onChange={set('address')} />
          </div>
          <Input label="Yetkazib berish haqida qisqa matn" value={f.deliveryNote} onChange={set('deliveryNote')} hint="Mahsulot sahifasida ko‘rinadi" />
        </Section>

        <Section title="Xarita" desc="Yandex yoki Google xaritalaridan foydalaning.">
          <Input label="Xarita havolasi (yangi oynada ochiladi)" value={f.mapUrl} onChange={set('mapUrl')} placeholder="https://yandex.uz/maps/..." />
          <div>
            <label className="label">Saytga joylanadigan xarita (embed)</label>
            <textarea rows={2} className="input resize-none font-mono text-xs" value={f.mapEmbed} onChange={set('mapEmbed')} placeholder="https://yandex.uz/map-widget/v1/?... yoki <iframe src=...> kodi" />
            <p className="mt-1 flex items-start gap-1.5 text-xs text-muted">
              <Info size={13} className="mt-px shrink-0" />
              Yandex xaritalar: joyni toping → “Ulashish” → “Kartani saytga joylash” → kodni shu yerga qo‘ying. Google: “Ulashish” → “Xaritani joylashtirish”.
            </p>
          </div>
        </Section>

        <Section title="Ish vaqti">
          {f.workingHours.map((h, i) => (
            <div key={i} className="flex gap-2">
              <input className="input flex-1" value={h.days} onChange={(e) => setHour(i, 'days', e.target.value)} placeholder="Dushanba – Juma" />
              <input className="input w-40" value={h.time} onChange={(e) => setHour(i, 'time', e.target.value)} placeholder="09:00 – 18:00" />
              <button type="button" onClick={() => setF({ ...f, workingHours: f.workingHours.filter((_, j) => j !== i) })} className="icon-btn h-12 w-12 shrink-0" aria-label="O‘chirish"><Trash2 size={16} /></button>
            </div>
          ))}
          {f.workingHours.length < 10 && (
            <button type="button" onClick={() => setF({ ...f, workingHours: [...f.workingHours, { days: '', time: '' }] })} className="btn-soft btn-sm">
              <Plus size={14} /> Qator qo‘shish
            </button>
          )}
        </Section>

        <Section title="Bosh sahifa rasmi" desc="Katta, sifatli rasm tavsiya etiladi (kamida 1920px kenglikda).">
          <div className="grid gap-4 sm:grid-cols-[240px_1fr]">
            <SmartImage src={f.heroImage} alt="" width={600} className="aspect-video rounded-xl" />
            <div className="space-y-3">
              <label className="btn-soft btn-sm cursor-pointer">
                {heroUploading ? <Spinner size={14} /> : <ImageIcon size={14} />} Rasm yuklash
                <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadHero(e.target.files?.[0])} />
              </label>
              <Input label="yoki rasm havolasi" value={f.heroImage} onChange={set('heroImage')} placeholder="https://..." />
            </div>
          </div>
        </Section>

        <Section title="“Biz haqimizda” bo‘limi">
          <Input label="Sarlavha" value={f.aboutTitle} onChange={set('aboutTitle')} />
          <div>
            <label className="label">Matn</label>
            <textarea rows={8} className="input leading-relaxed" value={f.aboutText} onChange={set('aboutText')} />
            <p className="mt-1 text-xs text-muted">Xatboshilarni bo‘sh qator bilan ajrating.</p>
          </div>
        </Section>

        <div className="sticky bottom-4 z-10 flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary h-12 px-8 shadow-xl">
            {saving ? <Spinner size={16} /> : <Save size={16} />} Saqlash
          </button>
        </div>
      </form>

      <div className="mt-8">
        <PasswordForm />
      </div>
    </>
  );
}
