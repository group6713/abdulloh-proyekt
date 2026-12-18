import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatPhoneInput, formatPrice } from '../lib/format.js';
import { REGIONS } from '../lib/constants.js';
import { useDocumentTitle } from '../lib/hooks.js';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { SmartImage, Spinner } from '../components/ui.jsx';

const OPERATOR = /^(20|33|50|55|61|62|65|66|67|69|70|71|72|73|74|75|76|77|78|79|88|90|91|93|94|95|97|98|99)\d{7}$/;

function validate(f) {
  const e = {};
  if (f.fullName.trim().split(/\s+/).filter(Boolean).length < 2 || f.fullName.trim().length < 4) e.fullName = 'Ism va familiyani to‘liq kiriting';
  if (!OPERATOR.test(f.phone)) e.phone = 'To‘g‘ri telefon raqam kiriting. Masalan: 90 123 45 67';
  if (f.age !== '') {
    const a = Number(f.age);
    if (!Number.isInteger(a) || a < 14 || a > 110) e.age = 'Yosh 14 dan 110 gacha bo‘lishi kerak';
  }
  if (!f.address.trim() || f.address.trim().length < 3) e.address = 'Yetkazib berish manzilini kiriting';
  if (!f.region) e.region = 'Viloyat yoki shaharni tanlang';
  if (!f.street.trim() || f.street.trim().length < 3) e.street = 'Mahalla, ko‘cha va uy raqamini kiriting';
  return e;
}

