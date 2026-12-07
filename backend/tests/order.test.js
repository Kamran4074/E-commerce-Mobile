const { app, request, connect, clear, close, registerUser, createProduct, validAddress } = require('./helpers');
const Product = require('../src/models/Product');

let token;
const auth = () => ({ Authorization: `Bearer ${token}` });

beforeAll(connect);
afterAll(close);

beforeEach(async () => {
  await clear();
  ({ token } = await registerUser());
});

async function addToCart(productId, quantity) {
  return request(app).post('/api/cart').set(auth()).send({ productId, quantity });
}

describe('POST /api/order', () => {
  it('places an order from the cart, reduces stock and clears the cart', async () => {
    const product = await createProduct({ price: 600, stock: 5 });
    await addToCart(product._id, 2);

    const res = await request(app)
      .post('/api/order')
      .set(auth())
      .send({ shippingAddress: validAddress, paymentMethod: 'COD' });

    expect(res.status).toBe(201);
    expect(res.body.order.items).toHaveLength(1);
    expect(res.body.order.itemsTotal).toBe(1200);
    expect(res.body.order.shippingFee).toBe(0); // >= 999 is free
    expect(res.body.order.totalAmount).toBe(1200);
    expect(res.body.order.status).toBe('PLACED');

    const updated = await Product.findById(product._id);
    expect(updated.stock).toBe(3);

    const cart = await request(app).get('/api/cart').set(auth());
    expect(cart.body.items).toHaveLength(0);
  });

  it('adds a shipping fee for small orders', async () => {
    const product = await createProduct({ price: 300, stock: 5 });
    await addToCart(product._id, 1);
    const res = await request(app).post('/api/order').set(auth()).send({ shippingAddress: validAddress });
    expect(res.body.order.shippingFee).toBe(49);
    expect(res.body.order.totalAmount).toBe(349);
  });

  it('uses the database price, not anything the client sends', async () => {
    const product = await createProduct({ price: 500, stock: 5 });
    await addToCart(product._id, 2);
    const res = await request(app)
      .post('/api/order')
      .set(auth())
      .send({ shippingAddress: validAddress, totalAmount: 1, items: [{ price: 1 }] });
    expect(res.body.order.itemsTotal).toBe(1000);
  });

  it('rejects an empty cart', async () => {
    const res = await request(app).post('/api/order').set(auth()).send({ shippingAddress: validAddress });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/empty/i);
  });

  it('validates the shipping address', async () => {
    const product = await createProduct();
    await addToCart(product._id, 1);

    const missing = await request(app).post('/api/order').set(auth()).send({ shippingAddress: { fullName: 'A' } });
    expect(missing.status).toBe(400);

    const badPhone = await request(app)
      .post('/api/order')
      .set(auth())
      .send({ shippingAddress: { ...validAddress, phone: '123' } });
    expect(badPhone.status).toBe(400);
  });

  it('rejects an invalid payment method', async () => {
    const product = await createProduct();
    await addToCart(product._id, 1);
    const res = await request(app)
      .post('/api/order')
      .set(auth())
      .send({ shippingAddress: validAddress, paymentMethod: 'BITCOIN' });
    expect(res.status).toBe(400);
  });

  it('fails if stock dropped after the item was added to the cart', async () => {
    const product = await createProduct({ stock: 5 });
    await addToCart(product._id, 4);
    await Product.updateOne({ _id: product._id }, { stock: 2 });

    const res = await request(app).post('/api/order').set(auth()).send({ shippingAddress: validAddress });
    expect(res.status).toBe(400);
    expect((await Product.findById(product._id)).stock).toBe(2); // unchanged
  });

  it('requires authentication', async () => {
    const res = await request(app).post('/api/order').send({ shippingAddress: validAddress });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/orders', () => {
  it('returns only the current user’s orders, newest first', async () => {
    const product = await createProduct({ stock: 10 });
    await addToCart(product._id, 1);
    await request(app).post('/api/order').set(auth()).send({ shippingAddress: validAddress });
    await addToCart(product._id, 2);
    await request(app).post('/api/order').set(auth()).send({ shippingAddress: validAddress });

    const res = await request(app).get('/api/orders').set(auth());
    expect(res.status).toBe(200);
    expect(res.body.orders).toHaveLength(2);
    expect(res.body.orders[0].items[0].quantity).toBe(2);

    const other = await registerUser({ email: 'other@example.com' });
    const otherRes = await request(app).get('/api/orders').set('Authorization', `Bearer ${other.token}`);
    expect(otherRes.body.orders).toHaveLength(0);
  });

  it('does not let a user read someone else’s order', async () => {
    const product = await createProduct();
    await addToCart(product._id, 1);
    const placed = await request(app).post('/api/order').set(auth()).send({ shippingAddress: validAddress });
    const orderId = placed.body.order._id;

    const mine = await request(app).get(`/api/orders/${orderId}`).set(auth());
    expect(mine.status).toBe(200);

    const other = await registerUser({ email: 'other@example.com' });
    const res = await request(app).get(`/api/orders/${orderId}`).set('Authorization', `Bearer ${other.token}`);
    expect(res.status).toBe(404);
  });
});
