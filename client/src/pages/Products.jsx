import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Search, SearchX, X, SlidersHorizontal } from 'lucide-react';
import { api } from '../lib/api.js';
import { SORT_OPTIONS } from '../lib/constants.js';
import { useDebounced, useDocumentTitle } from '../lib/hooks.js';
import { useStore } from '../context/StoreContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { CategoryCard, CategorySelectOptions, EmptyState, PageLoader, ProductSkeleton, Spinner } from '../components/ui.jsx';

const LIMIT = 12;

export default function Products() {
  const [params, setParams] = useSearchParams();
  const { categories, loaded, findCategory } = useStore();
  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const sort = params.get('sort') || 'newest';

  const [term, setTerm] = useState(q);
  const debounced = useDebounced(term, 400);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const reqId = useRef(0);

  const catInfo = findCategory(category);
  const activeCat = catInfo?.category || null;
  const parentCat = catInfo?.parent || null;
  const waitingForCategories = Boolean(category && !loaded);
  const isSubcategoryView = Boolean(activeCat?.subcategories?.length && !q);

  useDocumentTitle(activeCat ? activeCat.name : 'Mahsulotlar');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [category]);

  const update = useCallback(
    (patch) => {
      const next = new URLSearchParams(params);
      Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
      if (next.get('sort') === 'newest') next.delete('sort');
      setParams(next, { replace: true });
    },
    [params, setParams]
  );

  // Header search changes the URL -> mirror into the input
  useEffect(() => setTerm(q), [q]);

  // Typing in the input -> update URL after a short pause
  useEffect(() => {
    if (debounced.trim() !== q) update({ q: debounced.trim() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const fetchPage = useCallback(
    async (p) => {
      const id = ++reqId.current;
      const sp = new URLSearchParams({ page: String(p), limit: String(LIMIT), sort });
      if (q) sp.set('q', q);
      if (category) sp.set('category', category);
      const res = await api(`/products?${sp}`);
      if (id !== reqId.current) return null;
      return res;
    },
    [q, category, sort]
  );

  useEffect(() => {
    if (waitingForCategories || isSubcategoryView) {
      setLoading(false);
      return undefined;
    }
    let alive = true;
    setLoading(true);
    setError('');
    fetchPage(1)
      .then((res) => {
        if (!alive || !res) return;
        setItems(res.items);
        setTotal(res.total);
        setPages(res.pages);
        setPage(1);
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [fetchPage, waitingForCategories, isSubcategoryView]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const res = await fetchPage(page + 1);
      if (res) {
        setItems((prev) => [...prev, ...res.items]);
        setPage(page + 1);
        setPages(res.pages);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoadingMore(false);
    }
  };

  if (waitingForCategories) return <PageLoader />;

  const hasFilters = q || category;
  // Stage 3 subcategories return to Stage 2 (their parent category); top-level categories return to Stage 1
  const backTo = parentCat ? `/products?category=${parentCat.slug}` : activeCat ? '/#kategoriyalar' : null;

  return (
    <div className="container-x pb-8 pt-10 sm:pt-14">
      {backTo && (
        <Link
          to={backTo}
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-ink transition hover:border-ink hover:bg-mist"
        >
          <ArrowLeft size={16} /> Orqaga
        </Link>
      )}

      <div className="mb-8 flex flex-col gap-2">
        <p className="eyebrow">{parentCat ? `Katalog · ${parentCat.name}` : 'Katalog'}</p>
        <h1 className="font-display text-4xl font-semibold sm:text-5xl">{activeCat ? activeCat.name : 'Barcha mahsulotlar'}</h1>
        {isSubcategoryView ? (
          <p className="max-w-2xl text-[15px] text-muted">{activeCat.subcategories.length} ta ichki kategoriya</p>
        ) : (
          activeCat?.description && <p className="max-w-2xl text-[15px] text-muted">{activeCat.description}</p>
        )}
      </div>

      {isSubcategoryView ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {activeCat.subcategories.map((sub, i) => (
            <div key={sub._id} className="animate-fade-up">
              <CategoryCard category={sub} index={i} />
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Toolbar */}
          <div className="mb-8 border-b border-line pb-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder="Nomi yoki tavsifi bo‘yicha qidirish..."
                  className="input h-12 rounded-full pl-11"
                  aria-label="Mahsulot qidirish"
                />
              </div>
              <div className="flex gap-3">
                <label className="relative flex-1 md:w-64 md:flex-none">
                  <SlidersHorizontal size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                  <select
                    value={category}
                    onChange={(e) => update({ category: e.target.value })}
                    className="input h-12 appearance-none rounded-full pl-10 pr-4"
                    aria-label="Kategoriya"
                  >
                    <option value="">Barcha kategoriyalar</option>
                    <CategorySelectOptions categories={categories} valueKey="slug" includeParent />
                  </select>
                </label>
                <select
                  value={sort}
                  onChange={(e) => update({ sort: e.target.value })}
                  className="input h-12 flex-1 appearance-none rounded-full md:w-64 md:flex-none"
                  aria-label="Saralash"
                >
                  {SORT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted">{loading ? 'Qidirilmoqda…' : `${total} ta mahsulot topildi`}</span>
              {q && (
                <button type="button" onClick={() => { setTerm(''); update({ q: '' }); }} className="flex items-center gap-1 rounded-full bg-mist px-3 py-1 text-xs font-medium">
                  “{q}” <X size={12} />
                </button>
              )}
              {activeCat && (
                <button type="button" onClick={() => update({ category: '' })} className="flex items-center gap-1 rounded-full bg-mist px-3 py-1 text-xs font-medium">
                  {activeCat.name} <X size={12} />
                </button>
              )}
            </div>
          </div>

          {error ? (
            <EmptyState
              icon={SearchX}
              title="Xatolik yuz berdi"
              text={error}
              action={<button type="button" onClick={() => window.location.reload()} className="btn-primary">Qayta yuklash</button>}
            />
          ) : loading ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => <ProductSkeleton key={i} />)}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="Hech narsa topilmadi"
              text={hasFilters ? 'Boshqa so‘z bilan qidirib ko‘ring yoki filtrlarni tozalang.' : 'Bu bo‘limda hozircha mahsulot yo‘q.'}
              action={
                hasFilters && (
                  <button type="button" onClick={() => { setTerm(''); setParams({}, { replace: true }); }} className="btn-primary">
                    Filtrlarni tozalash
                  </button>
                )
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
                {items.map((p) => (
                  <div key={p._id} className="animate-fade-up">
                    <ProductCard product={p} />
                  </div>
                ))}
              </div>
              {page < pages && (
                <div className="mt-14 flex justify-center">
                  <button type="button" onClick={loadMore} disabled={loadingMore} className="btn-outline min-w-[220px]">
                    {loadingMore ? <Spinner size={16} /> : null} Yana ko‘rsatish
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
