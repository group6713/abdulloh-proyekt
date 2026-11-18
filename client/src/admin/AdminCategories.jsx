import { useState } from 'react';
import { Plus, Pencil, Trash2, X, Save, FolderTree } from 'lucide-react';
import { api } from '../lib/api.js';
import { useDocumentTitle } from '../lib/hooks.js';
import { useStore } from '../context/StoreContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, SmartImage, Spinner } from '../components/ui.jsx';
import { ImageManager, PageHeader, useConfirm } from './shared.jsx';

const EMPTY = { name: '', description: '', order: 0, image: null };

function CategoryForm({ initial, onCancel, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(
    initial
      ? { name: initial.name, description: initial.description || '', order: initial.order || 0, image: initial.image?.url ? initial.image : null }
      : EMPTY
  );
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Kategoriya nomini kiriting');
      return;
    }
    setSaving(true);
    try {
      const body = { ...form, image: form.image || { url: '', publicId: '' } };
      if (initial) await api(`/categories/${initial._id}`, { method: 'PUT', auth: true, body });
      else await api('/categories', { method: 'POST', auth: true, body });
      toast.success(initial ? 'Kategoriya yangilandi' : 'Kategoriya qo‘shildi');
      onSaved();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="animate-fade-in rounded-2xl bg-white p-5 ring-2 ring-ink sm:p-6">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-semibold">{initial ? 'Kategoriyani tahrirlash' : 'Yangi kategoriya'}</h2>
        <button type="button" onClick={onCancel} className="icon-btn h-9 w-9" aria-label="Yopish"><X size={18} /></button>
      </div>
      <div className="grid gap-5 sm:grid-cols-[1fr_200px]">
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="cname">Nomi *</label>
            <input id="cname" autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" maxLength={100} placeholder="Masalan: Bambuk panellar" />
          </div>
          <div>
            <label className="label" htmlFor="cdesc">Tavsif</label>
            <textarea id="cdesc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input resize-none" maxLength={500} />
          </div>
          <div className="w-40">
            <label className="label" htmlFor="corder">Tartib raqami</label>
            <input id="corder" type="number" value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} className="input" />
            <p className="mt-1 text-xs text-muted">Kichik raqam — oldinroq</p>
          </div>
        </div>
        <div>
          <span className="label">Muqova rasmi</span>
          <ImageManager single images={form.image ? [form.image] : []} onChange={(list) => setForm({ ...form, image: list[0] || null })} />
        </div>
      </div>
      <div className="mt-6 flex gap-3">
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? <Spinner size={16} /> : <Save size={16} />} Saqlash
        </button>
        <button type="button" onClick={onCancel} className="btn-soft">Bekor qilish</button>
      </div>
    </form>
  );
}

export default function AdminCategories() {
  useDocumentTitle('Admin — Kategoriyalar');
  const { categories, refresh, loaded } = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const [editing, setEditing] = useState(null); // null | 'new' | category

  const remove = async (c) => {
    const ok = await confirm({
      title: 'Kategoriyani o‘chirasizmi?',
      text: c.productCount
        ? `“${c.name}” kategoriyasida mahsulotlar bor. Avval ularni boshqa kategoriyaga o‘tkazing.`
        : `“${c.name}” kategoriyasi o‘chiriladi.`,
      confirmText: 'O‘chirish',
    });
    if (!ok) return;
    try {
      await api(`/categories/${c._id}`, { method: 'DELETE', auth: true });
      toast.success('Kategoriya o‘chirildi');
      refresh();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const saved = () => {
    setEditing(null);
    refresh();
  };

  return (
    <>
      <PageHeader
        title="Kategoriyalar"
        subtitle="Saytdagi bo‘limlar va ularning tartibi"
        action={
          editing !== 'new' && (
            <button type="button" onClick={() => setEditing('new')} className="btn-primary self-start">
              <Plus size={16} /> Yangi kategoriya
            </button>
          )
        }
      />

      {editing === 'new' && (
        <div className="mb-4">
          <CategoryForm onCancel={() => setEditing(null)} onSaved={saved} />
        </div>
      )}

      {loaded && categories.length === 0 && editing !== 'new' ? (
        <EmptyState icon={FolderTree} title="Kategoriyalar yo‘q" text="Mahsulot qo‘shishdan oldin kamida bitta kategoriya yarating." />
      ) : (
        <ul className="space-y-3">
          {categories.map((c) =>
            editing && editing._id === c._id ? (
              <li key={c._id}><CategoryForm initial={c} onCancel={() => setEditing(null)} onSaved={saved} /></li>
            ) : (
              <li key={c._id} className="flex items-center gap-4 rounded-2xl bg-white p-4">
                <SmartImage src={c.image?.url} alt="" width={160} className="h-16 w-16 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{c.name}</p>
                  <p className="truncate text-xs text-muted">
                    {c.productCount} ta faol mahsulot · tartib: {c.order} · /{c.slug}
                  </p>
                </div>
                <button type="button" onClick={() => setEditing(c)} className="icon-btn h-9 w-9" aria-label="Tahrirlash"><Pencil size={16} /></button>
                <button type="button" onClick={() => remove(c)} className="icon-btn h-9 w-9" aria-label="O‘chirish"><Trash2 size={16} /></button>
              </li>
            )
          )}
        </ul>
      )}
    </>
  );
}