function Field({ label, error, hint, optional, children, id }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label} {optional ? <span className="font-normal text-muted">(ixtiyoriy)</span> : <span className="text-red-600">*</span>}
      </label>
      {children}
      {error ? <p className="field-error">{error}</p> : hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export default function Checkout() {
  useDocumentTitle('Buyurtma berish');
  const { items, total, count, clear, sync } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', phone: '', age: '', address: '', region: '', street: '', notes: '' });
  const [website, setWebsite] = useState(''); // honeypot
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [done, setDone] = useState(false);

  // Make sure quantities still fit the warehouse before the customer submits
  useEffect(() => {
    sync()
      .then(({ removed, reduced }) => {
        const msgs = [];
        if (removed.length) msgs.push(`Tugagan mahsulotlar savatdan olib tashlandi: ${removed.join(', ')}`);
        reduced.forEach((r) => msgs.push(`“${r.name}”: omborda faqat ${r.quantity} ta qolgan, miqdor kamaytirildi`));
        if (msgs.length) toast.error(msgs.join('. '));
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sync]);

  if (!items.length && !done) return <Navigate to="/cart" replace />;

  const set = (k) => (e) => {
    let v = e.target.value;
    if (k === 'phone') {
      v = v.replace(/\D/g, '');
      if (v.length > 9 && v.startsWith('998')) v = v.slice(3); // pasted with country code
      v = v.slice(0, 9);
    }
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setServerError('');
    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length) {
      document.getElementById(`f-${Object.keys(v)[0]}`)?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const res = await api('/orders', {
        method: 'POST',
        body: {
          website,
          customer: { ...form, phone: `+998${form.phone}`, age: form.age === '' ? undefined : Number(form.age) },
          // Only ids and quantities are sent — the server looks up real prices
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        },
      });
      setDone(true);
      clear();
      toast.success('Buyurtmangiz muvaffaqiyatli qabul qilindi!');
      navigate(`/order-success/${res.orderNumber}`, { replace: true, state: { order: res, name: form.fullName } });
    } catch (err) {
      if (err.errors && Object.keys(err.errors).length) setErrors(err.errors);
      setServerError(err.message);
      toast.error(err.message || 'Buyurtma yuborilmadi. Qayta urinib ko‘ring');
      // Stock / availability problem: refresh the cart with current warehouse numbers
      if (err.status === 400 || err.status === 409) sync().catch(() => {});
    } finally {
      setSubmitting(false);
    }
  };

  const cls = (k) => `input ${errors[k] ? 'input-error' : ''}`;

  return (
    <div className="container-x pb-8 pt-10 sm:pt-14">
      <Link to="/cart" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft size={16} /> Savatga qaytish
      </Link>
      <h1 className="font-display text-4xl font-semibold sm:text-5xl">Buyurtmani rasmiylashtirish</h1>
      <p className="mt-3 max-w-2xl text-[15px] text-muted">
        Buyurtmani yetkazib berish uchun faqat zarur ma’lumotlarni so‘raymiz. Operatorimiz tez orada siz bilan bog‘lanadi.
      </p>

      <form onSubmit={submit} noValidate className="mt-10 grid gap-8 lg:grid-cols-5">
        <div className="space-y-8 lg:col-span-3">
          <fieldset className="card space-y-5 p-6 sm:p-8">
            <legend className="sr-only">Shaxsiy ma’lumotlar</legend>
            <h2 className="text-sm font-bold uppercase tracking-[0.14em]">1. Aloqa ma’lumotlari</h2>
            <Field id="f-fullName" label="Ism va familiya" error={errors.fullName}>
              <input id="f-fullName" autoComplete="name" value={form.fullName} onChange={set('fullName')} className={cls('fullName')} placeholder="Masalan: Aziz Karimov" maxLength={120} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Field id="f-phone" label="Telefon raqam" error={errors.phone}>
                  <div className={`flex items-center overflow-hidden rounded-xl border bg-white transition focus-within:border-ink focus-within:ring-4 focus-within:ring-ink/5 ${errors.phone ? 'border-red-500' : 'border-line'}`}>
                    <span className="border-r border-line bg-mist px-4 py-3 text-[15px] font-semibold">+998</span>
                    <input
                      id="f-phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      value={formatPhoneInput(form.phone)}
                      onChange={set('phone')}
                      className="w-full px-4 py-3 text-[15px] outline-none"
                      placeholder="90 123 45 67"
                    />
                  </div>
                </Field>
              </div>
              <Field id="f-age" label="Yosh" optional error={errors.age}>
                <input id="f-age" type="number" inputMode="numeric" min={14} max={110} value={form.age} onChange={set('age')} className={cls('age')} placeholder="—" />
              </Field>
            </div>
          </fieldset>

          <fieldset className="card space-y-5 p-6 sm:p-8">
            <legend className="sr-only">Manzil</legend>
            <h2 className="text-sm font-bold uppercase tracking-[0.14em]">2. Yetkazib berish</h2>
            <Field id="f-region" label="Viloyat yoki shahar" error={errors.region}>
              <select id="f-region" value={form.region} onChange={set('region')} className={`${cls('region')} appearance-none`}>
                <option value="">Tanlang</option>
                {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </Field>
            <Field id="f-address" label="Yetkazib berish manzili" error={errors.address} hint="Tuman yoki shahar, mo‘ljal">
              <input id="f-address" value={form.address} onChange={set('address')} className={cls('address')} placeholder="Masalan: Chilonzor tumani, Novza metrosi yonida" maxLength={300} />
            </Field>
            <Field id="f-street" label="Mahalla, ko‘cha va uy raqami" error={errors.street}>
              <input id="f-street" autoComplete="street-address" value={form.street} onChange={set('street')} className={cls('street')} placeholder="Masalan: Bunyodkor MFY, Qatortol ko‘chasi, 12-uy, 5-xonadon" maxLength={300} />
            </Field>
            <Field id="f-notes" label="Qo‘shimcha izoh" optional>
              <textarea id="f-notes" rows={3} value={form.notes} onChange={set('notes')} className="input resize-none" placeholder="Qulay vaqt, qavat, domofon kodi va boshqalar" maxLength={1000} />
            </Field>
            {/* Honeypot: hidden from people, bots tend to fill it */}
            <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" aria-hidden="true" name="website" />
          </fieldset>
        </div>

        <aside className="h-fit rounded-3xl bg-mist p-6 sm:p-8 lg:sticky lg:top-40 lg:col-span-2">
          <h2 className="font-display text-2xl font-semibold">Buyurtmangiz</h2>
          <ul className="mt-5 max-h-80 space-y-4 overflow-y-auto pr-1">
            {items.map((i) => (
              <li key={i.productId} className="flex items-center gap-3">
                <SmartImage src={i.image} alt="" width={160} className="h-14 w-14 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{i.name}</p>
                  <p className="text-xs text-muted">{i.quantity} × {formatPrice(i.price)}</p>
                </div>
                <span className="text-sm font-semibold">{formatPrice(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 space-y-2 border-t border-line pt-5 text-sm">
            <div className="flex justify-between"><span className="text-muted">Mahsulotlar</span><span className="font-semibold">{count} ta</span></div>
            <div className="flex items-baseline justify-between pt-2"><span className="font-semibold">Jami</span><span className="text-2xl font-bold">{formatPrice(total)}</span></div>
            <p className="text-xs text-muted">Yakuniy summa server tomonidan joriy narxlar asosida hisoblanadi.</p>
          </div>

          {serverError && <p className="mt-5 rounded-xl bg-white p-3 text-sm font-medium text-red-600" role="alert">{serverError}</p>}

          <button type="submit" disabled={submitting} className="btn-primary mt-6 h-14 w-full text-[15px]">
            {submitting ? <><Spinner size={18} /> Yuborilmoqda…</> : <><Lock size={16} /> Buyurtmani tasdiqlash</>}
          </button>
          <p className="mt-4 flex items-start gap-2 text-xs text-muted">
            <ShieldCheck size={15} className="mt-px shrink-0" />
            Ma’lumotlaringiz faqat buyurtmani yetkazib berish uchun ishlatiladi va uchinchi shaxslarga berilmaydi.
          </p>
        </aside>
      </form>
    </div>
  );
}
