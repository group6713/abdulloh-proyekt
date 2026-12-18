import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Pencil, Trash2, ExternalLink, Package, Plus } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatPrice } from '../lib/format.js';
import { useDebounced, useDocumentTitle } from '../lib/hooks.js';
import { useStore } from '../context/StoreContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CategorySelectOptions, EmptyState, SmartImage, Spinner } from '../components/ui.jsx';
import { PageHeader, Toggle, useConfirm } from './shared.jsx';

export default function AdminProducts() {
  useDocumentTitle('Admin — Mahsulotlar');
  const { categories, refresh: refreshStore } = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();

  const [q, setQ] = useState('');
  const dq = useDebounced(q, 350);
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(page), limit: '20' });
      if (dq) sp.set('q', dq);
      if (category) sp.set('category', category);
      if (status) sp.set('status', status);
      setData(await api(`/products/admin/list?${sp}`, { auth: true }));
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, [page, dq, category, status, toast]);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => setPage(1), [dq, category, status]);

  const patch = async (p, field, value) => {
    setData((d) => ({ ...d, items: d.items.map((x) => (x._id === p._id ? { ...x, [field]: value } : x)) }));
    try {
      await api(`/products/${p._id}`, { method: 'PATCH', auth: true, body: { [field]: value } });
      refreshStore();
    } catch (e) {
      toast.error(e.message);
      load();
    }
  };

  const remove = async (p) => {
    const ok = await confirm({
      title: 'Mahsulotni o‘chirasizmi?',
      text: `“${p.name}” va uning barcha rasmlari butunlay o‘chiriladi. Bu amalni qaytarib bo‘lmaydi.`,
      confirmText: 'O‘chirish',
    });
    if (!ok) return;
    try {
      await api(`/products/${p._id}`, { method: 'DELETE', auth: true });
      toast.success('Mahsulot o‘chirildi');
      refreshStore();
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <>
      <PageHeader
        title="Mahsulotlar"
        subtitle={data ? `Jami ${data.total} ta` : ' '}
        action={
          <Link to="/admin/products/new" className="btn-primary self-start">
            <Plus size={16} /> Yangi mahsulot
          </Link>
        }
      />

      <div className="mb-4 grid gap-3 rounded-2xl bg-white p-3 sm:grid-cols-[1fr_auto_auto]">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} className="input pl-10" placeholder="Nomi yoki tavsifi bo‘yicha qidirish" />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="input sm:w-56">
          <option value="">Barcha kategoriyalar</option>
          <CategorySelectOptions categories={categories} valueKey="_id" includeParent />
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input sm:w-44">
          <option value="">Barcha holatlar</option>
          <option value="active">Saytda ko‘rinadi</option>
          <option value="hidden">Yashirin</option>
        </select>
      </div>

      {!data && loading ? (
        <div className="flex justify-center py-20"><Spinner size={26} /></div>
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={Package}
          title={dq || category || status ? 'Hech narsa topilmadi' : 'Hali mahsulot yo‘q'}
          text={dq || category || status ? 'Filtrlarni o‘zgartirib ko‘ring.' : ''}
        />
      ) : (
        <div className={`overflow-hidden rounded-2xl bg-white transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <div className="hidden grid-cols-[64px_1fr_150px_120px_96px_96px_96px] items-center gap-4 border-b border-line px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted md:grid">
            <span />
            <span>Nomi</span>
            <span>Narxi</span>
            <span>Saytda</span>
            <span>Mavjud</span>
            <span>Tanlangan</span>
            <span />
          </div>
          <ul className="divide-y divide-line">
            {data.items.map((p) => (
              <li key={p._id} className="grid grid-cols-[64px_1fr] gap-x-4 gap-y-3 px-4 py-4 md:grid-cols-[64px_1fr_150px_120px_96px_96px_96px] md:items-center md:px-5">
                <button type="button" onClick={() => navigate(`/admin/products/${p._id}`)} className="row-span-2 md:row-span-1">
                  <SmartImage src={p.images?.[0]?.url} alt="" width={160} className="h-16 w-16 rounded-xl" />
                </button>
                <div className="min-w-0">
                  <Link to={`/admin/products/${p._id}`} className="line-clamp-2 font-semibold hover:opacity-70">{p.name}</Link>
                  <p className="mt-0.5 text-xs text-muted">{p.category?.name || '—'} · {p.images?.length || 0} ta rasm</p>
                  <p className="mt-1 text-sm font-bold md:hidden">{formatPrice(p.price)}</p>
                </div>
                <span className="hidden text-sm font-bold md:block">{formatPrice(p.price)}<span className="block text-xs font-normal text-muted">/ {p.unit}</span></span>
                <div className="col-start-2 flex flex-wrap items-center gap-x-5 gap-y-2 md:contents">
                  <span className="flex items-center gap-2"><Toggle checked={p.isActive} onChange={(v) => patch(p, 'isActive', v)} /><span className="text-xs text-muted md:hidden">Saytda</span></span>
                  {p.stock === null || p.stock === undefined ? (
                    <span className="flex items-center gap-2"><Toggle checked={p.inStock} onChange={(v) => patch(p, 'inStock', v)} /><span className="text-xs text-muted md:hidden">Mavjud</span></span>
                  ) : (
                    <span className={`text-sm font-semibold ${p.stock > 0 ? '' : 'text-red-600'}`} title="Sotuvda nechta bor">
                      {p.stock} {p.unit}
                    </span>
                  )}
                  <span className="flex items-center gap-2"><Toggle checked={p.featured} onChange={(v) => patch(p, 'featured', v)} /><span className="text-xs text-muted md:hidden">Tanlangan</span></span>
                  <span className="ml-auto flex gap-1 md:ml-0 md:justify-end">
                    {p.isActive && (
                      <a href={`/products/${p.slug}`} target="_blank" rel="noreferrer" className="icon-btn h-9 w-9" aria-label="Saytda ko‘rish" title="Saytda ko‘rish"><ExternalLink size={16} /></a>
                    )}
                    <Link to={`/admin/products/${p._id}`} className="icon-btn h-9 w-9" aria-label="Tahrirlash" title="Tahrirlash"><Pencil size={16} /></Link>
                    <button type="button" onClick={() => remove(p)} className="icon-btn h-9 w-9" aria-label="O‘chirish" title="O‘chirish"><Trash2 size={16} /></button>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {data && data.pages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <button type="button" className="btn-soft btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Oldingi</button>
          <span className="text-sm text-muted">{page} / {data.pages}</span>
          <button type="button" className="btn-soft btn-sm" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>Keyingi</button>
        </div>
      )}
    </>
  );
}
