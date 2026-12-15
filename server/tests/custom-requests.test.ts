import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';
import { getUploadsDir } from '../src/routes/customRequests';

const app = createApp();
const hasDb = Boolean(process.env.DATABASE_URL);
const createdRequestIds: bigint[] = [];
const uploadedFilenames: string[] = [];

describe('Custom requests validation', () => {
  it('rejects request without file and externalLink', async () => {
    const res = await request(app).post('/api/custom-requests').send({
      workType: 'print',
      description: 'Печать миниатюры 32 мм в фотополимере',
      contactEmail: 'guest@example.com',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects disallowed file extension', async () => {
    const res = await request(app)
      .post('/api/custom-requests')
      .field('workType', 'print')
      .field('description', 'Попытка загрузить исполняемый файл')
      .field('contactEmail', 'guest@example.com')
      .attach('file', Buffer.from('MZ'), { filename: 'malware.exe' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects non-http external link', async () => {
    const res = await request(app).post('/api/custom-requests').send({
      workType: 'model',
      description: 'Моделирование бюста 75 мм по референсу',
      contactEmail: 'guest@example.com',
      externalLink: 'javascript:alert(1)',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('requires auth on /api/uploads/:filename', async () => {
    const res = await request(app).get('/api/uploads/..%2Fpackage.json');
    expect(res.status).toBe(401);
  });
});

describe.skipIf(!hasDb)('Custom requests API (PostgreSQL)', () => {
  afterAll(async () => {
    if (createdRequestIds.length > 0) {
      await prisma.customRequest.deleteMany({
        where: { id: { in: createdRequestIds } },
      });
    }
    const uploadsDir = getUploadsDir();
    for (const filename of uploadedFilenames) {
      await fs.promises.unlink(path.join(uploadsDir, filename)).catch(() => {});
    }
  });

  it('accepts guest request with external link', async () => {
    const res = await request(app).post('/api/custom-requests').send({
      workType: 'model',
      description: 'Сделать 3D-модель рыцаря 54 мм под роспись',
      contactEmail: 'GuestCustom@Example.com',
      externalLink: 'https://example.com/knight-ref',
    });

    expect(res.status).toBe(201);
    expect(res.body.request.status).toBe('new');
    expect(res.body.request.contactEmail).toBe('guestcustom@example.com');
    expect(res.body.request.externalLink).toBe('https://example.com/knight-ref');
    createdRequestIds.push(BigInt(res.body.request.id));
  });

  it('uploads .stl file for signed-in user, lists in /my and serves attachment', async () => {
    const agent = request.agent(app);
    const loginRes = await agent.post('/api/auth/enter').send({
      email: 'customer@demo.ru',
      password: 'demo1234',
    });
    expect(loginRes.status).toBe(200);

    const createRes = await agent
      .post('/api/custom-requests')
      .field('workType', 'print')
      .field('description', 'Печать базы 40 мм из фотополимера 16K')
      .field('contactEmail', 'customer@demo.ru')
      .attach('file', Buffer.from('solid cube\nendsolid cube\n'), { filename: 'base.stl' });

    expect(createRes.status).toBe(201);
    expect(createRes.body.request.fileUrl).toMatch(/^\/api\/uploads\/[0-9a-f-]+\.stl$/);
    createdRequestIds.push(BigInt(createRes.body.request.id));

    const uploadedName = path.basename(createRes.body.request.fileUrl);
    uploadedFilenames.push(uploadedName);

    const myRes = await agent.get('/api/custom-requests/my');
    expect(myRes.status).toBe(200);
    expect(
      myRes.body.requests.some((item: { id: number }) => item.id === createRes.body.request.id),
    ).toBe(true);

    const anonDownload = await request(app).get(createRes.body.request.fileUrl);
    expect(anonDownload.status).toBe(401);

    const traversalRes = await agent.get('/api/uploads/..%2Fpackage.json');
    expect(traversalRes.status).toBe(404);

    const downloadRes = await agent.get(createRes.body.request.fileUrl);
    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers['content-disposition']).toContain('attachment');
    expect(downloadRes.headers['x-content-type-options']).toBe('nosniff');
  });
});
