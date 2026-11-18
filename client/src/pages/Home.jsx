import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Leaf, Ruler, Truck, ShieldCheck, Clock } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { api } from '../lib/api.js';
import { img } from '../lib/format.js';
import { useDocumentTitle } from '../lib/hooks.js';
import ProductCard from '../components/ProductCard.jsx';
import ContactSection from '../components/ContactSection.jsx';
import { ProductSkeleton, Reveal, SectionHeading, SmartImage, EmptyState } from '../components/ui.jsx';
import { Package } from 'lucide-react';

const ADVANTAGES = [
  { icon: Leaf, title: 'Ekologik toza', text: 'Tabiiy va xavfsiz materiallar' },
  { icon: Ruler, title: 'Bepul o‘lchov', text: 'Mutaxassis maslahati va hisob-kitob' },
  { icon: Truck, title: 'Yetkazib berish', text: 'Tez va ehtiyotkor yetkazish' },
  { icon: ShieldCheck, title: 'Sifat kafolati', text: 'Har bir mahsulot tekshiriladi' },
];

function Hero() {
  const { settings } = useStore();
  const { count } = useCart();
  const navigate = useNavigate();
  const [loaded, setLoaded] = useState(false);
  const hero = settings.heroImage;

  return (
    <section className="relative -mt-px overflow-hidden bg-ink text-white">
      {hero && (
        <img
          src={img(hero, 2000)}
          alt="Zamonaviy interyer"
          onLoad={() => setLoaded(true)}
          fetchpriority="high"
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${loaded ? 'animate-slow-zoom opacity-100' : 'opacity-0'}`}
        />
      )}
      {/* Vertical slat texture as a nod to bamboo panels */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.05]"
        style={{ backgroundImage: 'repeating-linear-gradient(90deg,#fff 0 2px,transparent 2px 28px)' }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

      <div className="container-x relative flex min-h-[78vh] flex-col justify-end py-16 sm:min-h-[640px] lg:min-h-[86vh] lg:py-24">
        <div className="max-w-3xl">
          <p className="eyebrow mb-6 animate-fade-up text-white/70">CORNICE DECOR STORE</p>
          <h1 className="animate-fade-up font-display text-[44px] font-semibold leading-[1.02] [animation-delay:120ms] sm:text-6xl lg:text-[84px]">
            Interyeringizga zamonaviy ko‘rinish bering
          </h1>
          <p className="mt-6 max-w-xl animate-fade-up text-base leading-relaxed text-white/75 [animation-delay:240ms] sm:text-lg">
            Bambuk panellar va dekorativ mahsulotlar — uyingiz va biznesingiz uchun zamonaviy yechimlar.
          </p>
          <div className="mt-9 flex animate-fade-up flex-col gap-3 [animation-delay:360ms] sm:flex-row">
            <Link to="/products" className="btn-light h-14 px-8 text-[15px]">
              Mahsulotlarni ko‘rish <ArrowRight size={18} />
            </Link>
            <button
              type="button"
              onClick={() => navigate(count > 0 ? '/checkout' : '/products')}
              className="btn-ghost-light h-14 px-8 text-[15px]"
            >
              Buyurtma berish
            </button>
          </div>
        </div>

        <div className="mt-14 hidden animate-fade-up grid-cols-4 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 [animation-delay:480ms] md:grid">
          {ADVANTAGES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-center gap-4 bg-black/30 px-5 py-5 backdrop-blur-md">
              <Icon size={22} strokeWidth={1.5} className="shrink-0" />
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-xs text-white/60">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Categories() {
  const { categories, loaded } = useStore();
  if (loaded && !categories.length) return null;

  return (
    <section className="container-x pt-20 sm:pt-28">
      <Reveal>
        <SectionHeading
          eyebrow="Katalog"
          title="Kategoriyalar"
          text="Interyeringiz uchun kerakli yechimni tez toping."
          action={
            <Link to="/products" className="btn-outline self-start sm:self-auto">
              Barcha mahsulotlar <ArrowRight size={16} />
            </Link>
          }
        />
      </Reveal>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {(loaded ? categories : Array.from({ length: 6 })).map((c, i) =>
          c ? (
            <Reveal key={c._id} delay={(i % 3) * 80}>
              <Link
                to={`/products?category=${c.slug}`}
                className="group relative flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-2xl bg-graphite p-4 text-white sm:aspect-[16/10] sm:p-6"
              >
                {c.image?.url ? (
                  <SmartImage
                    src={c.image.url}
                    alt={c.name}
                    width={900}
                    className="absolute inset-0"
                    imgClassName="transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 transition-transform duration-700 group-hover:scale-105"
                    style={{
                      backgroundImage:
                        i % 2
                          ? 'repeating-linear-gradient(90deg,#2c2c2c 0 14px,#242424 14px 16px)'
                          : 'repeating-linear-gradient(0deg,#1a1a1a 0 18px,#242424 18px 20px)',
                    }}
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <div className="relative flex items-end justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-medium text-white/60">{c.productCount} ta mahsulot</p>
                    <h3 className="mt-1 font-display text-xl font-semibold leading-tight sm:text-3xl">{c.name}</h3>
                  </div>
                  <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-ink transition-transform duration-500 group-hover:rotate-45 sm:flex">
                    <ArrowUpRight size={18} />
                  </span>
                </div>
              </Link>
            </Reveal>
          ) : (
            <div key={i} className="aspect-[4/3] animate-pulse rounded-2xl bg-mist sm:aspect-[16/10]" />
          )
        )}
      </div>
    </section>
  );
}

function FeaturedProducts() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        let res = await api('/products?featured=1&limit=8');
        if (!res.items.length) res = await api('/products?limit=8&sort=newest');
        if (alive) setItems(res.items);
      } catch (e) {
        if (alive) setError(e.message);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section className="container-x pt-20 sm:pt-28">
      <Reveal>
        <SectionHeading
          eyebrow="Tanlangan"
          title="Mashhur mahsulotlar"
          action={
            <Link to="/products" className="group flex items-center gap-2 text-sm font-semibold">
              Hammasini ko‘rish <ArrowRight size={16} className="transition group-hover:translate-x-1" />
            </Link>
          }
        />
      </Reveal>
      {error ? (
        <EmptyState icon={Package} title="Mahsulotlarni yuklab bo‘lmadi" text={error} />
      ) : items && !items.length ? (
        <EmptyState icon={Package} title="Tez orada" text="Mahsulotlar katalogi to‘ldirilmoqda. Savollar bo‘lsa, biz bilan bog‘laning." />
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
          {items
            ? items.map((p, i) => (
                <Reveal key={p._id} delay={(i % 4) * 70}>
                  <ProductCard product={p} />
                </Reveal>
              ))
            : Array.from({ length: 4 }).map((_, i) => <ProductSkeleton key={i} />)}
        </div>
      )}
    </section>
  );
}

function AboutTeaser() {
  const { settings } = useStore();
  const firstParagraph = (settings.aboutText || '').split('\n').find((l) => l.trim());

  return (
    <section className="pt-20 sm:pt-28">
      <div className="container-x">
        <div className="grid overflow-hidden rounded-3xl bg-mist lg:grid-cols-2">
          <Reveal className="flex flex-col justify-center p-8 sm:p-12 lg:p-16">
            <p className="eyebrow mb-3">{settings.aboutTitle || 'Biz haqimizda'}</p>
            <h2 className="section-title">Sifat, estetika va ishonch</h2>
            <p className="mt-5 text-[15px] leading-relaxed text-muted">{firstParagraph}</p>
            <div className="mt-8 grid grid-cols-2 gap-4">
              {ADVANTAGES.map(({ icon: Icon, title }) => (
                <div key={title} className="flex items-center gap-3 text-sm font-semibold">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white">
                    <Icon size={17} strokeWidth={1.6} />
                  </span>
                  {title}
                </div>
              ))}
            </div>
            <Link to="/about" className="btn-primary mt-10 self-start">
              Batafsil <ArrowRight size={16} />
            </Link>
          </Reveal>
          <div className="relative min-h-[320px] bg-graphite">
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{ backgroundImage: 'repeating-linear-gradient(90deg,#2f2f2f 0 22px,#1d1d1d 22px 25px)' }}
            />
            <div className="absolute inset-0 flex items-center justify-center p-10">
              <div className="rounded-2xl bg-white/95 p-8 text-center shadow-2xl backdrop-blur">
                <Clock size={22} className="mx-auto" strokeWidth={1.6} />
                <p className="mt-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted">Ish vaqti</p>
                <div className="mt-4 space-y-2">
                  {settings.workingHours?.map((h, i) => (
                    <p key={i} className="text-sm">
                      <span className="text-muted">{h.days}:</span> <span className="font-bold">{h.time}</span>
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  useDocumentTitle('');
  return (
    <>
      <Hero />
      <Categories />
      <FeaturedProducts />
      <AboutTeaser />
      <div className="pt-20 sm:pt-28">
        <ContactSection />
      </div>
    </>
  );
}
