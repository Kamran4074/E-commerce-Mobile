const mongoose = require('mongoose');
const { app, request, connect, clear, close, createProduct } = require('./helpers');

beforeAll(connect);
afterAll(close);

beforeEach(async () => {
  await clear();
  await createProduct({ name: 'Wireless Headphones', category: 'Electronics', price: 4999, originalPrice: 7999, rating: 4.6, isFeatured: true });
  await createProduct({ name: 'Smart Watch', category: 'Electronics', price: 3499, rating: 4.3, isTrending: true });
  await createProduct({ name: 'Denim Jacket', category: 'Fashion', price: 2199, rating: 4.5 });
  await createProduct({ name: 'Yoga Mat', category: 'Sports', price: 899, rating: 4.8, isTrending: true });
});

describe('GET /api/products', () => {
  it('returns all products with pagination info', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.products).toHaveLength(4);
    expect(res.body.total).toBe(4);
    expect(res.body.page).toBe(1);
  });

  it('searches by name (case-insensitive)', async () => {
    const res = await request(app).get('/api/products?q=watch');
    expect(res.body.products).toHaveLength(1);
    expect(res.body.products[0].name).toBe('Smart Watch');
  });

  it('does not crash on regex special characters in search', async () => {
    const res = await request(app).get('/api/products?q=(%5B');
    expect(res.status).toBe(200);
    expect(res.body.products).toHaveLength(0);
  });

  it('filters by category', async () => {
    const res = await request(app).get('/api/products?category=Electronics');
    expect(res.body.products).toHaveLength(2);
  });

  it('filters by price range', async () => {
    const res = await request(app).get('/api/products?minPrice=1000&maxPrice=4000');
    const names = res.body.products.map((p) => p.name).sort();
    expect(names).toEqual(['Denim Jacket', 'Smart Watch']);
  });

  it('filters featured and trending', async () => {
    const featured = await request(app).get('/api/products?featured=true');
    expect(featured.body.products).toHaveLength(1);
    const trending = await request(app).get('/api/products?trending=true');
    expect(trending.body.products).toHaveLength(2);
  });

  it('filters products on offer (originalPrice > price)', async () => {
    const res = await request(app).get('/api/products?offers=true');
    expect(res.body.products).toHaveLength(1);
    expect(res.body.products[0].name).toBe('Wireless Headphones');
  });

  it('sorts by price ascending and descending', async () => {
    const asc = await request(app).get('/api/products?sort=price_asc');
    expect(asc.body.products.map((p) => p.price)).toEqual([899, 2199, 3499, 4999]);
    const desc = await request(app).get('/api/products?sort=price_desc');
    expect(desc.body.products[0].price).toBe(4999);
  });

  it('sorts by rating', async () => {
    const res = await request(app).get('/api/products?sort=rating');
    expect(res.body.products[0].name).toBe('Yoga Mat');
  });

  it('paginates', async () => {
    const res = await request(app).get('/api/products?limit=3&page=2&sort=price_asc');
    expect(res.body.products).toHaveLength(1);
    expect(res.body.pages).toBe(2);
  });
});

describe('GET /api/products/categories', () => {
  it('returns distinct sorted categories', async () => {
    const res = await request(app).get('/api/products/categories');
    expect(res.status).toBe(200);
    expect(res.body.categories).toEqual(['Electronics', 'Fashion', 'Sports']);
  });
});

describe('GET /api/products/:id', () => {
  it('returns the product with related products from the same category', async () => {
    const list = await request(app).get('/api/products?q=Headphones');
    const id = list.body.products[0]._id;

    const res = await request(app).get(`/api/products/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.product.name).toBe('Wireless Headphones');
    expect(res.body.related).toHaveLength(1);
    expect(res.body.related[0].name).toBe('Smart Watch');
  });

  it('returns 404 for an unknown id', async () => {
    const res = await request(app).get(`/api/products/${new mongoose.Types.ObjectId()}`);
    expect(res.status).toBe(404);
  });

  it('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/products/abc');
    expect(res.status).toBe(400);
  });
});

describe('Unknown routes', () => {
  it('returns JSON 404', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
