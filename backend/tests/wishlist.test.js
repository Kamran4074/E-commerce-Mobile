const mongoose = require('mongoose');
const { app, request, connect, clear, close, registerUser, createProduct } = require('./helpers');
const Product = require('../src/models/Product');

let token;
let product;
const auth = () => ({ Authorization: `Bearer ${token}` });

beforeAll(connect);
afterAll(close);
beforeEach(async () => {
  await clear();
  ({ token } = await registerUser());
  product = await createProduct();
});

describe('Wishlist API', () => {
  it('requires login', async () => {
    expect((await request(app).get('/api/wishlist')).status).toBe(401);
  });

  it('adds, lists and removes products', async () => {
    const added = await request(app).post(`/api/wishlist/${product._id}`).set(auth());
    expect(added.status).toBe(201);
    expect(added.body.products).toHaveLength(1);
    expect(added.body.products[0].name).toBe('Test Product');

    const list = await request(app).get('/api/wishlist').set(auth());
    expect(list.body.products).toHaveLength(1);

    const removed = await request(app).delete(`/api/wishlist/${product._id}`).set(auth());
    expect(removed.body.products).toHaveLength(0);
  });

  it('does not add the same product twice', async () => {
    await request(app).post(`/api/wishlist/${product._id}`).set(auth());
    const res = await request(app).post(`/api/wishlist/${product._id}`).set(auth());
    expect(res.body.products).toHaveLength(1);
  });

  it('rejects unknown and malformed product ids', async () => {
    expect((await request(app).post(`/api/wishlist/${new mongoose.Types.ObjectId()}`).set(auth())).status).toBe(404);
    expect((await request(app).post('/api/wishlist/abc').set(auth())).status).toBe(400);
  });

  it('hides products that were deleted', async () => {
    await request(app).post(`/api/wishlist/${product._id}`).set(auth());
    await Product.deleteOne({ _id: product._id });
    const res = await request(app).get('/api/wishlist').set(auth());
    expect(res.body.products).toHaveLength(0);
  });

  it('keeps wishlists separate per user', async () => {
    await request(app).post(`/api/wishlist/${product._id}`).set(auth());
    const other = await registerUser({ email: 'other@example.com' });
    const res = await request(app).get('/api/wishlist').set('Authorization', `Bearer ${other.token}`);
    expect(res.body.products).toHaveLength(0);
  });
});
