import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Trophy, FileDown, PackageX, Wallet, ShoppingCart, Boxes } from 'lucide-react';
import { api, downloadFile } from '../lib/api.js';
import { formatPrice, formatNumber, formatDate } from '../lib/format.js';
import { useDocumentTitle } from '../lib/hooks.js';
import { useToast } from '../context/ToastContext.jsx';
import { PageLoader, Spinner } from '../components/ui.jsx';
import { PageHeader } from './shared.jsx';

const PERIODS = [
  { key: 'day', label: 'Kunlik', slug: 'kunlik' },
  { key: 'week', label: 'Haftalik', slug: 'haftalik' },
  { key: 'month', label: 'Oylik', slug: 'oylik' },
  { key: 'year', label: 'Yillik', slug: 'yillik' },
];

export default function AdminStats() {
  useDocumentTitle('Admin — Hisobot');
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const period = PERIODS.find((p) => p.key === params.get('period')) || PERIODS[1];
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  // Load the report for the selected period — same data the PDF export is built from.
  useEffect(() => {
    let cancelled = false;
    setError('');
    api(`/admin/stats/report?period=${period.key}`, { auth: true })
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [period.key]);

  const downloadPdf = async () => {
    setDownloading(true);
    try {
      const date = new Date().toISOString().slice(0, 10);
      await downloadFile(`/admin/stats/report/pdf?period=${period.key}`, `${period.slug}-hisobot-${date}.pdf`);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setDownloading(false);
    }
  };

  const filter = (
    <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      {PERIODS.map((p) => (
        <button
          key={p.key}
          type="button"
          onClick={() => setParams({ period: p.key }, { replace: true })}
          className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${period.key === p.key ? 'bg-ink text-white' : 'bg-white text-graphite hover:bg-line'}`}
        >
          {p.label}
        </button>
      ))}
    </div>
  );

  if (error) return <>{filter}<p className="rounded-2xl bg-white p-6 text-sm text-red-600">{error}</p></>;
  if (!data || data.period !== period.key) return <>{filter}<PageLoader /></>;

  const { periodPhrase, periodStart, periodEnd, totalRevenue, totalUnits, totalOrders, bambooBestSeller, topProducts, worstSellers, unsoldCount } = data;

  return (
    <>
      <PageHeader
        title="Hisobot"
        subtitle={`${period.label} hisobot · Davr: ${formatDate(periodStart, false)} — ${formatDate(periodEnd, false)}`}
        action={
          <button type="button" onClick={downloadPdf} disabled={downloading} className="btn-primary self-start">
            {downloading ? <Spinner size={16} /> : <FileDown size={16} />} PDF yuklab olish
          </button>
        }
      />

      {filter}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <div className="rounded-2xl bg-white p-5">
          <div className="flex items-center gap-2 text-sm text-muted"><Wallet size={18} /> Umumiy savdo</div>
          <p className="mt-4 text-2xl font-bold">{formatPrice(totalRevenue)}</p>
        </div>
        <div className="rounded-2xl bg-white p-5">
          <div className="flex items-center gap-2 text-sm text-muted"><ShoppingCart size={18} /> Buyurtmalar soni</div>
          <p className="mt-4 text-2xl font-bold">{formatNumber(totalOrders)}</p>
        </div>
        <div className="rounded-2xl bg-white p-5">
          <div className="flex items-center gap-2 text-sm text-muted"><Boxes size={18} /> Sotilgan birliklar</div>
          <p className="mt-4 text-2xl font-bold">{formatNumber(totalUnits)}</p>
        </div>
      </div>

      {/* Best-selling bamboo panel, ranked and highlighted above every other product */}
      <section className="mt-4 rounded-2xl bg-amber-50 p-6 ring-1 ring-amber-300">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700">
          <Trophy size={16} /> Eng ko‘p sotilgan bambuk panel
        </div>
        {bambooBestSeller ? (
          <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-lg font-bold">{bambooBestSeller.name}</p>
              <p className="text-sm text-muted">{bambooBestSeller.category || 'Bambuk panellar'}</p>
            </div>
            <div className="text-right">
              <p className="text-xl font-bold">{formatNumber(bambooBestSeller.quantity)} dona sotildi</p>
              <p className="text-sm text-muted">{formatPrice(bambooBestSeller.revenue)}</p>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">{periodPhrase} bambuk panellardan birortasi sotilmadi.</p>
        )}
      </section>

      <section className="mt-4 rounded-2xl bg-white p-6">
        <h2 className="mb-4 font-semibold">Boshqa ko‘p sotilgan mahsulotlar</h2>
        {topProducts.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">{periodPhrase} boshqa sotuvlar bo‘lmadi.</p>
        ) : (
          <ul className="divide-y divide-line">
            {topProducts.map((p, i) => (
              <li key={p.productId || p.name} className="flex items-center gap-3 py-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-mist text-xs font-bold">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{p.name}</p>
                  <p className="text-xs text-muted">{p.category || '—'}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold">{formatNumber(p.quantity)} dona</p>
                  <p className="text-xs text-muted">{formatPrice(p.revenue)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Products that aren't selling at all (or are the lowest sellers) */}
      <section className="mt-4 rounded-2xl bg-white p-6">
        <div className="flex items-center gap-2 font-semibold text-red-600">
          <PackageX size={18} />
          {unsoldCount > 0 ? `Sotilmagan mahsulotlar (${unsoldCount} ta)` : 'Eng kam sotilgan mahsulotlar'}
        </div>
        <p className="mt-1 text-xs text-muted">
          E’tibor talab qiladigan mahsulotlar — reklama, chegirma yoki assortimentni qayta ko‘rib chiqish tavsiya etiladi.
        </p>
        {worstSellers.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">Barcha mahsulotlar yaxshi sotilmoqda — sotilmagan mahsulot yo‘q.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {worstSellers.map((p, i) => (
              <li key={p.productId} className="flex items-center gap-3 py-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-mist text-xs font-bold">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{p.name}</p>
                  <p className="text-xs text-muted">{p.category || '—'}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${p.quantity === 0 ? 'bg-red-100 text-red-700' : 'bg-mist text-muted'}`}>
                  {p.quantity === 0 ? 'Sotilmagan' : `${formatNumber(p.quantity)} dona`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
