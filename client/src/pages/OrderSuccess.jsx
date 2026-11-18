import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, Phone } from 'lucide-react';
import { formatPrice, telHref } from '../lib/format.js';
import { useDocumentTitle } from '../lib/hooks.js';
import { useStore } from '../context/StoreContext.jsx';
import { TelegramIcon } from '../components/ui.jsx';

export default function OrderSuccess() {
  useDocumentTitle('Buyurtma qabul qilindi');
  const { number } = useParams();
  const { state } = useLocation();
  const { settings } = useStore();
  const order = state?.order;
  const firstName = state?.name?.split(' ')[0];

  return (
    <div className="container-x py-14 sm:py-20">
      <div className="mx-auto max-w-2xl text-center">
        <span className="mx-auto flex h-20 w-20 animate-fade-up items-center justify-center rounded-full bg-ink text-white">
          <CheckCircle2 size={38} strokeWidth={1.6} />
        </span>
        <h1 className="mt-8 animate-fade-up font-display text-4xl font-semibold [animation-delay:100ms] sm:text-5xl">
          {firstName ? `Rahmat, ${firstName}!` : 'Rahmat!'}
        </h1>
        <p className="mt-4 animate-fade-up text-[15px] leading-relaxed text-muted [animation-delay:200ms]">
          Buyurtmangiz muvaffaqiyatli qabul qilindi. Operatorimiz tez orada siz bilan bog‘lanib, tafsilotlarni tasdiqlaydi.
        </p>

        <div className="mt-10 animate-fade-up rounded-3xl bg-mist p-6 text-left [animation-delay:300ms] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
            <span className="text-sm text-muted">Buyurtma raqami</span>
            <span className="rounded-full bg-ink px-4 py-1.5 font-mono text-sm font-bold tracking-wider text-white">{number}</span>
          </div>
          {order && (
            <>
              <ul className="space-y-2 py-5 text-sm">
                {order.items.map((i, idx) => (
                  <li key={idx} className="flex justify-between gap-4">
                    <span className="text-graphite">{i.name} × {i.quantity}</span>
                    <span className="shrink-0 font-semibold">{formatPrice(i.subtotal)}</span>
                  </li>
                ))}
              </ul>
              <div className="flex items-baseline justify-between border-t border-line pt-5">
                <span className="font-semibold">Jami</span>
                <span className="text-2xl font-bold">{formatPrice(order.totalAmount)}</span>
              </div>
            </>
          )}
          <p className="mt-5 text-xs text-muted">Buyurtma raqamini saqlab qo‘ying — u murojaat qilganingizda kerak bo‘ladi.</p>
        </div>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/products" className="btn-primary h-12">Xaridni davom ettirish</Link>
          {settings.telegram && (
            <a href={settings.telegram} target="_blank" rel="noreferrer" className="btn-outline h-12"><TelegramIcon size={16} /> Telegram</a>
          )}
          {settings.phone && (
            <a href={telHref(settings.phone)} className="btn-outline h-12"><Phone size={16} /> Qo‘ng‘iroq qilish</a>
          )}
        </div>
      </div>
    </div>
  );
}
