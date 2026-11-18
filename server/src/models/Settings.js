import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true },
    phone: { type: String, default: '+998 90 000 00 00' },
    phone2: { type: String, default: '' },
    email: { type: String, default: '' },
    telegram: { type: String, default: 'https://t.me/cornicedecor' },
    instagram: { type: String, default: 'https://instagram.com/cornicedecor' },
    address: { type: String, default: 'Toshkent shahri, Chilonzor tumani' },
    mapUrl: { type: String, default: 'https://yandex.uz/maps/10335/tashkent/' },
    mapEmbed: {
      type: String,
      default: 'https://yandex.uz/map-widget/v1/?ll=69.279737%2C41.311151&z=12',
    },
    workingHours: {
      type: [{ _id: false, days: String, time: String }],
      default: [
        { days: 'Dushanba – Shanba', time: '09:00 – 19:00' },
        { days: 'Yakshanba', time: '10:00 – 16:00' },
      ],
    },
    aboutTitle: { type: String, default: 'Biz haqimizda' },
    aboutText: {
      type: String,
      default:
        'CORNICE DECOR STORE — zamonaviy interyer uchun bambuk panellar, dekorativ va devor panellari, karnizlar hamda dekor mahsulotlarini taklif etuvchi do‘kon.\n\nBiz har bir mahsulotni sifat, ekologik tozalik va estetik ko‘rinish mezonlari asosida tanlaymiz. Maqsadimiz — uyingiz, ofisingiz yoki biznesingiz uchun chiroyli, mustahkam va uzoq xizmat qiladigan yechimlarni taqdim etish.\n\nMutaxassislarimiz mahsulot tanlash, o‘lcham hisoblash va o‘rnatish bo‘yicha bepul maslahat beradi.',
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
