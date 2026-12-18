import { Link } from 'react-router-dom';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatPrice } from '../lib/format.js';
import { SmartImage } from './ui.jsx';
import { cartLimitMessage, isSoldOut } from '../lib/stock.js';

export default function ProductCard({ product }) {
  const { add } = useCart();
  const toast = useToast();
  const href = `/products/${product.slug}`;
  const second = product.images?.[1]?.url;

  const soldOut = isSoldOut(product);

  const onAdd = () => {
    const result = add(product, 1);
    if (!result.ok) toast.error(cartLimitMessage(result, product.unit || 'dona'));
    else toast.success(`“${product.name}” savatga qo‘shildi`);
  };

  return (
    <article className="group flex h-full flex-col">
      <Link to={href} className="relative block overflow-hidden rounded-2xl" aria-label={product.name}>
        <SmartImage
          src={product.images?.[0]?.url}
          alt={product.name}
          width={700}
          className="aspect-[4/5] w-full"
          imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        {second && (
          <SmartImage
            src={second}
            alt=""
            width={700}
            className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          />
        )}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {soldOut && (
            <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-ink">Tugagan</span>
          )}
          {product.oldPrice > product.price && (
            <span className="rounded-full bg-ink px-3 py-1 text-[11px] font-semibold text-white">
              −{Math.round((1 - product.price / product.oldPrice) * 100)}%
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col pt-4">
        {product.category?.name && (
          <Link
            to={`/products?category=${product.category.slug}`}
            className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted transition hover:text-ink"
          >
            {product.category.name}
          </Link>
        )}
        <h3 className="mt-1.5 text-[15px] font-semibold leading-snug text-ink">
          <Link to={href} className="transition hover:opacity-70">
            {product.name}
          </Link>
        </h3>
        {product.shortDescription && (
          <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted">{product.shortDescription}</p>
        )}
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-[17px] font-bold text-ink">{formatPrice(product.price)}</span>
          {product.unit && product.unit !== 'dona' && <span className="text-xs text-muted">/ {product.unit}</span>}
          {product.oldPrice > product.price && (
            <span className="text-xs text-muted line-through">{formatPrice(product.oldPrice)}</span>
          )}
        </div>
        <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
          <button
            type="button"
            onClick={onAdd}
            disabled={soldOut}
            className="btn-primary btn-sm h-10 px-3"
          >
            <ShoppingBag size={15} /> {soldOut ? 'Tugagan' : 'Savatga'}
          </button>
          <Link to={href} className="btn-outline btn-sm h-10 px-3">
            Batafsil <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}
