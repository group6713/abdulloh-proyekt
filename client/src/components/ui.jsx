import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ImageOff, Loader2, ArrowUpRight } from 'lucide-react';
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

/**
 * Quantity picker limited to min..max.
 * Typing a number above `max` snaps back to `max` and shows `maxMessage` in red;
 * 0, negative or empty values are not accepted (reset to the last valid value).
 */
export function QuantityStepper({ value, onChange, min = 1, max = 9999, size = 'md', maxMessage, disabled = false }) {
  const h = size === 'sm' ? 'h-9' : 'h-11';
  const w = size === 'sm' ? 'w-9' : 'w-11';
  const [text, setText] = useState(String(value));
  const [warn, setWarn] = useState('');
  const [prevValue, setPrevValue] = useState(value);
  if (prevValue !== value) {
    setPrevValue(value);
    setText(String(value));
  }

  const commit = (n) => {
    if (n > max) {
      setWarn(maxMessage || `Ko‘pi bilan ${max} ta`);
      setText(String(max));
      onChange(max);
      return;
    }
    setWarn('');
    const v = Math.max(min, n);
    setText(String(v));
    onChange(v);
  };

  return (
    <div className="inline-flex flex-col">
      <div className={`inline-flex ${h} items-center rounded-full border bg-white ${warn ? 'border-red-500' : 'border-line'} ${disabled ? 'opacity-50' : ''}`}>
        <button
          type="button"
          onClick={() => commit(value - 1)}
          disabled={disabled || value <= min}
          className={`${w} ${h} flex items-center justify-center rounded-full text-ink transition hover:bg-mist disabled:opacity-30`}
          aria-label="Kamaytirish"
        >
          <Minus size={15} />
        </button>
        <input
          type="number"
          inputMode="numeric"
          value={text}
          min={min}
          max={max}
          step={1}
          disabled={disabled}
          onKeyDown={(e) => {
            if (['-', '+', 'e', 'E', '.', ','].includes(e.key)) e.preventDefault();
          }}
          onChange={(e) => {
            const raw = e.target.value.replace(/\D/g, '');
            setText(raw);
            if (raw === '') return; // let the user clear the field while typing
            const n = Number.parseInt(raw, 10);
            if (n >= min) commit(n);
          }}
          onBlur={() => {
            const n = Number.parseInt(text, 10);
            if (!Number.isFinite(n) || n < min) setText(String(value));
          }}
          className="w-12 bg-transparent text-center text-sm font-semibold outline-none"
          aria-label="Miqdor"
          aria-invalid={warn ? true : undefined}
        />
        <button
          type="button"
          onClick={() => commit(value + 1)}
          disabled={disabled || value >= max}
          className={`${w} ${h} flex items-center justify-center rounded-full text-ink transition hover:bg-mist disabled:opacity-30`}
          aria-label="Ko‘paytirish"
        >
          <Plus size={15} />
        </button>
      </div>
      {warn && (
        <p className="mt-1 text-xs font-medium text-red-600" role="alert">
          {warn}
        </p>
      )}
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

/** Dark minimalist category card shared between the main catalog and subcategory drill-down views. */
export function CategoryCard({ category, index = 0 }) {
  const hasSubs = category.subcategories?.length > 0;
  const countText = hasSubs
    ? `${category.subcategories.length} ta kategoriya`
    : `${category.productCount} ta mahsulot`;

  return (
    <Link
      to={`/products?category=${category.slug}`}
      className="group relative flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-2xl bg-graphite p-4 text-white sm:aspect-[16/10] sm:p-6"
    >
      {category.image?.url ? (
        <SmartImage
          src={category.image.url}
          alt={category.name}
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
              index % 2
                ? 'repeating-linear-gradient(90deg,#2c2c2c 0 14px,#242424 14px 16px)'
                : 'repeating-linear-gradient(0deg,#1a1a1a 0 18px,#242424 18px 20px)',
          }}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
      <div className="relative flex items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium text-white/60">{countText}</p>
          <h3 className="mt-1 font-display text-xl font-semibold leading-tight sm:text-3xl">{category.name}</h3>
        </div>
        <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-ink transition-transform duration-500 group-hover:rotate-45 sm:flex">
          <ArrowUpRight size={18} />
        </span>
      </div>
    </Link>
  );
}

/** Renders top-level categories and nested optgroups for filter and form selects. */
export function CategorySelectOptions({ categories, valueKey = '_id', includeParent = false, currentValue = '' }) {
  return categories.map((c) => {
    const parentVal = c[valueKey];
    if (c.subcategories?.length) {
      return (
        <optgroup key={c._id} label={c.name}>
          {(includeParent || currentValue === parentVal) && (
            <option value={parentVal}>{includeParent ? `${c.name} (barchasi)` : c.name}</option>
          )}
          {c.subcategories.map((s) => (
            <option key={s._id} value={s[valueKey]}>
              {s.name}
            </option>
          ))}
        </optgroup>
      );
    }
    return (
      <option key={c._id} value={parentVal}>
        {c.name}
      </option>
    );
  });
}
