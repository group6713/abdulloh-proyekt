import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, ShoppingCart, RefreshCw, ChevronRight } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatDate, formatPhone, formatPrice } from '../lib/format.js';
import { ORDER_STATUS, ADMIN_ORDER_STATUS_KEYS } from '../lib/constants.js';
import { useDebounced, useDocumentTitle } from '../lib/hooks.js';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, Spinner } from '../components/ui.jsx';
import { PageHeader, StatusBadge } from './shared.jsx';

export default function AdminOrders() {
  useDocumentTitle('Admin — Buyurtmalar');
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const page = Number(params.get('page')) || 1;
  const [q, setQ] = useState(params.get('q') || '');
  const dq = useDebounced(q, 350);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const setParam = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, String(v)) : next.delete(k)));
    setParams(next, { replace: true });
  };

  useEffect(() => {
    if ((params.get('q') || '') !== dq) setParam({ q: dq, page: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dq]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(page), limit: '20' });
      if (status) sp.set('status', status);
      if (dq) sp.set('q', dq);
      setData(await api(`/orders?${sp}`, { auth: true }));
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, [page, status, dq, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const tabs = [{ key: '', label: 'Barchasi', n: data?.counts?.all }, ...ADMIN_ORDER_STATUS_KEYS.map((k) => ({ key: k, label: ORDER_STATUS[k].label, n: data?.counts?.[k] }))];

  return (
    <>
      <PageHeader
        title="Buyurtmalar"
        subtitle="Mijozlar buyurtmalari va ularning holati"
        action={
          <button type="button" onClick={load} className="btn-soft btn-sm self-start bg-white" disabled={loading}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Yangilash
          </button>
        }
      />

      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setParam({ status: t.key, page: '' })}
            className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${status === t.key ? 'bg-ink text-white' : 'bg-white text-graphite hover:bg-line'}`}
          >
            {t.label}
            {t.n !== undefined && <span className={`rounded-full px-1.5 text-xs ${status === t.key ? 'bg-white/20' : 'bg-mist'}`}>{t.n}</span>}
          </button>
        ))}
      </div>

      <div className="relative mb-4">
        <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} className="input bg-white pl-10" placeholder="Buyurtma raqami, ism yoki telefon bo‘yicha qidirish" />
      </div>

      {!data ? (
        <div className="flex justify-center py-20"><Spinner size={26} /></div>
      ) : data.items.length === 0 ? (
        <EmptyState icon={ShoppingCart} title="Buyurtmalar topilmadi" text={status || dq ? 'Boshqa filtrni tanlab ko‘ring.' : 'Mijozlar buyurtma berganda shu yerda ko‘rinadi.'} />
      ) : (
        <div className={`overflow-hidden rounded-2xl bg-white transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <div className="hidden grid-cols-[130px_1fr_150px_150px_130px_20px] gap-4 border-b border-line px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted lg:grid">
            <span>Raqam</span><span>Mijoz</span><span>Sana</span><span>Summa</span><span>Holat</span><span />
          </div>
          <ul className="divide-y divide-line">
            {data.items.map((o) => (
              <li key={o._id}>
                <Link to={`/admin/orders/${o._id}`} className={`grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 px-4 py-4 transition hover:bg-mist/60 lg:grid-cols-[130px_1fr_150px_150px_130px_20px] lg:items-center lg:px-5 ${o.status === 'new' ? 'bg-mist/40' : ''}`}>
                  <span className="font-mono text-sm font-bold">{o.orderNumber}</span>
                  <span className="min-w-0 lg:order-none">
                    <span className="block truncate text-sm font-semibold">{o.customer.fullName}</span>
                    <span className="block text-xs text-muted">{formatPhone(o.customer.phone)} · {o.customer.region}</span>
                  </span>
                  <span className="text-xs text-muted lg:text-sm">{formatDate(o.createdAt)}</span>
                  <span className="text-sm font-bold">{formatPrice(o.totalAmount)}<span className="block text-xs font-normal text-muted">{o.totalItems} ta mahsulot</span></span>
                  <span><StatusBadge status={o.status} /></span>
                  <ChevronRight size={16} className="hidden text-muted lg:block" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {data && data.pages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <button type="button" className="btn-soft btn-sm bg-white" disabled={page <= 1} onClick={() => setParam({ page: page - 1 })}>Oldingi</button>
          <span className="text-sm text-muted">{page} / {data.pages}</span>
          <button type="button" className="btn-soft btn-sm bg-white" disabled={page >= data.pages} onClick={() => setParam({ page: page + 1 })}>Keyingi</button>
        </div>
      )}
    </>
  );
}
