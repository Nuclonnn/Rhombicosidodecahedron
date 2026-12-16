import 'dotenv/config';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';

const app = createApp();
const hasDb = Boolean(process.env.DATABASE_URL);

describe('auth validation', () => {
  it('rejects password shorter than 6 characters with 400 VALIDATION_ERROR', async () => {
    const res = await request(app).post('/api/auth/enter').send({
      email: 'short@example.com',
      password: '123',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 200 with user: null for guest on GET /api/auth/me', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.body.user).toBeNull();
  });
});

describe.runIf(hasDb)('auth/enter flow and guest migration (PostgreSQL)', () => {
  afterAll(async () => {
    const created = await prisma.user.findUnique({
      where: { email: 'guest.perm@example.com' },
      select: { id: true },
    });
    if (created) {
      await prisma.order.updateMany({
        where: { userId: created.id },
        data: { userId: null },
      });
      await prisma.user.delete({ where: { id: created.id } });
    }
  });

  it('signs in existing customer@demo.ru and rejects wrong password with 401', async () => {
    const okRes = await request(app).post('/api/auth/enter').send({
      email: 'customer@demo.ru',
      password: 'demo1234',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.isNewUser).toBe(false);
    expect(okRes.body.user.role).toBe('customer');

    const badRes = await request(app).post('/api/auth/enter').send({
      email: 'CUSTOMER@demo.ru',
      password: 'wrong-password',
    });
    expect(badRes.status).toBe(401);
    expect(badRes.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('auto-registers guest, links existing guest order, merges favourites, and sets HttpOnly cookie', async () => {
    const agent = request.agent(app);

    const enterRes = await agent.post('/api/auth/enter').send({
      email: '  Guest.Perm@Example.com ',
      password: 'newpassword123',
      guestFavourites: [1, 1, 2],
    });

    expect(enterRes.status).toBe(200);
    expect(enterRes.body.isNewUser).toBe(true);
    expect(enterRes.body.user.email).toBe('guest.perm@example.com');
    expect(enterRes.body.user.name).toBe('guest.perm');
    expect(enterRes.body.migrated.orders).toBe(1);
    expect(enterRes.body.migrated.favourites).toBe(2);

    const setCookieHeader = enterRes.headers['set-cookie'];
    expect(Array.isArray(setCookieHeader) ? setCookieHeader.join(';') : '').toContain('HttpOnly');

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('guest.perm@example.com');

    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);

    const afterLogout = await agent.get('/api/auth/me');
    expect(afterLogout.status).toBe(200);
    expect(afterLogout.body.user).toBeNull();
  });
});
