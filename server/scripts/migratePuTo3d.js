import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Product from '../src/models/Product.js';
import { LOCAL_DATA_DIR, prepareLocalEnv } from '../src/config/local.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

async function run() {
  const { local } = prepareLocalEnv();
  let mongod = null;

  try {
    let uri = process.env.MONGODB_URI;
    if (local) {
      const { MongoMemoryServer } = await import('mongodb-memory-server-core');
      mongod = await MongoMemoryServer.create({
        instance: {
          dbPath: path.join(LOCAL_DATA_DIR, 'db'),
          storageEngine: 'wiredTiger',
          dbName: 'cornice_decor',
        },
      });
      uri = mongod.getUri('cornice_decor');
    }

    mongoose.set('strictQuery', true);
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });

    const res = await Product.updateMany(
      { category: { $in: ['PU panel', '3D dekor'] } },
      { $set: { category: 'PU 3D dekor' } }
    );

    console.log(
      `Migration finished: matched ${res.matchedCount}, updated ${res.modifiedCount} product(s) to "PU 3D dekor".`
    );
  } finally {
    await mongoose.disconnect().catch(() => {});
    if (mongod) await mongod.stop({ doCleanup: false }).catch(() => {});
  }
}

run().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
