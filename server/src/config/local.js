// "Local mode": lets the store run on a personal computer with zero setup.
// - No MONGODB_URI -> starts a private MongoDB on this computer (data kept in server/local-data)
// - No JWT_SECRET  -> generates one and remembers it in server/local-data/.jwt-secret
// - No ADMIN_PASSWORD -> uses the default 455217 (server side only)
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { exec } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const LOCAL_DATA_DIR = path.resolve(__dirname, '../../local-data');

function isPlaceholderUri(uri) {
  return !uri || /xxxxx|USER:PASSWORD|LOGIN:PAROL/i.test(uri);
}

export function prepareLocalEnv() {
  const local = isPlaceholderUri(process.env.MONGODB_URI);
  if (!local) return { local: false };

  fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });

  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.startsWith('change-me')) {
    const file = path.join(LOCAL_DATA_DIR, '.jwt-secret');
    if (!fs.existsSync(file)) fs.writeFileSync(file, crypto.randomBytes(48).toString('hex'));
    process.env.JWT_SECRET = fs.readFileSync(file, 'utf8').trim();
  }
  if (!process.env.ADMIN_PASSWORD) process.env.ADMIN_PASSWORD = '455217';
  return { local: true };
}

let mongod = null;

export async function startLocalMongo() {
  const dbPath = path.join(LOCAL_DATA_DIR, 'db');
  fs.mkdirSync(dbPath, { recursive: true });
  console.log('… Lokal ma’lumotlar bazasi ishga tushirilmoqda (birinchi marta 1–3 daqiqa olishi mumkin, MongoDB yuklab olinadi)');
  const { MongoMemoryServer } = await import('mongodb-memory-server-core');
  try {
    mongod = await MongoMemoryServer.create({
      instance: { dbPath, storageEngine: 'wiredTiger', dbName: 'cornice_decor' },
    });
  } catch (e) {
    throw new Error(
      /Download|ENOTFOUND|ECONNRESET|ETIMEDOUT/i.test(e.message)
        ? 'MongoDB ni yuklab bo‘lmadi. Internet aloqasini tekshirib, qayta ishga tushiring (faqat birinchi marta internet kerak).'
        : /lock|already in use|exclusive/i.test(e.message)
          ? 'Do‘kon allaqachon boshqa oynada ishlab turibdi. Avvalgi oynani yoping va qayta urinib ko‘ring.'
          : e.message
    );
  }
  const uri = mongod.getUri('cornice_decor');
  console.log(`✓ Lokal baza tayyor (ma’lumotlar: ${dbPath})`);

  const stop = async () => {
    try {
      await mongod?.stop({ doCleanup: false });
    } finally {
      process.exit(0);
    }
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  return uri;
}

export function openBrowser(url) {
  const cmd =
    process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, () => {});
}
