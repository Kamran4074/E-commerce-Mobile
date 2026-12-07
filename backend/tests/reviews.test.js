const { app, request, connect, clear, close, registerUser, createProduct } = require('./helpers');
const Product = require('../src/models/Product');

let product;
beforeAll(connect);
afterAll(close);
beforeEach(async () => {
  await clear();
  product = await createProduct();
});

const review = (token, body) =>
  request(app).post(`/api/products/${product._id}/reviews`).set('Authorization', `Bearer ${token}`).send(body);

describe('Product reviews', () => {
  it('anyone can read reviews; writing requires login', async () => {
    expect((await request(app).get(`/api/products/${product._id}/reviews`)).status).toBe(200);
    expect((await request(app).post(`/api/products/${product._id}/reviews`).send({ rating: 5 })).status).toBe(401);
  });

  it('creates a review and updates the product rating and count', async () => {
    const a = await registerUser({ name: 'Alice', email: 'a@example.com' });
    const b = await registerUser({ name: 'Bob', email: 'b@example.com' });

    const res = await review(a.token, { rating: 5, comment: 'Great!' });
    expect(res.status).toBe(201);
    expect(res.body.review.name).toBe('Alice');
    await review(b.token, { rating: 4 });

    const updated = await Product.findById(product._id);
    expect(updated.rating).toBe(4.5);
    expect(updated.numReviews).toBe(2);

    const list = await request(app).get(`/api/products/${product._id}/reviews`);
    expect(list.body.reviews).toHaveLength(2);
  });

  it('posting again updates your review instead of adding a second one', async () => {
    const { token } = await registerUser();
    await review(token, { rating: 2, comment: 'meh' });
    await review(token, { rating: 5, comment: 'changed my mind' });

    const list = await request(app).get(`/api/products/${product._id}/reviews`);
    expect(list.body.reviews).toHaveLength(1);
    expect(list.body.reviews[0].comment).toBe('changed my mind');
    expect((await Product.findById(product._id)).rating).toBe(5);
  });

  it('validates rating and comment', async () => {
    const { token } = await registerUser();
    expect((await review(token, { rating: 6 })).status).toBe(400);
    expect((await review(token, { rating: 3.5 })).status).toBe(400);
    expect((await review(token, { rating: '5' })).status).toBe(400);
    expect((await review(token, { rating: 4, comment: { $ne: null } })).status).toBe(400);
    expect((await review(token, { rating: 4, comment: 'x'.repeat(1001) })).status).toBe(400);
  });

  it('deletes your own review and recalculates the rating', async () => {
    const { token } = await registerUser();
    await review(token, { rating: 5 });
    const del = await request(app).delete(`/api/products/${product._id}/reviews`).set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(200);

    const updated = await Product.findById(product._id);
    expect(updated.numReviews).toBe(0);
    expect(updated.rating).toBe(0);
  });

  it('returns 404 when deleting a review you never wrote', async () => {
    const { token } = await registerUser();
    const res = await request(app).delete(`/api/products/${product._id}/reviews`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });
});
