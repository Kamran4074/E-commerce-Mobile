const { app, request, connect, clear, close, registerUser, loginAdmin, createProduct, validAddress } = require('./helpers');
const Product = require('../src/models/Product');
const User = require('../src/models/User');
const push = require('../src/utils/push');

let adminToken;
const asAdmin = () => ({ Authorization: `Bearer ${adminToken}` });

beforeAll(connect);
afterAll(close);
beforeEach(async () => {
  await clear();
  adminToken = await loginAdmin();
});
afterEach(() => jest.restoreAllMocks());

// A customer places an order; returns { token, order }
async function customerOrder(quantity = 2) {
  const { token } = await registerUser({ email: 'customer@example.com' });
  const product = await createProduct({ price: 500, stock: 10 });
  const auth = { Authorization: `Bearer ${token}` };
  await request(app).post('/api/cart').set(auth).send({ productId: product._id, quantity });
  const res = await request(app).post('/api/order').set(auth).send({ shippingAddress: validAddress });
  return { token, product, order: res.body.order };
}

describe('Admin access control', () => {
  it('blocks normal users (403) and logged-out users (401)', async () => {
    const { token } = await registerUser();
    expect((await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${token}`)).status).toBe(403);
    expect((await request(app).get('/api/admin/stats')).status).toBe(401);
  });

  it('register cannot create an admin', async () => {
    const res = await request(app)
      .post('/api/register')
      .send({ name: 'Hacker', email: 'h@example.com', password: 'secret123', role: 'admin' });
    expect(res.body.user.role).toBe('user');
  });
});

describe('Admin dashboard', () => {
  it('returns stats and recent orders', async () => {
    await customerOrder(2);
    const res = await request(app).get('/api/admin/stats').set(asAdmin());
    expect(res.status).toBe(200);
    expect(res.body.stats).toMatchObject({ users: 1, products: 1, orders: 1, revenue: 1000 }); // 2 x 500, free shipping (>= 999)
    expect(res.body.stats.ordersByStatus.PLACED).toBe(1);
    expect(res.body.recentOrders[0].user.email).toBe('customer@example.com');
  });

  it('lists all orders and filters by status', async () => {
    await customerOrder();
    expect((await request(app).get('/api/admin/orders').set(asAdmin())).body.orders).toHaveLength(1);
    expect((await request(app).get('/api/admin/orders?status=SHIPPED').set(asAdmin())).body.orders).toHaveLength(0);
  });
});

describe('Order status updates', () => {
  it('updates the status and sends a push notification to the customer', async () => {
    const spy = jest.spyOn(push, 'sendPush').mockResolvedValue(true);
    const { token, order } = await customerOrder();
    await request(app).put('/api/push-token').set('Authorization', `Bearer ${token}`).send({ token: 'ExponentPushToken[abc123]' });

    const res = await request(app).put(`/api/admin/orders/${order._id}/status`).set(asAdmin()).send({ status: 'SHIPPED' });
    expect(res.status).toBe(200);
    expect(res.body.order.status).toBe('SHIPPED');
    expect(spy).toHaveBeenCalledWith('ExponentPushToken[abc123]', expect.stringContaining('Order #'), expect.stringMatching(/on its way/), expect.any(Object));
  });

  it('cancelling returns the items to stock, and cancelled orders are final', async () => {
    const { product, order } = await customerOrder(3);
    expect((await Product.findById(product._id)).stock).toBe(7);

    await request(app).put(`/api/admin/orders/${order._id}/status`).set(asAdmin()).send({ status: 'CANCELLED' });
    expect((await Product.findById(product._id)).stock).toBe(10);

    const again = await request(app).put(`/api/admin/orders/${order._id}/status`).set(asAdmin()).send({ status: 'SHIPPED' });
    expect(again.status).toBe(400);
  });

  it('rejects invalid statuses', async () => {
    const { order } = await customerOrder();
    const res = await request(app).put(`/api/admin/orders/${order._id}/status`).set(asAdmin()).send({ status: 'LOST' });
    expect(res.status).toBe(400);
  });
});

describe('Admin product management', () => {
  const newProduct = { name: 'New Phone', category: 'Electronics', price: 9999, stock: 5, images: ['https://example.com/p.jpg'] };

  it('creates, updates and deletes a product', async () => {
    const created = await request(app).post('/api/admin/products').set(asAdmin()).send(newProduct);
    expect(created.status).toBe(201);
    const id = created.body.product._id;

    const updated = await request(app).put(`/api/admin/products/${id}`).set(asAdmin()).send({ price: 8999 });
    expect(updated.body.product.price).toBe(8999);

    expect((await request(app).delete(`/api/admin/products/${id}`).set(asAdmin())).status).toBe(200);
    expect(await Product.findById(id)).toBeNull();
  });

  it('validates input and ignores fields that must not be set (rating)', async () => {
    expect((await request(app).post('/api/admin/products').set(asAdmin()).send({ name: 'No price' })).status).toBe(400);
    expect((await request(app).post('/api/admin/products').set(asAdmin()).send({ ...newProduct, images: ['javascript:alert(1)'] })).status).toBe(400);

    const res = await request(app).post('/api/admin/products').set(asAdmin()).send({ ...newProduct, rating: 5, numReviews: 999 });
    expect(res.body.product.rating).toBe(0);
    expect(res.body.product.numReviews).toBe(0);
  });

  it('normal users cannot manage products', async () => {
    const { token } = await registerUser();
    const res = await request(app).post('/api/admin/products').set('Authorization', `Bearer ${token}`).send(newProduct);
    expect(res.status).toBe(403);
  });
});

describe('Push token', () => {
  it('saves a valid Expo token, rejects junk, and removes it', async () => {
    const { token, user } = await registerUser();
    const auth = { Authorization: `Bearer ${token}` };

    expect((await request(app).put('/api/push-token').set(auth).send({ token: 'not-a-token' })).status).toBe(400);
    expect((await request(app).put('/api/push-token').set(auth).send({ token: 'ExponentPushToken[xyz]' })).status).toBe(200);
    expect((await User.findById(user._id).select('+pushToken')).pushToken).toBe('ExponentPushToken[xyz]');

    await request(app).delete('/api/push-token').set(auth);
    expect((await User.findById(user._id).select('+pushToken')).pushToken).toBeNull();
  });

  it('never exposes the push token in API responses', async () => {
    const { token } = await registerUser();
    const auth = { Authorization: `Bearer ${token}` };
    await request(app).put('/api/push-token').set(auth).send({ token: 'ExponentPushToken[xyz]' });
    const me = await request(app).get('/api/me').set(auth);
    expect(me.body.user.pushToken).toBeUndefined();
  });
});
