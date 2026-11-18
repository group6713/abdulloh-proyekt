import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Trash2, ExternalLink } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatPrice } from '../lib/format.js';
import { UNITS } from '../lib/constants.js';
import { useDocumentTitle } from '../lib/hooks.js';
import { useStore } from '../context/StoreContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { PageLoader, Spinner } from '../components/ui.jsx';
import { ImageManager, Toggle, useConfirm } from './shared.jsx';

const EMPTY = {
  name: '',
  price: '',
  oldPrice: '',
  unit: 'dona',
  category: '',
  shortDescription: '',
  description: '',
  images: [],
  stock: '',
  inStock: true,
  isActive: true,
  featured: false,
};

const DESCRIPTION_TEMPLATE = `Xususiyatlari:
-

Material:
O‘lchamlari:
Rangi:
Qalinligi:
Ishlab chiqaruvchi:

Qo‘shimcha ma’lumot:
`;

export default function ProductForm() {
  const { id } = useParams();
  const isNew = !id; // /admin/products/new
  useDocumentTitle(isNew ? 'Admin — Yangi mahsulot' : 'Admin — Mahsulotni tahrirlash');
  const { categories, refresh: refreshStore } = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [original, setOriginal] = useState(null);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isNew) return;
    setLoading(true);
    api(`/products/admin/${id}`, { auth: true })
      .then((p) => {
        const f = {
          name: p.name,
          price: String(p.price),
          oldPrice: p.oldPrice ? String(p.oldPrice) : '',
          unit: p.unit || 'dona',
          category: p.category?._id || p.category || '',
          shortDescription: p.shortDescription || '',
          description: p.description || '',
          images: p.images || [],
          stock: p.stock === null || p.stock === undefined ? '' : String(p.stock),
          inStock: p.inStock,
          isActive: p.isActive,
          featured: p.featured,
        };
        setForm(f);
        setOriginal(p);
      })
      .catch((e) => {
        toast.error(e.message);
        navigate('/admin/products', { replace: true });
      })
      .finally(() => setLoading(false));
  }, [id, isNew, navigate, toast]);

  const set = (k) => (e) => {
    const v = e?.target ? e.target.value : e;
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Mahsulot nomini kiriting';
    if (form.price === '' || Number(form.price) < 0 || !Number.isFinite(Number(form.price))) e.price = 'To‘g‘ri narx kiriting';
    if (form.oldPrice !== '' && (Number(form.oldPrice) < 0 || !Number.isFinite(Number(form.oldPrice)))) e.oldPrice = 'Eski narx noto‘g‘ri';
    if (!form.category) e.category = 'Kategoriyani tanlang';
    if (form.stock !== '' && (!Number.isInteger(Number(form.stock)) || Number(form.stock) < 0)) e.stock = 'Soni 0 yoki undan katta butun son bo‘lsin';
    return e;
  };

  const save = async (ev) => {
    ev.preventDefault();
    const v = validate();
    setErrors(v);
    if (Object.keys(v).length) {
      toast.error(Object.values(v)[0]);
      return;
    }
    if (!form.images.length) {
      const ok = await confirm({
        title: 'Rasmsiz saqlaysizmi?',
        text: 'Mahsulot rasmi yo‘q. Xaridorlar uchun kamida bitta rasm qo‘shish tavsiya etiladi.',
        confirmText: 'Baribir saqlash',
      });
      if (!ok) return;
    }
    setSaving(true);
    try {
      const body = {
        ...form,
        price: Number(form.price),
        oldPrice: form.oldPrice === '' ? null : Number(form.oldPrice),
        stock: form.stock === '' ? null : Number(form.stock),
      };
      if (isNew) {
        const created = await api('/products', { method: 'POST', auth: true, body });
        toast.success('Mahsulot qo‘shildi');
        refreshStore();
        navigate(`/admin/products/${created._id}`, { replace: true });
        return;
      }
      const saved = await api(`/products/${id}`, { method: 'PUT', auth: true, body });
      toast.success('O‘zgarishlar saqlandi');
      refreshStore();
      setOriginal(saved);
    } catch (e) {
      if (e.errors) setErrors(e.errors);
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    const ok = await confirm({
      title: 'Mahsulotni o‘chirasizmi?',
      text: `“${original?.name}” va uning rasmlari butunlay o‘chiriladi.`,
      confirmText: 'O‘chirish',
    });
    if (!ok) return;
    try {
      await api(`/products/${id}`, { method: 'DELETE', auth: true });
      toast.success('Mahsulot o‘chirildi');
      refreshStore();
      navigate('/admin/products', { replace: true });
    } catch (e) {
      toast.error(e.message);
    }
  };

  if (loading) return <PageLoader />;

  const err = (k) => errors[k] && <p className="field-error">{errors[k]}</p>;
  const cls = (k) => `input ${errors[k] ? 'input-error' : ''}`;

  return (
    <form onSubmit={save}>
      <Link to="/admin/products" className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft size={16} /> Mahsulotlar
      </Link>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">{isNew ? 'Yangi mahsulot' : 'Mahsulotni tahrirlash'}</h1>
        {original?.isActive && (
          <a href={`/products/${original.slug}`} target="_blank" rel="noreferrer" className="btn-soft btn-sm self-start">
            <ExternalLink size={14} /> Saytda ko‘rish
          </a>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <section className="space-y-5 rounded-2xl bg-white p-5 sm:p-6">
            <div>
              <label className="label" htmlFor="name">Mahsulot nomi *</label>
              <input id="name" value={form.name} onChange={set('name')} className={cls('name')} maxLength={200} placeholder="Masalan: Bambuk panel “Natural” 3D" />
              {err('name')}
            </div>
            <div>
              <label className="label" htmlFor="short">Qisqacha tavsif</label>
              <textarea id="short" rows={2} value={form.shortDescription} onChange={set('shortDescription')} className="input resize-none" maxLength={300} placeholder="Mahsulot kartochkasida ko‘rinadigan 1–2 jumla" />
              <p className="mt-1 text-right text-xs text-muted">{form.shortDescription.length}/300</p>
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="label mb-0" htmlFor="desc">Batafsil tavsif</label>
                {!form.description && (
                  <button type="button" onClick={() => set('description')(DESCRIPTION_TEMPLATE)} className="text-xs font-semibold underline-offset-4 hover:underline">
                    Shablonni qo‘yish
                  </button>
                )}
              </div>
              <textarea
                id="desc"
                rows={12}
                value={form.description}
                onChange={set('description')}
                className="input font-[450] leading-relaxed"
                maxLength={10000}
                placeholder={'Xususiyatlari, materiali, o‘lchamlari, rangi va boshqa ma’lumotlar.\nHar bir ma’lumotni yangi qatordan yozing — saytda xuddi shunday ko‘rinadi.'}
              />
              <p className="mt-1 text-xs text-muted">Xususiyatlar, material, o‘lcham, rang va boshqa tafsilotlar. Qator tashlashlar saqlanadi.</p>
            </div>
          </section>

          <section className="rounded-2xl bg-white p-5 sm:p-6">
            <h2 className="mb-1 font-semibold">Rasmlar</h2>
            <p className="mb-4 text-xs text-muted">Birinchi rasm — asosiy. Tartibni o‘qlar bilan o‘zgartiring. Ko‘pi bilan 12 ta.</p>
            <ImageManager images={form.images} onChange={set('images')} />
          </section>
        </div>

        <div className="space-y-4">
          <section className="space-y-5 rounded-2xl bg-white p-5 sm:p-6">
            <div>
              <label className="label" htmlFor="cat">Kategoriya *</label>
              <select id="cat" value={form.category} onChange={set('category')} className={cls('category')}>
                <option value="">Tanlang</option>
                {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
              {err('category')}
              {categories.length === 0 && (
                <p className="mt-1 text-xs text-muted">Avval <Link to="/admin/categories" className="underline">kategoriya qo‘shing</Link>.</p>
              )}
            </div>
            <div className="grid grid-cols-[1fr_110px] gap-3">
              <div>
                <label className="label" htmlFor="price">Narx (so‘m) *</label>
                <input id="price" type="number" inputMode="numeric" min={0} step={1} value={form.price} onChange={set('price')} className={cls('price')} placeholder="0" />
              </div>
              <div>
                <label className="label" htmlFor="unit">Birlik</label>
                <select id="unit" value={form.unit} onChange={set('unit')} className="input px-3">
                  {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                  {!UNITS.includes(form.unit) && <option value={form.unit}>{form.unit}</option>}
                </select>
              </div>
            </div>
            {err('price')}
            {form.price !== '' && Number(form.price) >= 0 && <p className="-mt-3 text-xs text-muted">Saytda: {formatPrice(form.price)} / {form.unit}</p>}
            <div>
              <label className="label" htmlFor="old">Eski narx <span className="font-normal text-muted">(chegirma uchun)</span></label>
              <input id="old" type="number" inputMode="numeric" min={0} value={form.oldPrice} onChange={set('oldPrice')} className={cls('oldPrice')} placeholder="Bo‘sh qoldirish mumkin" />
              {err('oldPrice')}
            </div>
            <div>
              <label className="label" htmlFor="stock">Sotuvda nechta bor <span className="font-normal text-muted">({form.unit})</span></label>
              <input id="stock" type="number" inputMode="numeric" min={0} step={1} value={form.stock} onChange={set('stock')} className={cls('stock')} placeholder="Bo‘sh qoldirish mumkin" />
              {err('stock')}
              <p className="mt-1 text-xs text-muted">Soni kiritilsa, “Sotuvda mavjud” avtomatik belgilanadi: 0 bo‘lsa — mavjud emas.</p>
            </div>
          </section>

          <section className="space-y-4 rounded-2xl bg-white p-5 sm:p-6">
            <Toggle checked={form.isActive} onChange={set('isActive')} label="Saytda ko‘rsatish" />
            {form.stock === '' ? (
              <Toggle checked={form.inStock} onChange={set('inStock')} label="Sotuvda mavjud" />
            ) : (
              <p className="text-sm">
                {Number(form.stock) > 0 ? 'Sotuvda mavjud' : 'Sotuvda mavjud emas'}
                <span className="block text-xs text-muted">Soniga qarab avtomatik</span>
              </p>
            )}
            <Toggle checked={form.featured} onChange={set('featured')} label="Bosh sahifada (tanlangan)" />
          </section>

          <div className="sticky bottom-4 space-y-2">
            <button type="submit" disabled={saving} className="btn-primary h-12 w-full shadow-xl">
              {saving ? <Spinner size={16} /> : <Save size={16} />} {isNew ? 'Mahsulotni qo‘shish' : 'Saqlash'}
            </button>
            {!isNew && (
              <button type="button" onClick={remove} className="btn-soft h-11 w-full bg-white">
                <Trash2 size={15} /> O‘chirish
              </button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
