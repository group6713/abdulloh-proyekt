export function notFoundApi(_req, res) {
  res.status(404).json({ message: 'So‘ralgan manzil topilmadi' });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  // Response already streaming (e.g. a PDF) — let Express close the connection
  if (res.headersSent) return _next(err);
  if (err.name === 'MulterError') {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Rasm hajmi 8 MB dan oshmasligi kerak'
        : err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE'
          ? 'Bir martada ko‘pi bilan 10 ta rasm yuklash mumkin'
          : 'Fayl yuklashda xatolik';
    return res.status(400).json({ message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'So‘rov ma’lumotlari noto‘g‘ri' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'So‘rov hajmi juda katta' });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Noto‘g‘ri identifikator' });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'Bunday qiymat allaqachon mavjud' });
  }
  if (err.name === 'ValidationError') {
    const first = Object.values(err.errors || {})[0];
    return res.status(400).json({ message: first?.message || 'Ma’lumotlar noto‘g‘ri' });
  }

  const status = err.status || 500;
  if (status >= 500) console.error('[ERROR]', err);
  return res.status(status).json({
    message: status >= 500 ? 'Serverda xatolik yuz berdi. Keyinroq urinib ko‘ring' : err.message,
    errors: err.errors,
  });
}
