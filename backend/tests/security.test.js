const jwt = require('jsonwebtoken');
const { app, request, connect, clear, close, registerUser } = require('./helpers');

beforeAll(connect);
afterEach(clear);
afterAll(close);

// Runs fn with NODE_ENV temporarily changed, then restores it
async function withEnv(value, fn) {
  const original = process.env.NODE_ENV;
  if (value === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = value;
  try {
    await fn();
  } finally {
    process.env.NODE_ENV = original;
  }
}

describe('NoSQL injection / type confusion', () => {
  it('rejects MongoDB operators in login instead of querying with them', async () => {
    await registerUser();
    const res = await request(app).post('/api/login').send({ email: { $ne: null }, password: { $ne: null } });
    expect(res.status).toBe(400);
    expect(res.body.token).toBeUndefined();
  });

  it('rejects non-string values in register, forgot and reset password', async () => {
    const reg = await request(app).post('/api/register').send({ name: 'A', email: ['a@b.com'], password: 'secret123' });
    expect(reg.status).toBe(400);

    const forgot = await request(app).post('/api/forgot-password').send({ email: { $gt: '' } });
    expect(forgot.status).toBe(400);

    const reset = await request(app).post('/api/reset-password').send({ token: { $ne: null }, password: 'newpass123' });
    expect(reset.status).toBe(400);
  });

  it('ignores array query params instead of crashing', async () => {
    const res = await request(app).get('/api/products?q=a&q=b&category=x&category=y&minPrice=abc');
    expect(res.status).toBe(200);
  });
});

describe('Password reset token exposure', () => {
  it('is NOT returned when NODE_ENV is production', async () => {
    await registerUser();
    await withEnv('production', async () => {
      const res = await request(app).post('/api/forgot-password').send({ email: 'test@example.com' });
      expect(res.status).toBe(200);
      expect(res.body.resetToken).toBeUndefined();
    });
  });

  it('is NOT returned when NODE_ENV is unset (fresh server)', async () => {
    await registerUser();
    await withEnv(undefined, async () => {
      const res = await request(app).post('/api/forgot-password').send({ email: 'test@example.com' });
      expect(res.body.resetToken).toBeUndefined();
    });
  });
});

describe('JWT handling', () => {
  it('rejects a token signed with a different secret', async () => {
    const { user } = await registerUser();
    const forged = jwt.sign({ id: user._id }, 'attacker_secret');
    const res = await request(app).get('/api/me').set('Authorization', `Bearer ${forged}`);
    expect(res.status).toBe(401);
  });

  it('rejects an unsigned token (alg: none)', async () => {
    const { user } = await registerUser();
    const unsigned = jwt.sign({ id: user._id }, null, { algorithm: 'none' });
    const res = await request(app).get('/api/me').set('Authorization', `Bearer ${unsigned}`);
    expect(res.status).toBe(401);
  });

  it('never returns password or reset fields', async () => {
    const { token } = await registerUser();
    await request(app).post('/api/forgot-password').send({ email: 'test@example.com' });
    const res = await request(app).get('/api/me').set('Authorization', `Bearer ${token}`);
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.user.resetPasswordToken).toBeUndefined();
  });
});

describe('HTTP hardening', () => {
  it('sets security headers and hides X-Powered-By', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('rejects oversized request bodies', async () => {
    const res = await request(app).post('/api/login').send({ email: 'a@b.com', password: 'x'.repeat(20000) });
    expect(res.status).toBe(413);
  });

  it('rate-limits repeated login attempts', async () => {
    await withEnv('development', async () => {
      let last;
      for (let i = 0; i < 21; i++) {
        last = await request(app).post('/api/login').send({ email: 'x@y.com', password: 'wrongpass' });
      }
      expect(last.status).toBe(429);
    });
  });
});
