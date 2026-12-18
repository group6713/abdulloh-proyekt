import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ShoppingBag, Zap, PackageX, Check, Truck, Phone } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatPrice, telHref } from '../lib/format.js';
import { useDocumentTitle } from '../lib/hooks.js';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { EmptyState, PageLoader, QuantityStepper, SmartImage, TelegramIcon } from '../components/ui.jsx';
import { cartLimitMessage, isSoldOut, isTracked, maxAvailable, stockLeftMessage } from '../lib/stock.js';

function Gallery({ images, name }) {
  const [active, setActive] = useState(0);
  const [touchX, setTouchX] = useState(null);
  const list = images?.length ? images : [{ url: '' }];
  const go = (d) => setActive((a) => (a + d + list.length) % list.length);

  useEffect(() => setActive(0), [images]);

  return (
    <div className="lg:sticky lg:top-40">
      <div
        className="relative overflow-hidden rounded-3xl bg-mist"
        onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX === null) return;
          const dx = e.changedTouches[0].clientX - touchX;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          setTouchX(null);
        }}
      >
        <SmartImage key={list[active]?.url} src={list[active]?.url} alt={name} width={1400} eager className="aspect-square w-full animate-fade-in sm:aspect-[5/6]" />
        {list.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-lg transition hover:bg-white" aria-label="Oldingi rasm">
              <ChevronLeft size={20} />
            </button>
            <button type="button" onClick={() => go(1)} className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-lg transition hover:bg-white" aria-label="Keyingi rasm">
              <ChevronRight size={20} />
            </button>
            <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white">
              {active + 1} / {list.length}
            </span>
          </>
        )}
      </div>
      {list.length > 1 && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          {list.map((im, i) => (
            <button
              key={im.url + i}
              type="button"
              onClick={() => setActive(i)}
              className={`shrink-0 overflow-hidden rounded-xl ring-2 ring-offset-2 transition ${i === active ? 'ring-ink' : 'ring-transparent opacity-60 hover:opacity-100'}`}
              aria-label={`${i + 1}-rasm`}
            >
              <SmartImage src={im.url} alt="" width={200} className="h-20 w-20" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { add } = useCart();
  const toast = useToast();
  const { settings, findCategory } = useStore();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [qty, setQty] = useState(1);

  useDocumentTitle(data?.product?.name || 'Mahsulot');

  useEffect(() => {
    let alive = true;
    setData(null);
    setError(null);
    setQty(1);
    api(`/products/${encodeURIComponent(slug)}`)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e));
    return () => {
      alive = false;
    };
  }, [slug]);

  if (error) {
    return (
      <div className="container-x py-16">
        <EmptyState
          icon={PackageX}
          title={error.status === 404 ? 'Mahsulot topilmadi' : 'Xatolik yuz berdi'}
          text={error.status === 404 ? 'Bu mahsulot o‘chirilgan yoki manzil noto‘g‘ri.' : error.message}
          action={<Link to="/products" className="btn-primary">Katalogga qaytish</Link>}
        />
      </div>
    );
  }
  if (!data) return <PageLoader />;

  const { product: p, related } = data;
  const parentCat = findCategory(p.category?.slug)?.parent || null;

  const soldOut = isSoldOut(p);
  const max = maxAvailable(p);
  const tryAdd = () => {
    const result = add(p, qty);
    if (!result.ok) toast.error(cartLimitMessage(result, p.unit || 'dona'));
    return result.ok;
  };
  const addToCart = () => {
    if (tryAdd()) toast.success(`“${p.name}” savatga qo‘shildi (${qty} ${p.unit || 'dona'})`);
  };
  const buyNow = () => {
    if (tryAdd()) navigate('/checkout');
  };

  return (
    <div className="pb-8 pt-6 sm:pt-10">
      <div className="container-x">
        <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-muted" aria-label="Yo‘l">
          <Link to="/" className="hover:text-ink">Bosh sahifa</Link>
          <ChevronRight size={12} />
          <Link to="/products" className="hover:text-ink">Mahsulotlar</Link>
          {parentCat && (
            <>
              <ChevronRight size={12} />
              <Link to={`/products?category=${parentCat.slug}`} className="hover:text-ink">{parentCat.name}</Link>
            </>
          )}
          {p.category && (
            <>
              <ChevronRight size={12} />
              <Link to={`/products?category=${p.category.slug}`} className="hover:text-ink">{p.category.name}</Link>
            </>
          )}
        </nav>

        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <Gallery images={p.images} name={p.name} />

          <div className="animate-fade-up">
            {p.category && (
              <Link to={`/products?category=${p.category.slug}`} className="eyebrow hover:text-ink">
                {p.category.name}
              </Link>
            )}
            <h1 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">{p.name}</h1>

            <div className="mt-5 flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-bold">{formatPrice(p.price)}</span>
              <span className="text-sm text-muted">/ {p.unit || 'dona'}</span>
              {p.oldPrice > p.price && <span className="text-base text-muted line-through">{formatPrice(p.oldPrice)}</span>}
            </div>

            <p className={`mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${!soldOut ? 'bg-mist text-ink' : 'bg-ink text-white'}`}>
              {!soldOut ? (
                <>
                  <Check size={13} /> Sotuvda mavjud{isTracked(p) && ` · ${max} ${p.unit || 'dona'}`}
                </>
              ) : (
                'Tugagan'
              )}
            </p>

            {p.shortDescription && <p className="mt-6 text-[15px] leading-relaxed text-graphite">{p.shortDescription}</p>}

            <div className="mt-8 flex flex-col gap-3 border-y border-line py-6 sm:flex-row sm:items-center">
              <QuantityStepper
                value={qty}
                onChange={setQty}
                max={Math.max(1, max)}
                maxMessage={stockLeftMessage(max)}
                disabled={soldOut}
              />
              <button type="button" onClick={addToCart} disabled={soldOut} className="btn-primary h-12 flex-1">
                <ShoppingBag size={18} /> {soldOut ? 'Tugagan' : 'Savatga qo‘shish'}
              </button>
              <button type="button" onClick={buyNow} disabled={soldOut} className="btn-outline h-12 flex-1">
                <Zap size={17} /> {soldOut ? 'Tugagan' : 'Hoziroq buyurtma'}
              </button>
            </div>

            {qty > 1 && (
              <p className="mt-3 text-sm text-muted">
                Jami: <span className="font-bold text-ink">{formatPrice(p.price * qty)}</span>
              </p>
            )}

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="flex items-start gap-3 rounded-2xl bg-mist p-4 text-sm">
                <Truck size={18} className="mt-0.5 shrink-0" />
                <span className="text-graphite">{settings.deliveryNote || 'Yetkazib berish xizmati mavjud'}</span>
              </div>
              <div className="flex items-start gap-3 rounded-2xl bg-mist p-4 text-sm">
                <Phone size={18} className="mt-0.5 shrink-0" />
                <span className="text-graphite">
                  Savollar bo‘lsa:{' '}
                  {settings.phone && <a href={telHref(settings.phone)} className="font-semibold text-ink underline-offset-4 hover:underline">{settings.phone}</a>}
                  {settings.telegram && (
                    <a href={settings.telegram} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-1.5 font-semibold text-ink">
                      <TelegramIcon size={14} /> Telegramda yozish
                    </a>
                  )}
                </span>
              </div>
            </div>

            {p.description && (
              <section className="mt-10">
                <h2 className="mb-4 font-display text-2xl font-semibold">Batafsil ma’lumot</h2>
                <div className="whitespace-pre-line text-[15px] leading-[1.8] text-graphite">{p.description}</div>
              </section>
            )}
          </div>
        </div>
      </div>

      {related?.length > 0 && (
        <section className="container-x mt-24">
          <h2 className="section-title mb-10">O‘xshash mahsulotlar</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
            {related.map((r) => <ProductCard key={r._id} product={r} />)}
          </div>
        </section>
      )}
    </div>
  );
}
