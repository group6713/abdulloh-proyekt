import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true },
    phone: { type: String, default: '+998 90 989 82 84' },
    phone2: { type: String, default: '' },
    email: { type: String, default: '' },
    telegram: { type: String, default: 'https://t.me/corniceuz' },
    instagram: { type: String, default: 'https://www.instagram.com/cornice.uz' },
    address: { type: String, default: 'Toshkent shahri, Chilonzor tumani' },
    mapUrl: {
      type: String,
      default: 'https://yandex.uz/maps/org/cornice/231897154717/?ll=69.158542%2C41.253600&z=16.27',
    },
    mapEmbed: {
      type: String,
      default: 'https://yandex.uz/map-widget/v1/?ll=69.158542%2C41.253600&z=16.27',
    },
    workingHours: {
      type: [{ _id: false, days: String, time: String }],
      default: [
        { days: 'Dushanba', time: 'Dam olish kuni' },
        { days: 'Seshanba – Yakshanba', time: '09:00 – 18:00' },
      ],
    },
    aboutTitle: { type: String, default: 'Biz haqimizda' },
    aboutText: {
      type: String,
      default:
        'CORNICE DECOR STORE — zamonaviy interyer uchun bambuk panellar, dekorativ va devor panellari, karnizlar hamda dekor mahsulotlarini taklif etuvchi do‘kon.\n\nBiz har bir mahsulotni sifat, ekologik tozalik va estetik ko‘rinish mezonlari asosida tanlaymiz. Maqsadimiz — uyingiz, ofisingiz yoki biznesingiz uchun chiroyli, mustahkam va uzoq xizmat qiladigan yechimlarni taqdim etish.',
    },
    heroImage: {
      type: String,
      default:
        'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=2000&q=80',
    },
    deliveryNote: {
      type: String,
      default: 'Toshkent bo‘ylab yetkazib berish. Viloyatlarga — kelishuv asosida.',
    },
  },
  { timestamps: true }
);

settingsSchema.statics.getMain = async function getMain() {
  let doc = await this.findOne({ key: 'main' });
  if (!doc) doc = await this.create({ key: 'main' });
  return doc;
};

export default mongoose.model('Settings', settingsSchema);
