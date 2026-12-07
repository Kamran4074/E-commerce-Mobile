const jwt = require('jsonwebtoken');
const { app, request, connect, clear, close, registerUser } = require('./helpers');
const RefreshToken = require('../src/models/RefreshToken');

beforeAll(connect);
afterEach(clear);
afterAll(close);

const refresh = (refreshToken) => request(app).post('/api/refresh').send({ refreshToken });
const me = (accessToken) => request(app).get('/api/me').set('Authorization', `Bearer ${accessToken}`);

describe('Access token', () => {
  it('expires after 15 minutes', async () => {
    const { accessToken } = await registerUser();
    const { exp, iat } = jwt.decode(accessToken);
    expect(exp - iat).toBe(15 * 60);
  });

  it('returns 401 "Access token expired" once expired', async () => {
    const { user } = await registerUser();
    const expired = jwt.sign({ id: user._id, exp: Math.floor(Date.now() / 1000) - 10 }, process.env.JWT_SECRET);
    const res = await me(expired);
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Access token expired');
  });
});

describe('POST /api/refresh', () => {
  it('returns a new working access token and a new refresh token', async () => {
    const { refreshToken } = await registerUser();
    const res = await refresh(refreshToken);

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
    expect(res.body.refreshToken).not.toBe(refreshToken);
    expect((await me(res.body.accessToken)).status).toBe(200);
  });

  it('rotates: an old refresh token cannot be used twice', async () => {
    const { refreshToken } = await registerUser();
    await refresh(refreshToken);
    const again = await refresh(refreshToken);
    expect(again.status).toBe(401);
  });

  it('detects reuse and revokes ALL sessions of that user', async () => {
    const { refreshToken: stolen } = await registerUser();
    const first = await refresh(stolen); // legitimate user rotates
    const reuse = await refresh(stolen); // attacker replays the old token
    expect(reuse.status).toBe(401);
    expect(reuse.body.message).toMatch(/reuse/i);

    // the legitimate user's newest token is now revoked too, so they must log in again
    const afterAlarm = await refresh(first.body.refreshToken);
    expect(afterAlarm.status).toBe(401);
  });

  it('rejects an unknown, missing or non-string refresh token', async () => {
    expect((await refresh('not-a-real-token')).status).toBe(401);
    expect((await request(app).post('/api/refresh').send({})).status).toBe(400);
    expect((await refresh({ $ne: null })).status).toBe(400);
  });

  it('rejects an expired refresh token', async () => {
    const { refreshToken } = await registerUser();
    await RefreshToken.updateMany({}, { expiresAt: new Date(Date.now() - 1000) });
    const res = await refresh(refreshToken);
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/expired/i);
  });

  it('stores only a hash of the refresh token, never the token itself', async () => {
    const { refreshToken } = await registerUser();
    const stored = await RefreshToken.findOne({});
    expect(stored.tokenHash).toBeDefined();
    expect(stored.tokenHash).not.toBe(refreshToken);
    expect(JSON.stringify(stored)).not.toContain(refreshToken);
  });
});

describe('POST /api/logout', () => {
  it('revokes the refresh token on the server', async () => {
    const { refreshToken } = await registerUser();
    const res = await request(app).post('/api/logout').send({ refreshToken });
    expect(res.status).toBe(200);
    expect((await refresh(refreshToken)).status).toBe(401);
  });

  it('only logs out that one device', async () => {
    const phone = await registerUser();
    const tablet = (await request(app).post('/api/login').send({ email: 'test@example.com', password: 'secret123' })).body;

    await request(app).post('/api/logout').send({ refreshToken: phone.refreshToken });
    expect((await refresh(tablet.refreshToken)).status).toBe(200);
  });
});

describe('Password reset', () => {
  it('revokes all refresh tokens (logs out every device)', async () => {
    const { refreshToken } = await registerUser();
    const forgot = await request(app).post('/api/forgot-password').send({ email: 'test@example.com' });
    await request(app).post('/api/reset-password').send({ token: forgot.body.resetToken, password: 'newpass123' });

    expect((await refresh(refreshToken)).status).toBe(401);
  });
});
