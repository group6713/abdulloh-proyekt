import { Phone, MapPin, ArrowUpRight, Mail } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { telHref } from '../lib/format.js';
import { TelegramIcon, InstagramIcon, Reveal } from './ui.jsx';

export default function ContactSection({ showHeading = true }) {
  const { settings } = useStore();

  return (
    <section className="container-x">
      {showHeading && (
        <Reveal className="mb-10 max-w-2xl sm:mb-12">
          <p className="eyebrow mb-3">Aloqa</p>
          <h2 className="section-title">Biz bilan bog‘laning</h2>
          <p className="mt-4 text-[15px] leading-relaxed text-muted">
            Mahsulot tanlash, o‘lcham hisoblash yoki buyurtma bo‘yicha savollaringiz bormi? Qo‘ng‘iroq qiling yoki yozing.
          </p>
        </Reveal>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <Reveal className="space-y-4 lg:col-span-2">
          <div className="card space-y-4 p-6 text-sm">
            {settings.phone && (
              <a href={telHref(settings.phone)} className="flex items-center gap-4 transition hover:opacity-70">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mist"><Phone size={18} /></span>
                <span>
                  <span className="block text-xs text-muted">Telefon</span>
                  <span className="font-semibold">{settings.phone}</span>
                  {settings.phone2 && <span className="block font-semibold">{settings.phone2}</span>}
                </span>
              </a>
            )}
            {settings.email && (
              <a href={`mailto:${settings.email}`} className="flex items-center gap-4 transition hover:opacity-70">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mist"><Mail size={18} /></span>
                <span>
                  <span className="block text-xs text-muted">Email</span>
                  <span className="font-semibold">{settings.email}</span>
                </span>
              </a>
            )}
            {settings.address && (
              <div className="flex items-center gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mist"><MapPin size={18} /></span>
                <span>
                  <span className="block text-xs text-muted">Manzil</span>
                  <span className="font-semibold">{settings.address}</span>
                </span>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2 pt-2">
              {settings.telegram && (
                <a href={settings.telegram} target="_blank" rel="noreferrer" className="btn-primary btn-sm h-11">
                  <TelegramIcon size={16} /> Telegram
                </a>
              )}
              {settings.instagram && (
                <a href={settings.instagram} target="_blank" rel="noreferrer" className="btn-outline btn-sm h-11">
                  <InstagramIcon size={16} /> Instagram
                </a>
              )}
            </div>
          </div>
        </Reveal>

        <Reveal className="relative min-h-[340px] overflow-hidden rounded-2xl bg-mist lg:col-span-3" delay={120}>
          {settings.mapEmbed ? (
            <iframe
              title="Do‘kon joylashuvi xaritada"
              src={settings.mapEmbed}
              className="absolute inset-0 h-full w-full grayscale"
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-muted">
              <MapPin size={32} strokeWidth={1.4} />
            </div>
          )}
          {settings.mapUrl && (
            <a
              href={settings.mapUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-primary btn-sm absolute bottom-4 right-4 shadow-xl"
            >
              Xaritada ochish <ArrowUpRight size={14} />
            </a>
          )}
        </Reveal>
      </div>
    </section>
  );
}
