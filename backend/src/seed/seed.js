// Usage: npm run seed   (resets the database to the sample data)
// The server also seeds automatically on start when the database is empty.
require('dotenv').config({ quiet: true });
process.env.NODE_ENV ||= 'development'; // dev tool: allows the auto-started local DB
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { resetAndSeed } = require('./seedData');

connectDB(process.env.MONGO_URI)
  .then(resetAndSeed)
  .then(() => mongoose.disconnect())
  .then(() => process.exit(0)) // also stops the local MongoDB if this script started it
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
