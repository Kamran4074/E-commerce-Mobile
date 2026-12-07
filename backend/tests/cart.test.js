const mongoose = require('mongoose');
const { app, request, connect, clear, close, registerUser, createProduct } = require('./helpers');

let token;
let product;
const auth = () => ({ Authorization: `Bearer ${token}` });

beforeAll(connect);
afterAll(close);

beforeEach(async () => {
  await clear();
  ({ token } = await registerUser());
  product = await createProduct({ price: 500, stock: 5 });
});

describe('Cart API', () => {
  it('requires authentication', async () => {
    const res = await request(app).get('/api/cart');
    expect(res.status).toBe(401);
  });

  it('starts empty', async () => {
    const res = await request(app).get('/api/cart').set(auth());
    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([]);
    expect(res.body.totalPrice).toBe(0);
  });

  it('adds a product and calculates totals', async () => {
    const res = await request(app).post('/api/cart').set(auth()).send({ productId: product._id, quantity: 2 });
    expect(res.status).toBe(201);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].product.name).toBe('Test Product');
    expect(res.body.totalItems).toBe(2);
    expect(res.body.totalPrice).toBe(1000);
  });

  it('increments quantity when the same product is added again', async () => {
    await request(app).post('/api/cart').set(auth()).send({ productId: product._id, quantity: 1 });
    const res = await request(app).post('/api/cart').set(auth()).send({ productId: product._id, quantity: 2 });
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].quantity).toBe(3);
  });

  it('does not allow more than available stock', async () => {
    const res = await request(app).post('/api/cart').set(auth()).send({ productId: product._id, quantity: 6 });
    expect(res.status).toBe(400);
  });

  it('rejects invalid quantity and unknown products', async () => {
    const bad = await request(app).post('/api/cart').set(auth()).send({ productId: product._id, quantity: -1 });
    expect(bad.status).toBe(400);

    const missing = await request(app)
      .post('/api/cart')
      .set(auth())
      .send({ productId: new mongoose.Types.ObjectId(), quantity: 1 });
    expect(missing.status).toBe(404);
  });

  it('updates quantity, and quantity 0 removes the item', async () => {
    await request(app).post('/api/cart').set(auth()).send({ productId: product._id, quantity: 1 });

    const updated = await request(app).put(`/api/cart/${product._id}`).set(auth()).send({ quantity: 4 });
    expect(updated.status).toBe(200);
    expect(updated.body.totalPrice).toBe(2000);

    const removed = await request(app).put(`/api/cart/${product._id}`).set(auth()).send({ quantity: 0 });
    expect(removed.body.items).toHaveLength(0);
  });

  it('removes an item', async () => {
    await request(app).post('/api/cart').set(auth()).send({ productId: product._id });
    const res = await request(app).delete(`/api/cart/${product._id}`).set(auth());
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(0);
  });

  it('returns 404 when removing an item that is not in the cart', async () => {
    const res = await request(app).delete(`/api/cart/${product._id}`).set(auth());
    expect(res.status).toBe(404);
  });

  it('clears the cart', async () => {
    await request(app).post('/api/cart').set(auth()).send({ productId: product._id });
    const res = await request(app).delete('/api/cart').set(auth());
    expect(res.body.items).toHaveLength(0);
  });

  it('keeps carts separate per user', async () => {
    await request(app).post('/api/cart').set(auth()).send({ productId: product._id });
    const other = await registerUser({ email: 'other@example.com' });
    const res = await request(app).get('/api/cart').set('Authorization', `Bearer ${other.token}`);
    expect(res.body.items).toHaveLength(0);
  });
});
