const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { isDev } = require('../utils/env');

const LOCAL_PORT = 27017;
const DATA_DIR = path.join(__dirname, '..', '..', '.mongo-data');

// Development fallback: starts a real MongoDB inside this process (binary from
// mongodb-memory-server). Data is saved in backend/.mongo-data, so it survives restarts.
// MongoDB doesn't need to be installed.
async function startLocalMongo() {
  const { MongoMemoryServer } = require('mongodb-memory-server'); // dev dependency only
  fs.mkdirSync(DATA_DIR, { recursive: true });
  console.log('Starting local MongoDB (the first run downloads it once, please wait)...');

  const server = await MongoMemoryServer.create({
    instance: { port: LOCAL_PORT, ip: '127.0.0.1', dbPath: DATA_DIR, storageEngine: 'wiredTiger' },
  });

  const stop = () => server.stop({ doCleanup: false }).finally(() => process.exit(0)); // keep data
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);

  return `${server.getUri()}ecommerce`;
}

async function connectDB(uri) {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
  } catch (err) {
    // On a real server a missing DB is an error. Only in development do we start one ourselves.
    if (!isDev()) throw err;
    console.log(`No MongoDB at ${uri}.`);
    await mongoose.disconnect().catch(() => {});
    await mongoose.connect(await startLocalMongo());
  }
  console.log(`MongoDB connected: ${mongoose.connection.host}:${mongoose.connection.port}/${mongoose.connection.name}`);
}

module.exports = connectDB;
