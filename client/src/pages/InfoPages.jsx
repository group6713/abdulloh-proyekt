import { Link } from 'react-router-dom';
import { Leaf, Ruler, Truck, ShieldCheck, Compass, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { useDocumentTitle } from '../lib/hooks.js';
import ContactSection from '../components/ContactSection.jsx';
import { EmptyState, Reveal } from '../components/ui.jsx';

const VALUES = [
  { icon: Leaf, title: 'Ekologik materiallar', text: 'Bambuk — tez tiklanadigan, mustahkam va tabiatga zarar yetkazmaydigan material.' },
  { icon: Ruler, title: 'Aniq hisob-kitob', text: 'Xonangiz o‘lchami bo‘yicha kerakli miqdorni bepul hisoblab beramiz.' },
  { icon: Truck, title: 'Yetkazib berish', text: 'Buyurtmalar ehtiyotkorlik bilan qadoqlanadi va o‘z vaqtida yetkaziladi.' },
  { icon: ShieldCheck, title: 'Sifat kafolati', text: 'Har bir mahsulot sotuvdan oldin sinchiklab tekshiriladi.' },
];

export function About() {
  useDocumentTitle('Biz haqimizda');
  const { settings } = useStore();
  const paragraphs = (settings.aboutText || '').split(/\n+/).filter((p) => p.trim());

  return (
    <>
      <section className="relative overflow-hidden bg-ink text-white">
        <div aria-hidden="true" className="absolute inset-0 opacity-[0.06]" style={{ backgroundImage: 'repeating-linear-gradient(90deg,#fff 0 2px,transparent 2px 30px)' }} />
        <div className="container-x relative py-20 sm:py-28">
          <p className="eyebrow animate-fade-up text-white/60">CORNICE DECOR STORE</p>
          <h1 className="mt-5 max-w-3xl animate-fade-up font-display text-5xl font-semibold leading-[1.05] [animation-delay:100ms] sm:text-6xl">
            {settings.aboutTitle || 'Biz haqimizda'}
          </h1>
        </div>
      </section>

      <section className="container-x grid gap-12 pt-16 sm:pt-24 lg:grid-cols-12">
        <Reveal className="lg:col-span-7">
          <div className="space-y-5 text-[17px] leading-[1.8] text-graphite">
            {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          </div>
          <Link to="/products" className="btn-primary mt-10">
            Katalogni ko‘rish <ArrowRight size={16} />
          </Link>
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
          {VALUES.map(({ icon: Icon, title, text }, i) => (
            <Reveal key={title} delay={i * 80} className="flex gap-4 rounded-2xl bg-mist p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white">
                <Icon size={19} strokeWidth={1.6} />
              </span>
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <div className="pt-20 sm:pt-28">
        <ContactSection />
      </div>
    </>
  );
}

export function Contacts() {
  useDocumentTitle('Aloqa');
  return (
    <div className="pt-12 sm:pt-16">
      <ContactSection />
    </div>
  );
}

export function NotFound() {
  useDocumentTitle('Sahifa topilmadi');
  return (
    <div className="container-x py-16">
      <EmptyState
        icon={Compass}
        title="Sahifa topilmadi"
        text="Siz qidirgan sahifa mavjud emas yoki ko‘chirilgan."
        action={<Link to="/" className="btn-primary">Bosh sahifaga qaytish</Link>}
      />
    </div>
  );
}
