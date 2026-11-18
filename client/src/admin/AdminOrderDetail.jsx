import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Phone, Printer, Trash2, Save, MapPin, User, StickyNote, Copy } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatDate, formatPhone, formatPrice, telHref } from '../lib/format.js';
import { ORDER_STATUS, ADMIN_ORDER_STATUS_KEYS } from '../lib/constants.js';
import { useDocumentTitle } from '../lib/hooks.js';
import { useToast } from '../context/ToastContext.jsx';
import { PageLoader, SmartImage, Spinner } from '../components/ui.jsx';
import { StatusBadge, useConfirm } from './shared.jsx';

export default function AdminOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const [order, setOrder] = useState(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState('');

  useDocumentTitle(order ? `Admin — ${order.orderNumber}` : 'Admin — Buyurtma');

  useEffect(() => {
    api(`/orders/${id}`, { auth: true })
      .then((o) => {
        setOrder(o);
        setNote(o.adminNote || '');
      })
      .catch((e) => {
        toast.error(e.message);
        navigate('/admin/orders', { replace: true });
      });
  }, [id, navigate, toast]);

  const update = async (body, what) => {
    setSaving(what);
    try {
      const o = await api(`/orders/${id}`, { method: 'PATCH', auth: true, body });
      setOrder(o);
      toast.success(what === 'status' ? `Holat: ${ORDER_STATUS[o.status].label}` : 'Izoh saqlandi');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving('');
    }
  };

  const remove = async () => {
    const ok = await confirm({
      title: 'Buyurtmani o‘chirasizmi?',
      text: `${order.orderNumber} raqamli buyurtma butunlay o‘chiriladi. Odatda “Bekor qilindi” holatini qo‘yish afzal.`,
      confirmText: 'O‘chirish',
    });
    if (!ok) return;
    try {
      await api(`/orders/${id}`, { method: 'DELETE', auth: true });
      toast.success('Buyurtma o‘chirildi');
      navigate('/admin/orders', { replace: true });
    } catch (e) {
      toast.error(e.message);
    }
  };

  const copy = async () => {
    const c = order.customer;
    const text = [
      `Buyurtma ${order.orderNumber}`,
      `${c.fullName}, ${formatPhone(c.phone)}`,
      `${c.region}, ${c.address}, ${c.street}`,
      c.notes ? `Izoh: ${c.notes}` : '',
      ...order.items.map((i) => `- ${i.name}: ${i.quantity} × ${formatPrice(i.price)}`),
      `Jami: ${formatPrice(order.totalAmount)}`,
    ].filter(Boolean).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Nusxa olindi');
    } catch {
      toast.error('Nusxa olib bo‘lmadi');
    }
  };

  if (!order) return <PageLoader />;
  const c = order.customer;

  return (
    <>
      <Link to="/admin/orders" className="no-print mb-4 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft size={16} /> Buyurtmalar
      </Link>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-2xl font-bold sm:text-3xl">{order.orderNumber}</h1>
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-sm text-muted">{formatDate(order.createdAt)}</p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <a href={telHref(c.phone)} className="btn-primary btn-sm"><Phone size={14} /> Qo‘ng‘iroq</a>
          <button type="button" onClick={copy} className="btn-soft btn-sm bg-white"><Copy size={14} /> Nusxa</button>
          <button type="button" onClick={() => window.print()} className="btn-soft btn-sm bg-white"><Printer size={14} /> Chop etish</button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <section className="rounded-2xl bg-white p-5 sm:p-6">
            <h2 className="mb-4 font-semibold">Mahsulotlar</h2>
            <ul className="divide-y divide-line">
              {order.items.map((i, idx) => (
                <li key={idx} className="flex items-center gap-4 py-3">
                  <SmartImage src={i.image} alt="" width={160} className="h-14 w-14 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    {i.slug ? (
                      <a href={`/products/${i.slug}`} target="_blank" rel="noreferrer" className="text-sm font-semibold hover:underline">{i.name}</a>
                    ) : <p className="text-sm font-semibold">{i.name}</p>}
                    <p className="text-xs text-muted">{i.quantity} {i.unit} × {formatPrice(i.price)}</p>
                  </div>
                  <span className="text-sm font-bold">{formatPrice(i.subtotal)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex items-baseline justify-between border-t border-line pt-4">
              <span className="font-semibold">Jami ({order.totalItems} ta)</span>
              <span className="text-2xl font-bold">{formatPrice(order.totalAmount)}</span>
            </div>
            <p className="mt-2 text-xs text-muted">Narxlar buyurtma berilgan paytdagi ma’lumotlar bazasidagi narxlar bo‘yicha saqlangan.</p>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-white p-5 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 font-semibold"><User size={17} /> Mijoz</h2>
              <dl className="space-y-3 text-sm">
                <div><dt className="text-xs text-muted">Ism familiya</dt><dd className="font-semibold">{c.fullName}</dd></div>
                <div><dt className="text-xs text-muted">Telefon</dt><dd><a href={telHref(c.phone)} className="font-semibold hover:underline">{formatPhone(c.phone)}</a></dd></div>
                {c.age && <div><dt className="text-xs text-muted">Yosh</dt><dd className="font-semibold">{c.age}</dd></div>}
              </dl>
            </div>
            <div className="rounded-2xl bg-white p-5 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 font-semibold"><MapPin size={17} /> Yetkazib berish</h2>
              <dl className="space-y-3 text-sm">
                <div><dt className="text-xs text-muted">Viloyat / shahar</dt><dd className="font-semibold">{c.region}</dd></div>
                <div><dt className="text-xs text-muted">Manzil</dt><dd className="font-semibold">{c.address}</dd></div>
                <div><dt className="text-xs text-muted">Mahalla, ko‘cha, uy</dt><dd className="font-semibold">{c.street}</dd></div>
              </dl>
            </div>
          </section>

          {c.notes && (
            <section className="rounded-2xl bg-white p-5 sm:p-6">
              <h2 className="mb-2 flex items-center gap-2 font-semibold"><StickyNote size={17} /> Mijoz izohi</h2>
              <p className="whitespace-pre-line text-sm text-graphite">{c.notes}</p>
            </section>
          )}
        </div>

        <div className="no-print space-y-4">
          <section className="rounded-2xl bg-white p-5 sm:p-6">
            <h2 className="mb-4 font-semibold">Holatni o‘zgartirish</h2>
            <div className="grid gap-2">
              {ADMIN_ORDER_STATUS_KEYS.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={saving === 'status' || order.status === s}
                  onClick={() => update({ status: s }, 'status')}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                    order.status === s ? 'border-ink bg-ink text-white' : 'border-line hover:border-ink'
                  }`}
                >
                  {ORDER_STATUS[s].label}
                  {order.status === s && <span className="text-xs text-white/70">joriy</span>}
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-2xl bg-white p-5 sm:p-6">
            <h2 className="mb-3 font-semibold">Admin izohi</h2>
            <textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} className="input resize-none text-sm" placeholder="Faqat adminlar ko‘radi" maxLength={2000} />
            <button type="button" onClick={() => update({ adminNote: note }, 'note')} disabled={saving === 'note' || note === (order.adminNote || '')} className="btn-primary btn-sm mt-3 w-full">
              {saving === 'note' ? <Spinner size={14} /> : <Save size={14} />} Izohni saqlash
            </button>
          </section>

          <section className="rounded-2xl bg-white p-5 sm:p-6">
            <h2 className="mb-3 font-semibold">Tarix</h2>
            <ol className="space-y-3 border-l border-line pl-4">
              {[...(order.statusHistory || [])].reverse().map((h, i) => (
                <li key={i} className="relative text-sm">
                  <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-ink" />
                  <p className="font-medium">{ORDER_STATUS[h.status]?.label}</p>
                  <p className="text-xs text-muted">{formatDate(h.at)}</p>
                </li>
              ))}
            </ol>
          </section>

          <button type="button" onClick={remove} className="btn-soft h-11 w-full bg-white">
            <Trash2 size={15} /> Buyurtmani o‘chirish
          </button>
        </div>
      </div>
    </>
  );
}
