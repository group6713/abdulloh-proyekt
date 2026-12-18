import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Trash2, ArrowRight, Info } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { formatPrice } from '../lib/format.js';
import { useDocumentTitle } from '../lib/hooks.js';
import { EmptyState, QuantityStepper, SmartImage } from '../components/ui.jsx';
import { maxAvailable, stockLeftMessage } from '../lib/stock.js';

export default function Cart() {
  useDocumentTitle('Savat');
  const { items, total, count, setQuantity, remove, clear, sync } = useCart();
  const [notice, setNotice] = useState('');

  // Refresh prices & availability from the server when the cart opens
  useEffect(() => {
    sync()
      .then(({ removed, reduced, changed }) => {
        const msgs = [];
        if (removed.length) msgs.push(`Tugagan mahsulotlar savatdan olib tashlandi: ${removed.join(', ')}.`);
        reduced.forEach((r) => msgs.push(`“${r.name}”: ${stockLeftMessage(r.quantity)}, miqdor kamaytirildi.`));
        if (changed) msgs.push('Ba’zi mahsulotlarning narxi yangilandi.');
        setNotice(msgs.join(' '));
      })
      .catch(() => {});
  }, [sync]);

  if (!items.length) {
    return (
      <div className="container-x py-12 sm:py-16">
        {notice && <p className="mb-6 rounded-2xl bg-mist p-4 text-sm">{notice}</p>}
        <EmptyState
          icon={ShoppingBag}
          title="Savatingiz bo‘sh"
          text="Katalogdan o‘zingizga yoqqan mahsulotlarni tanlang va savatga qo‘shing."
          action={<Link to="/products" className="btn-primary">Mahsulotlarni ko‘rish <ArrowRight size={16} /></Link>}
        />
      </div>
    );
  }

  return (
    <div className="container-x pb-8 pt-10 sm:pt-14">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Xaridlar</p>
          <h1 className="mt-2 font-display text-4xl font-semibold sm:text-5xl">Savat</h1>
        </div>
        <button type="button" onClick={() => window.confirm('Savatni butunlay tozalaysizmi?') && clear()} className="text-sm font-medium text-muted underline-offset-4 hover:text-ink hover:underline">
          Savatni tozalash
        </button>
      </div>

      {notice && (
        <p className="mb-6 flex items-start gap-3 rounded-2xl bg-mist p-4 text-sm">
          <Info size={18} className="mt-0.5 shrink-0" /> {notice}
        </p>
      )}

      <div className="grid gap-8 lg:grid-cols-3">
        <ul className="divide-y divide-line border-y border-line lg:col-span-2">
          {items.map((i) => (
            <li key={i.productId} className="flex gap-4 py-5 sm:gap-6">
              <Link to={`/products/${i.slug}`} className="shrink-0">
                <SmartImage src={i.image} alt={i.name} width={300} className="h-24 w-24 rounded-xl sm:h-32 sm:w-32" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <Link to={`/products/${i.slug}`} className="font-semibold leading-snug hover:opacity-70">
                    {i.name}
                  </Link>
                  <button type="button" onClick={() => remove(i.productId)} className="icon-btn -mr-2 -mt-2 shrink-0 text-muted hover:text-ink" aria-label={`${i.name} ni o‘chirish`}>
                    <Trash2 size={17} />
                  </button>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {formatPrice(i.price)} / {i.unit || 'dona'}
                </p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                  <QuantityStepper
                    size="sm"
                    value={i.quantity}
                    max={Math.max(1, maxAvailable({ stock: i.stock ?? null }))}
                    maxMessage={stockLeftMessage(maxAvailable({ stock: i.stock ?? null }))}
                    onChange={(v) => setQuantity(i.productId, v)}
                  />
                  <span className="font-bold">{formatPrice(i.price * i.quantity)}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="h-fit rounded-3xl bg-mist p-6 sm:p-8 lg:sticky lg:top-40">
          <h2 className="font-display text-2xl font-semibold">Buyurtma</h2>
          <dl className="mt-6 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Mahsulotlar soni</dt>
              <dd className="font-semibold">{count}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Yetkazib berish</dt>
              <dd className="font-semibold">Kelishiladi</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-4">
              <dt className="font-semibold">Jami</dt>
              <dd className="text-2xl font-bold">{formatPrice(total)}</dd>
            </div>
          </dl>
          <Link to="/checkout" className="btn-primary mt-6 h-14 w-full text-[15px]">
            Buyurtma berish <ArrowRight size={18} />
          </Link>
          <Link to="/products" className="mt-3 block text-center text-sm font-medium text-muted hover:text-ink">
            Xaridni davom ettirish
          </Link>
        </aside>
      </div>
    </div>
  );
}
