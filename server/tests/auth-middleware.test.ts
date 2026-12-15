import cookieParser from 'cookie-parser';
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { AppError } from '../src/lib/errors';
import { SESSION_COOKIE_NAME, signSessionToken, verifySessionToken } from '../src/lib/jwt';
import { type AuthenticatedRequest, requireAuth, requireRole } from '../src/middleware/auth';

function createProtectedTestApp() {
  const app = express();
  app.use(cookieParser());

  app.get('/private', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.auth });
  });

  app.get('/staff-only', requireAuth, requireRole('manager', 'admin'), (req: AuthenticatedRequest, res) => {
    res.json({ role: req.auth?.role });
  });

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.status).json({ error: { code: err.code, message: err.message } });
      return;
    }
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'error' } });
  });

  return app;
}

describe('JWT and role middleware', () => {
  it('signs and verifies valid tokens and rejects tampered tokens', () => {
    const token = signSessionToken({ userId: 42, email: 'user@demo.ru', role: 'customer' });
    expect(verifySessionToken(token)).toEqual({
      userId: 42,
      email: 'user@demo.ru',
      role: 'customer',
    });
    expect(verifySessionToken('invalid.token.value')).toBeNull();
  });

  it('rejects unauthenticated requests with 401 UNAUTHORIZED', async () => {
    const res = await request(createProtectedTestApp()).get('/private');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('enforces manager/admin role with 403 FORBIDDEN for customers', async () => {
    const app = createProtectedTestApp();
    const customerToken = signSessionToken({ userId: 1, email: 'c@demo.ru', role: 'customer' });
    const managerToken = signSessionToken({ userId: 2, email: 'm@demo.ru', role: 'manager' });

    const forbidden = await request(app)
      .get('/staff-only')
      .set('Cookie', `${SESSION_COOKIE_NAME}=${customerToken}`);
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe('FORBIDDEN');

    const allowed = await request(app)
      .get('/staff-only')
      .set('Cookie', `${SESSION_COOKIE_NAME}=${managerToken}`);
    expect(allowed.status).toBe(200);
    expect(allowed.body).toEqual({ role: 'manager' });
  });
});
