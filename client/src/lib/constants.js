export const REGIONS = [
  'Toshkent shahri',
  'Toshkent viloyati',
  'Andijon viloyati',
  'Buxoro viloyati',
  'Farg‘ona viloyati',
  'Jizzax viloyati',
  'Xorazm viloyati',
  'Namangan viloyati',
  'Navoiy viloyati',
  'Qashqadaryo viloyati',
  'Qoraqalpog‘iston Respublikasi',
  'Samarqand viloyati',
  'Sirdaryo viloyati',
  'Surxondaryo viloyati',
];

export const ORDER_STATUS = {
  new: { label: 'Yangi buyurtma', className: 'bg-ink text-white' },
  confirmed: { label: 'Tasdiqlandi', className: 'bg-graphite/10 text-graphite' },
  delivering: { label: 'Yetkazilmoqda', className: 'bg-mist text-ink ring-1 ring-ink/20' },
  completed: { label: 'Yakunlandi', className: 'bg-white text-ink ring-1 ring-ink' },
  cancelled: { label: 'Bekor qilindi', className: 'bg-mist text-muted line-through' },
};

export const ORDER_STATUS_KEYS = Object.keys(ORDER_STATUS);

// Statuses the admin works with directly (filter tabs, status buttons)
export const ADMIN_ORDER_STATUS_KEYS = ['confirmed', 'completed', 'cancelled'];

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Avval yangilari' },
  { value: 'price_asc', label: 'Narx: arzonidan qimmatiga' },
  { value: 'price_desc', label: 'Narx: qimmatidan arzoniga' },
];

export const UNITS = ['dona', 'm²', 'metr', 'list', 'to‘plam', 'kg'];

export const STORE_NAME = 'CORNICE DECOR STORE';
