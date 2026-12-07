const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../src/app');
const Product = require('../src/models/Product');
const User = require('../src/models/User');

let mongo;

// Start a throw-away MongoDB in memory for each test file
async function connect() {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
}

async function clear() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

async function close() {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
}

// Registers a user and returns { token (= accessToken), accessToken, refreshToken, user }
async function registerUser(overrides = {}) {
  const body = { name: 'Test User', email: 'test@example.com', password: 'secret123', ...overrides };
  const res = await request(app).post('/api/register').send(body);
  return { ...res.body, token: res.body.accessToken };
}

function createProduct(overrides = {}) {
  return Product.create({
    name: 'Test Product',
    category: 'Electronics',
    price: 500,
    stock: 10,
    images: ['https://example.com/1.jpg'],
    ...overrides,
  });
}

// Creates an admin directly in the DB (register can never make admins) and logs in
async function loginAdmin() {
  await User.create({ name: 'Admin', email: 'admin@test.com', password: 'admin123', role: 'admin' });
  const res = await request(app).post('/api/login').send({ email: 'admin@test.com', password: 'admin123' });
  return res.body.accessToken;
}

const validAddress = {
  fullName: 'Test User',
  phone: '9876543210',
  address: '1094, Huda Colony',
  city: 'Gurugram',
  state: 'Haryana',
  pincode: '122018',
};

module.exports = { app, request, connect, clear, close, registerUser, loginAdmin, createProduct, validAddress };
