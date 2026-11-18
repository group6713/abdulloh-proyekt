import { Link } from 'react-router-dom';
import { Phone, MapPin, Clock, Mail, ArrowUpRight } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { telHref } from '../lib/format.js';
import { Logo, TelegramIcon, InstagramIcon } from './ui.jsx';

export default function Footer() {
  const { settings, categories } = useStore();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-24 bg-ink text-white">
      <div className="container-x grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-4">
          <Logo light />
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-white/60">
            Bambuk panellar va dekorativ mahsulotlar — uyingiz va biznesingiz uchun zamonaviy, ekologik va chiroyli yechimlar.
          </p>
          <div className="mt-6 flex gap-3">
            {settings.telegram && (
              <a
                href={settings.telegram}
                target="_blank"
                rel="noreferrer"
                aria-label="Telegram"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 transition hover:border-white hover:bg-white hover:text-ink"
              >
                <TelegramIcon size={18} />
              </a>
            )}
            {settings.instagram && (
              <a
                href={settings.instagram}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 transition hover:border-white hover:bg-white hover:text-ink"
              >
                <InstagramIcon size={18} />
              </a>
            )}
            {settings.mapUrl && (
              <a
                href={settings.mapUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Xaritada ko‘rish"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 transition hover:border-white hover:bg-white hover:text-ink"
              >
                <MapPin size={18} />
              </a>
            )}
          </div>
        </div>

        <div className="lg:col-span-2">
          <h4 className="eyebrow mb-5 text-white/40">Sahifalar</h4>
          <ul className="space-y-3 text-sm text-white/70">
            <li><Link className="transition hover:text-white" to="/">Bosh sahifa</Link></li>
            <li><Link className="transition hover:text-white" to="/products">Mahsulotlar</Link></li>
            <li><Link className="transition hover:text-white" to="/about">Biz haqimizda</Link></li>
            <li><Link className="transition hover:text-white" to="/contacts">Aloqa</Link></li>
            <li><Link className="transition hover:text-white" to="/cart">Savat</Link></li>
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h4 className="eyebrow mb-5 text-white/40">Kategoriyalar</h4>
          <ul className="space-y-3 text-sm text-white/70">
            {categories.map((c) => (
              <li key={c._id}>
                <Link className="transition hover:text-white" to={`/products?category=${c.slug}`}>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h4 className="eyebrow mb-5 text-white/40">Aloqa</h4>
          <ul className="space-y-4 text-sm text-white/70">
            {settings.phone && (
              <li>
                <a href={telHref(settings.phone)} className="flex gap-3 transition hover:text-white">
                  <Phone size={16} className="mt-0.5 shrink-0" /> {settings.phone}
                </a>
              </li>
            )}
            {settings.phone2 && (
              <li>
                <a href={telHref(settings.phone2)} className="flex gap-3 transition hover:text-white">
                  <Phone size={16} className="mt-0.5 shrink-0" /> {settings.phone2}
                </a>
              </li>
            )}
            {settings.email && (
              <li>
                <a href={`mailto:${settings.email}`} className="flex gap-3 transition hover:text-white">
                  <Mail size={16} className="mt-0.5 shrink-0" /> {settings.email}
                </a>
              </li>
            )}
            {settings.address && (
              <li className="flex gap-3">
                <MapPin size={16} className="mt-0.5 shrink-0" />
                <span>
                  {settings.address}
                  {settings.mapUrl && (
                    <a href={settings.mapUrl} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-1 text-white underline-offset-4 hover:underline">
                      Xaritada ochish <ArrowUpRight size={14} />
                    </a>
                  )}
                </span>
              </li>
            )}
            {settings.workingHours?.length > 0 && (
              <li className="flex gap-3">
                <Clock size={16} className="mt-0.5 shrink-0" />
                <span className="space-y-1">
                  {settings.workingHours.map((h, i) => (
                    <span key={i} className="block">
                      {h.days}: <span className="text-white">{h.time}</span>
                    </span>
                  ))}
                </span>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-6 text-xs text-white/40 sm:flex-row">
          <p>© {year} CORNICE DECOR STORE. Barcha huquqlar himoyalangan.</p>
          <p>Bambuk panellar · Dekor · Karnizlar</p>
        </div>
      </div>
    </footer>
  );
}
