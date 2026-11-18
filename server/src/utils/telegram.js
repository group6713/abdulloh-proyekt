const STATUS_UZ = {
  new: 'Yangi buyurtma',
  confirmed: 'Tasdiqlandi',
  delivering: 'Yetkazilmoqda',
  completed: 'Yakunlandi',
  cancelled: 'Bekor qilindi',
};

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const money = (n) => `${new Intl.NumberFormat('ru-RU').format(n)} so‘m`;

// Optional: notify the shop owner in Telegram about a new order
export async function notifyNewOrder(order) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;

  const c = order.customer;
  const lines = [
    `🛍 <b>${STATUS_UZ[order.status]}: ${esc(order.orderNumber)}</b>`,
    '',
    `👤 ${esc(c.fullName)}${c.age ? `, ${c.age} yosh` : ''}`,
    `📞 ${esc(c.phone)}`,
    `📍 ${esc(c.region)}, ${esc(c.address)}, ${esc(c.street)}`,
    c.notes ? `📝 ${esc(c.notes)}` : null,
    '',
    ...order.items.map((i) => `• ${esc(i.name)} — ${i.quantity} × ${money(i.price)}`),
    '',
    `💰 <b>Jami: ${money(order.totalAmount)}</b>`,
  ].filter((l) => l !== null);

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: lines.join('\n'), parse_mode: 'HTML' }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.warn('Telegram xabarnoma yuborilmadi:', res.status);
  } catch (e) {
    console.warn('Telegram xabarnoma xatosi:', e.message);
  }
}
