const { app, request, connect, clear, close } = require('./helpers');
const { seedIfEmpty } = require('../src/seed/seedData');
const Product = require('../src/models/Product');
const Review = require('../src/models/Review');
const User = require('../src/models/User');

beforeAll(connect);
afterEach(clear);
afterAll(close);

const login = (email, password) => request(app).post('/api/login').send({ email, password });

describe('Startup seeding', () => {
  it('fills an empty database with products, reviews, the demo user and the admin', async () => {
    await seedIfEmpty();
    expect(await Product.countDocuments()).toBe(16);
    expect(await Review.countDocuments()).toBeGreaterThan(0);
    expect((await login('demo@shop.com', '123456')).status).toBe(200);
    expect((await login('admin@shop.com', 'admin123')).body.user.role).toBe('admin');
  });

  it('recreates a missing demo user without re-seeding anything else', async () => {
    await seedIfEmpty();
    await User.deleteOne({ email: 'demo@shop.com' });
    const productIds = (await Product.find().select('_id')).map(String);

    await seedIfEmpty(); // next server start

    expect((await login('demo@shop.com', '123456')).status).toBe(200);
    expect((await Product.find().select('_id')).map(String)).toEqual(productIds); // catalogue untouched
  });
});
