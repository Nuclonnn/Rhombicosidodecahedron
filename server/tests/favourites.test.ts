import 'dotenv/config';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

const app = createApp();
const hasDb = Boolean(process.env.DATABASE_URL);

describe('favourites auth guard', () => {
  it('requires authentication on GET /api/favourites', async () => {
    const res = await request(app).get('/api/favourites');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});

describe.runIf(hasDb)('favourites API (PostgreSQL)', () => {
  it('adds, lists, and removes favourite products for signed-in user', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/enter').send({
      email: 'customer@demo.ru',
      password: 'demo1234',
    });

    const addRes = await agent.post('/api/favourites/3');
    expect(addRes.status).toBe(201);

    const listRes = await agent.get('/api/favourites');
    expect(listRes.status).toBe(200);
    expect(listRes.body.productIds).toContain(3);

    const delRes = await agent.delete('/api/favourites/3');
    expect(delRes.status).toBe(200);

    const afterDel = await agent.get('/api/favourites');
    expect(afterDel.body.productIds).not.toContain(3);
  });
});
