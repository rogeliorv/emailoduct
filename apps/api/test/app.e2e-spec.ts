import request from 'supertest';
import { App } from 'supertest/types';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { AppModule } from './../src/app.module';
import { AllExceptionsFilter } from './../src/filters/all-exceptions.filter';

describe('App (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
  });

  it('/api/health (GET) returns DB status', () => {
    return request(app.getHttpServer())
      .get('/api/health')
      .expect(200)
      .expect((res) => {
        expect(res.body).toEqual({
          success: true,
          message: 'OK',
          data: { status: 'healthy', database: 'up' },
        });
      });
  });

  it('/api/skills (GET) returns array (auth bypassed in dev)', () => {
    return request(app.getHttpServer())
      .get('/api/skills')
      .expect(200)
      .expect((res) => {
        const body = res.body as {
          success: boolean;
          data: { id: string; name: string }[];
        };
        expect(body.success).toBe(true);
        expect(Array.isArray(body.data)).toBe(true);
      });
  });

  it('/api/skills/library (GET) returns the seeded library', () => {
    return request(app.getHttpServer())
      .get('/api/skills/library')
      .expect(200)
      .expect((res) => {
        const body = res.body as {
          success: boolean;
          data: { name: string; isLibrary: boolean }[];
        };
        expect(body.success).toBe(true);
        for (const s of body.data) expect(s.isLibrary).toBe(true);
      });
  });

  it('/api/inbound (POST) - 404 for unknown address', () => {
    return request(app.getHttpServer())
      .post('/api/inbound')
      .send({
        from: 'sender@example.com',
        to: 'no-such-prefix@in.emailoduct.local',
        subject: 'hi',
        text: 'hello',
      })
      .expect(404);
  });

  it('/api/inbound (POST) - 400 for invalid payload', () => {
    return request(app.getHttpServer())
      .post('/api/inbound')
      .send({ from: 'a@b' })
      .expect(400);
  });

  it('/api/extract (POST) - 404 when skillId does not exist', () => {
    return request(app.getHttpServer())
      .post('/api/extract')
      .send({
        skillId: '00000000-0000-0000-0000-000000000000',
        email: { subject: 's', text: 't' },
      })
      .expect(404);
  });

  afterEach(async () => {
    await app.close();
  });
});
