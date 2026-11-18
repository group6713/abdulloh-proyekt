import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Package, FolderTree, Wallet, ArrowRight, CalendarDays } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatDate, formatPrice, formatPhone } from '../lib/format.js';
import { ORDER_STATUS, ORDER_STATUS_KEYS } from '../lib/constants.js';
import { useDocumentTitle } from '../lib/hooks.js';
import { PageLoader } from '../components/ui.jsx';
import { PageHeader, StatusBadge } from './shared.jsx';

export default function Dashboard() {
  useDocumentTitle('Admin — Boshqaruv paneli');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/admin/stats', { auth: true }).then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="rounded-2xl bg-white p-6 text-sm text-red-600">{error}</p>;
  if (!data) return <PageLoader />;

  const cards = [
    { label: 'Yangi buyurtmalar', value: data.orders.new, icon: ShoppingCart, to: '/admin/orders?status=new', dark: true },
    { label: 'Bugungi buyurtmalar', value: data.todayOrders, icon: CalendarDays, to: '/admin/orders' },
    { label: 'Mahsulotlar', value: data.products, sub: data.hiddenProducts ? `${data.hiddenProducts} ta yashirin` : null, icon: Package, to: '/admin/products' },
    { label: 'Kategoriyalar', value: data.categories, icon: FolderTree, to: '/admin/categories' },
  ];

  return (
    <>
      <PageHeader title="Boshqaruv paneli" subtitle="Do‘kon faoliyatining qisqacha ko‘rinishi" />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(({ label, value, sub, icon: Icon, to, dark }) => (
          <Link key={label} to={to} className={`group rounded-2xl p-5 transition hover:-translate-y-0.5 ${dark ? 'bg-ink text-white' : 'bg-white'}`}>
            <Icon size={20} strokeWidth={1.7} className={dark ? 'text-white/70' : 'text-muted'} />
            <p className="mt-6 text-3xl font-bold">{value}</p>
            <p className={`mt-1 text-sm ${dark ? 'text-white/70' : 'text-muted'}`}>{label}</p>
            {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
          </Link>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl bg-white p-6">
          <div className="flex items-center gap-2 text-sm text-muted"><Wallet size={18} /> Yakunlangan savdo</div>
          <p className="mt-4 text-2xl font-bold">{formatPrice(data.revenue)}</p>
          <div className="mt-6 space-y-2.5">
            {ORDER_STATUS_KEYS.map((s) => (
              <Link key={s} to={`/admin/orders?status=${s}`} className="flex items-center justify-between text-sm hover:opacity-70">
                <span className="text-muted">{ORDER_STATUS[s].label}</span>
                <span className="font-semibold">{data.orders[s]}</span>
              </Link>
            ))}
            <div className="flex items-center justify-between border-t border-line pt-2.5 text-sm">
              <span className="font-semibold">Jami</span>
              <span className="font-bold">{data.orders.all}</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">So‘nggi buyurtmalar</h2>
            <Link to="/admin/orders" className="flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
              Barchasi <ArrowRight size={14} />
            </Link>
          </div>
          {data.recent.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">Hozircha buyurtmalar yo‘q</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.recent.map((o) => (
                <li key={o._id}>
                  <Link to={`/admin/orders/${o._id}`} className="flex items-center gap-3 py-3 transition hover:bg-mist/50 sm:-mx-2 sm:px-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{o.orderNumber} · <span className="font-normal">{o.customer?.fullName}</span></p>
                      <p className="text-xs text-muted">{formatPhone(o.customer?.phone)} · {formatDate(o.createdAt)}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-sm font-bold">{formatPrice(o.totalAmount)}</span>
                      <StatusBadge status={o.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
