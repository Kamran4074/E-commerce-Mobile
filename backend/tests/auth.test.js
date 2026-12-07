const { app, request, connect, clear, close, registerUser } = require('./helpers');

beforeAll(connect);
afterEach(clear);
afterAll(close);

describe('POST /api/register', () => {
  it('creates a user and returns access + refresh tokens without the password', async () => {
    const res = await request(app)
      .post('/api/register')
      .send({ name: 'Kamran', email: 'K@Example.com', password: 'secret123' });

    expect(res.status).toBe(201);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
    expect(res.body.user.email).toBe('k@example.com'); // stored lowercase
    expect(res.body.user.password).toBeUndefined();
  });

  it('rejects missing fields', async () => {
    const res = await request(app).post('/api/register').send({ email: 'a@b.com' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects an invalid email', async () => {
    const res = await request(app).post('/api/register').send({ name: 'A', email: 'nope', password: 'secret123' });
    expect(res.status).toBe(400);
  });

  it('rejects a short password', async () => {
    const res = await request(app).post('/api/register').send({ name: 'A', email: 'a@b.com', password: '123' });
    expect(res.status).toBe(400);
  });

  it('rejects a duplicate email', async () => {
    await registerUser();
    const res = await request(app)
      .post('/api/register')
      .send({ name: 'Other', email: 'test@example.com', password: 'secret123' });
    expect(res.status).toBe(409);
  });
});

describe('POST /api/login', () => {
  beforeEach(() => registerUser());

  it('logs in with correct credentials', async () => {
    const res = await request(app).post('/api/login').send({ email: 'test@example.com', password: 'secret123' });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
    expect(res.body.user.name).toBe('Test User');
  });

  it('rejects a wrong password', async () => {
    const res = await request(app).post('/api/login').send({ email: 'test@example.com', password: 'wrongpass' });
    expect(res.status).toBe(401);
  });

  it('rejects an unknown email', async () => {
    const res = await request(app).post('/api/login').send({ email: 'ghost@example.com', password: 'secret123' });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/me', () => {
  it('returns the current user with a valid token', async () => {
    const { token } = await registerUser();
    const res = await request(app).get('/api/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('test@example.com');
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/me');
    expect(res.status).toBe(401);
  });

  it('returns 401 with a bad token', async () => {
    const res = await request(app).get('/api/me').set('Authorization', 'Bearer not.a.token');
    expect(res.status).toBe(401);
  });
});

describe('Forgot / reset password', () => {
  it('resets the password with the token and allows login with the new one', async () => {
    await registerUser();

    const forgot = await request(app).post('/api/forgot-password').send({ email: 'test@example.com' });
    expect(forgot.status).toBe(200);
    expect(forgot.body.resetToken).toBeDefined();

    const reset = await request(app)
      .post('/api/reset-password')
      .send({ token: forgot.body.resetToken, password: 'newpass123' });
    expect(reset.status).toBe(200);

    const oldLogin = await request(app).post('/api/login').send({ email: 'test@example.com', password: 'secret123' });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post('/api/login').send({ email: 'test@example.com', password: 'newpass123' });
    expect(newLogin.status).toBe(200);
  });

  it('does not reveal whether an email exists', async () => {
    const res = await request(app).post('/api/forgot-password').send({ email: 'ghost@example.com' });
    expect(res.status).toBe(200);
    expect(res.body.resetToken).toBeUndefined();
  });

  it('rejects an invalid reset token', async () => {
    const res = await request(app).post('/api/reset-password').send({ token: 'bad', password: 'newpass123' });
    expect(res.status).toBe(400);
  });
});
