import { useState } from 'react';
import { Minus, Plus, ImageOff, Loader2 } from 'lucide-react';
import { img } from '../lib/format.js';
import { useReveal } from '../lib/hooks.js';

export function TelegramIcon({ size = 18, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M21.94 4.3a1.2 1.2 0 0 0-1.62-1.3L2.8 9.77c-1.03.4-1.02 1.86.02 2.24l4.36 1.6 1.69 5.36c.25.8 1.26 1.04 1.84.43l2.44-2.54 4.6 3.4c.7.52 1.71.13 1.88-.72l2.3-15.24ZM9.6 14.06l8.28-6.97-6.62 8.12-.27 2.67-1.39-3.82Z" />
    </svg>
  );
}

export function InstagramIcon({ size = 18, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Logo({ light = false, compact = false }) {
  // Round emblem: thin ring with "CORNICE" and "decor store" centred inside
  const fg = light ? '#FFFFFF' : '#111111';
  const bg = light ? '#111111' : '#FFFFFF';
  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label="CORNICE decor store"
      className={`shrink-0 font-sans ${compact ? 'h-10 w-10' : 'h-[52px] w-[52px] lg:h-[60px] lg:w-[60px]'}`}
    >
      <circle cx="50" cy="50" r="48.5" fill={bg} stroke={fg} strokeWidth="1.5" />
      <text x="50" y="52" textAnchor="middle" fill={fg} fontSize="15.5" fontWeight="300" letterSpacing="1.6">
        CORNICE
      </text>
      <text x="50" y="65" textAnchor="middle" fill={fg} fontSize="9" fontWeight="400" letterSpacing="0.6">
        decor store
      </text>
    </svg>
  );
}

export function SmartImage({ src, alt, width = 800, className = '', imgClassName = '', eager = false }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  if (!src || failed) {
    return (
      <div className={`flex items-center justify-center bg-mist text-muted ${className}`}>
        <ImageOff size={28} strokeWidth={1.4} />
      </div>
    );
  }
  return (
    <div className={`overflow-hidden bg-mist ${className}`}>
      <img
        src={img(src, width)}
        alt={alt || ''}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'} ${imgClassName}`}
      />
    </div>
  );
}

export function QuantityStepper({ value, onChange, min = 1, max = 9999, size = 'md' }) {
  const h = size === 'sm' ? 'h-9' : 'h-11';
  const w = size === 'sm' ? 'w-9' : 'w-11';
  return (
    <div className={`inline-flex ${h} items-center rounded-full border border-line bg-white`}>
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        className={`${w} ${h} flex items-center justify-center rounded-full text-ink transition hover:bg-mist disabled:opacity-30`}
        aria-label="Kamaytirish"
      >
        <Minus size={15} />
      </button>
      <input
        type="number"
        inputMode="numeric"
        value={value}
        min={min}
        max={max}
        onChange={(e) => {
          const n = Number.parseInt(e.target.value, 10);
          if (Number.isFinite(n)) onChange(Math.max(min, Math.min(max, n)));
        }}
        className="w-10 bg-transparent text-center text-sm font-semibold outline-none"
        aria-label="Miqdor"
      />
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className={`${w} ${h} flex items-center justify-center rounded-full text-ink transition hover:bg-mist disabled:opacity-30`}
        aria-label="Ko‘paytirish"
      >
        <Plus size={15} />
      </button>
    </div>
  );
}

export function Spinner({ size = 20, className = '' }) {
  return <Loader2 size={size} className={`animate-spin ${className}`} />;
}

export function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-muted">
      <Spinner size={28} />
    </div>
  );
}

export function Reveal({ as: Tag = 'div', className = '', children, delay = 0 }) {
  const ref = useReveal();
  return (
    <Tag ref={ref} className={`reveal ${className}`} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </Tag>
  );
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl bg-mist px-6 py-16 text-center">
      {Icon && (
        <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-white text-ink">
          <Icon size={26} strokeWidth={1.5} />
        </span>
      )}
      <h3 className="font-display text-2xl font-semibold">{title}</h3>
      {text && <p className="mt-2 max-w-md text-sm text-muted">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ProductSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[4/5] rounded-2xl bg-mist" />
      <div className="mt-4 h-3 w-1/3 rounded bg-mist" />
      <div className="mt-3 h-4 w-3/4 rounded bg-mist" />
      <div className="mt-3 h-4 w-1/2 rounded bg-mist" />
    </div>
  );
}

export function SectionHeading({ eyebrow, title, text, align = 'left', action }) {
  return (
    <div className={`mb-10 flex flex-col gap-4 sm:mb-12 ${align === 'center' ? 'items-center text-center' : 'sm:flex-row sm:items-end sm:justify-between'}`}>
      <div className={align === 'center' ? 'max-w-2xl' : 'max-w-2xl'}>
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h2 className="section-title">{title}</h2>
        {text && <p className="mt-4 text-[15px] leading-relaxed text-muted">{text}</p>}
      </div>
      {action}
    </div>
  );
}
