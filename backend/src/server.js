const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// First run convenience: if there is no .env yet, create one from .env.example
// with a freshly generated random JWT secret. (.env is git-ignored, so the secret
// never ends up in the repository.)
const envPath = path.join(__dirname, '..', '.env');
const examplePath = path.join(__dirname, '..', '.env.example');
if (!fs.existsSync(envPath) && fs.existsSync(examplePath)) {
  const secret = crypto.randomBytes(48).toString('hex');
  const content = fs.readFileSync(examplePath, 'utf8').replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${secret}`);
  fs.writeFileSync(envPath, content);
  console.log('Created backend/.env with a random JWT secret');
}

require('dotenv').config({ quiet: true });
const app = require('./app');
const connectDB = require('./config/db');
const { seedIfEmpty } = require('./seed/seedData');

const PORT = process.env.PORT || 5000;
const { MONGO_URI, JWT_SECRET } = process.env;

if (!MONGO_URI || !JWT_SECRET) {
  console.error('Missing MONGO_URI or JWT_SECRET (see .env.example)');
  process.exit(1);
}
if (JWT_SECRET.length < 32 || JWT_SECRET.startsWith('change_this')) {
  console.error('JWT_SECRET is too weak: use a random string of at least 32 characters');
  process.exit(1);
}

connectDB(MONGO_URI)
  .then(seedIfEmpty) // first run: fill an empty DB with sample products + demo user
  .then(() => {
    // 0.0.0.0 so a phone on the same Wi-Fi can reach the API
    app.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  });
