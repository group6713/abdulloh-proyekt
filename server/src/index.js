import 'dotenv/config';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import mongoose from 'mongoose';

import authRoutes from './routes/auth.js';
import categoryRoutes from './routes/categories.js';
import productRoutes from './routes/products.js';
import orderRoutes from './routes/orders.js';
import settingsRoutes from './routes/settings.js';
import uploadRoutes from './routes/upload.js';
import statsRoutes from './routes/stats.js';
import { notFoundApi, errorHandler } from './middleware/error.js';
import { ensureDefaults } from './utils/bootstrap.js';
import { LOCAL_UPLOAD_DIR, DB_IMAGE_PREFIX, findDbImage, useCloudinary } from './utils/storage.js';
import { prepareLocalEnv, startLocalMongo, openBrowser } from './config/local.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ---- Environment checks ----
// Without a real MONGODB_URI the store runs in "local mode" on this computer (see config/local.js)
const { local: LOCAL_MODE } = prepareLocalEnv();
// On a hosting platform the disk is wiped on every restart, so local mode would silently lose
// all orders and products. Refuse to start there without a real database.
if (LOCAL_MODE && (process.env.RENDER || process.env.REQUIRE_MONGODB_URI === 'true')) {
  console.error('✗ MONGODB_URI o‘rnatilmagan. Hostingda MongoDB Atlas ulanish satrini Environment bo‘limiga kiriting.');
  process.exit(1);
}
if (!process.env.JWT_SECRET) {
  console.error('✗ JWT_SECRET muhit o‘zgaruvchisi kerak (server/.env.example ga qarang)');
  process.exit(1);
}
if (process.env.JWT_SECRET.length < 32) {
  console.warn('⚠️  JWT_SECRET kamida 32 belgidan iborat bo‘lishi tavsiya etiladi');
}

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        'img-src': ["'self'", 'data:', 'blob:', 'https:'],
        'frame-src': ["'self'", 'https://yandex.uz', 'https://yandex.ru', 'https://yandex.com', 'https://www.google.com', 'https://maps.google.com'],
        'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
        'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        'connect-src': ["'self'"],
        // Off so the site also works over plain http://localhost; hosting adds HTTPS itself
        'upgrade-insecure-requests': null,
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(compression());

const origins = (process.env.CLIENT_URL || '').split(',').map((s) => s.trim()).filter(Boolean);
if (origins.length) app.use('/api', cors({ origin: origins }));

app.use(express.json({ limit: '1mb' }));

// ---- API ----
app.get('/api/health', (_req, res) =>
  res.json({ ok: true, db: mongoose.connection.readyState === 1, images: useCloudinary ? 'cloudinary' : 'mongodb' })
);
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/admin/stats', statsRoutes);
app.use('/api', notFoundApi);

// Images stored in MongoDB (used when Cloudinary isn't configured).
// Each URL points to one immutable image, so browsers may cache it for a year.
app.get(`${DB_IMAGE_PREFIX}:file`, async (req, res, next) => {
  try {
    const image = await findDbImage(req.params.file);
    if (!image) return res.status(404).json({ message: 'Rasm topilmadi' });
    res.setHeader('Content-Type', image.contentType);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    // .lean() returns BSON Binary; its .buffer holds exactly the image bytes
    const bytes = Buffer.isBuffer(image.data) ? image.data : Buffer.from(image.data.buffer);
    res.setHeader('Content-Length', bytes.length);
    return res.end(bytes);
  } catch (e) {
    return next(e);
  }
});

// Images saved on disk by earlier versions
app.use('/uploads', express.static(LOCAL_UPLOAD_DIR, { maxAge: '30d', fallthrough: false }));

// ---- React app (built by Vite) ----
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(
    express.static(clientDist, {
      index: false,
      setHeaders: (res, filePath) => {
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    })
  );
  app.get('*', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(clientDist, 'index.html'));
  });
} else {
  app.get('/', (_req, res) =>
    res.send('API ishlayapti. Frontend uchun: "npm run build" (loyiha ildizida) yoki "npm run dev:client".')
  );
}

app.use(errorHandler);

const BASE_PORT = Number(process.env.PORT) || 5000;

// If the port is busy (e.g. macOS AirPlay uses 5000), try the next few
function listen(port, attemptsLeft = 10) {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, () => resolve(port));
    server.once('error', (err) => {
      if (err.code === 'EADDRINUSE' && attemptsLeft > 0 && !process.env.PORT_STRICT) {
        console.warn(`⚠️  ${port}-port band, ${port + 1}-port sinab ko‘rilmoqda…`);
        resolve(listen(port + 1, attemptsLeft - 1));
      } else reject(err);
    });
  });
}

async function start() {
  const uri = LOCAL_MODE ? await startLocalMongo() : process.env.MONGODB_URI;
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  console.log('✓ MongoDB ga ulandi');
  await ensureDefaults();
  if (!useCloudinary) console.log('ℹ️  Rasmlar MongoDB bazasida saqlanadi (Cloudinary sozlanmagan).');
  const port = await listen(BASE_PORT);
  const url = `http://localhost:${port}`;
  console.log(`\n✓ Server ishga tushdi: ${url}`);
  console.log(`  Sayt:        ${url}`);
  console.log(`  Admin panel: ${url}/admin   (login: ${process.env.ADMIN_USERNAME || 'admin'})`);
  if (!fs.existsSync(clientDist)) console.log('  ⚠️  Sayt hali yig‘ilmagan: loyiha papkasida "npm run build" ni bajaring.');
  console.log('  To‘xtatish uchun: Ctrl + C\n');
  if (process.env.OPEN_BROWSER === '1') openBrowser(url);
}

start().catch((err) => {
  console.error('✗ Serverni ishga tushirib bo‘lmadi:', err.message);
  if (/querySrv|ENOTFOUND|authentication failed|bad auth/i.test(err.message)) {
    console.error('  MONGODB_URI ni tekshiring (login, parol, Atlas’da Network Access → 0.0.0.0/0).');
  }
  process.exit(1);
});

export default app;
