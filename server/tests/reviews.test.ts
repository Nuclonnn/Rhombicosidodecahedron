import 'dotenv/config';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';

const app = createApp();
const hasDb = Boolean(process.env.DATABASE_URL);

describe('reviews auth guard', () => {
  it('requires login to post a review', async () => {
    const res = await request(app).post('/api/products/stranger-knight/reviews').send({
      rating: 5,
      comment: 'Отличная печать',
    });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});

describe.runIf(hasDb)('reviews API and verifiedPurchase (PostgreSQL)', () => {
  let createdReviewId: number | null = null;

  afterAll(async () => {
    if (createdReviewId) {
      await prisma.review.deleteMany({ where: { id: BigInt(createdReviewId) } });
    }
  });

  it('returns verifiedPurchase = true for issued order and false for unbought product', async () => {
    const knightRes = await request(app).get('/api/products/stranger-knight/reviews');
    expect(knightRes.status).toBe(200);
    expect(knightRes.body.reviews[0].verifiedPurchase).toBe(true);

    const rangerRes = await request(app).get('/api/products/forest-ranger/reviews');
    expect(rangerRes.status).toBe(200);
    expect(rangerRes.body.reviews[0].verifiedPurchase).toBe(false);
  });

  it('creates a review (not verified before order is issued) and rejects duplicate with 409 CONFLICT', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/enter').send({
      email: 'customer@demo.ru',
      password: 'demo1234',
    });

    const dupRes = await agent.post('/api/products/stranger-knight/reviews').send({
      rating: 5,
      comment: 'Повторный отзыв',
    });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe('CONFLICT');

    // У customer@demo.ru заказ №2 с mecha-pilot в статусе ready (ещё не выдан), поэтому verifiedPurchase = false
    const okRes = await agent.post('/api/products/mecha-pilot/reviews').send({
      rating: 5,
      comment: 'Чёткая расшивка брони, отлично держит грунт.',
    });
    expect(okRes.status).toBe(201);
    expect(okRes.body.review.verifiedPurchase).toBe(false);
    createdReviewId = okRes.body.review.id;
  });
});
