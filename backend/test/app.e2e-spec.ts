import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/setup-app';

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  requestId: string | null;
  timestamp: string;
}

interface AuthSessionBody {
  user: { role: string };
  tokens: { accessToken: string; refreshToken: string };
}

function asEnvelope<T>(res: request.Response): ApiEnvelope<T> {
  return res.body as ApiEnvelope<T>;
}

describe('CarPool NestJS API (E2E Security & Supabase Integration)', () => {
  let app: NestExpressApplication;
  let httpServer: Parameters<typeof request>[0];
  let buyerToken: string;
  let dealerToken: string;
  let adminToken: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication<NestExpressApplication>();
    setupApp(app);
    await app.init();
    httpServer = app.getHttpServer();
  }, 20000);

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health reports connected Supabase database + X-Request-Id header', async () => {
    const res = await request(httpServer).get('/api/v1/health').expect(200);
    const body = asEnvelope<{ status: string; database: string }>(res);

    expect(res.headers['x-request-id']).toBeDefined();
    expect(body.success).toBe(true);
    expect(body.data.status).toBe('ok');
    expect(body.data.database).toBe('connected');
  });

  it('GET /api/v1/zones returns seeded zones cleanly', async () => {
    const res = await request(httpServer).get('/api/v1/zones').expect(200);
    const body = asEnvelope<Array<{ id: string }>>(res);

    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThanOrEqual(4);
  });

  it('GET /api/v1/pools anonymizes cohort members for unauthenticated traffic', async () => {
    const res = await request(httpServer).get('/api/v1/pools').expect(200);
    const body = asEnvelope<Array<{ members: unknown[] }>>(res);

    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThanOrEqual(1);
    expect(body.data[0].members).toEqual([]);
  });

  it('POST /api/v1/auth/signup rejects self-assigning admin role via strict DTO validation', async () => {
    const res = await request(httpServer)
      .post('/api/v1/auth/signup')
      .send({
        email: 'hacker@example.com',
        password: 'StrongPassword@123',
        fullName: 'Hacker',
        role: 'admin',
        extraField: 'should_fail_forbidNonWhitelisted',
      })
      .expect(400);

    const body = res.body as { success: boolean };
    expect(body.success).toBe(false);
  });

  it('GET /api/v1/auth/me blocks unauthenticated access with 401', async () => {
    await request(httpServer).get('/api/v1/auth/me').expect(401);
  });

  it('POST /api/v1/auth/demo-login mints custom Access + Refresh JWTs for Buyer, Dealer & Admin', async () => {
    const buyerRes = await request(httpServer)
      .post('/api/v1/auth/demo-login')
      .send({ role: 'buyer' })
      .expect(200);

    const buyerBody = asEnvelope<AuthSessionBody>(buyerRes);
    buyerToken = buyerBody.data.tokens.accessToken;
    expect(buyerToken).toBeTruthy();
    expect(buyerBody.data.user.role).toBe('buyer');
    expect(buyerRes.headers['set-cookie']).toBeDefined();

    const dealerRes = await request(httpServer)
      .post('/api/v1/auth/demo-login')
      .send({ role: 'dealer' })
      .expect(200);
    const dealerBody = asEnvelope<AuthSessionBody>(dealerRes);
    dealerToken = dealerBody.data.tokens.accessToken;
    expect(dealerBody.data.user.role).toBe('dealer');

    const adminRes = await request(httpServer)
      .post('/api/v1/auth/demo-login')
      .send({ role: 'admin' })
      .expect(200);
    const adminBody = asEnvelope<AuthSessionBody>(adminRes);
    adminToken = adminBody.data.tokens.accessToken;
    expect(adminBody.data.user.role).toBe('admin');
  });

  it('enforces RBAC: Buyer gets 403 on Admin & Dealer routes', async () => {
    await request(httpServer)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${buyerToken}`)
      .expect(403);

    await request(httpServer)
      .get('/api/v1/dealer/overview')
      .set('Authorization', `Bearer ${buyerToken}`)
      .expect(403);
  });

  it('enforces RBAC: Dealer gets 403 on Admin routes, 200 on Dealer routes', async () => {
    await request(httpServer)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${dealerToken}`)
      .expect(403);

    const dealerOverview = await request(httpServer)
      .get('/api/v1/dealer/overview')
      .set('Authorization', `Bearer ${dealerToken}`)
      .expect(200);

    const body = asEnvelope<{ dealer: { name: string } }>(dealerOverview);
    expect(body.data.dealer.name).toBe('Garve Tata Motors');
  });

  it('Admin accesses Control Tower overview & Users Dream Car tracking', async () => {
    const res = await request(httpServer)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const overview = asEnvelope<{
      activePoolsCount: number;
      verifiedDealersCount: number;
    }>(res);
    expect(overview.data.activePoolsCount).toBeGreaterThanOrEqual(6);
    expect(overview.data.verifiedDealersCount).toBeGreaterThanOrEqual(3);

    const usersRes = await request(httpServer)
      .get('/api/v1/admin/users?q=Nexon')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const usersBody = asEnvelope<Array<{ id: string }>>(usersRes);
    expect(usersBody.data.length).toBeGreaterThanOrEqual(1);
  });

  it('rotates refresh token cleanly and revokes logged-out tokens', async () => {
    const loginRes = await request(httpServer)
      .post('/api/v1/auth/demo-login')
      .send({ role: 'buyer' })
      .expect(200);

    const loginBody = asEnvelope<AuthSessionBody>(loginRes);
    const oldAccess = loginBody.data.tokens.accessToken;
    const oldRefresh = loginBody.data.tokens.refreshToken;

    const refreshRes = await request(httpServer)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: oldRefresh })
      .expect(200);

    const refreshBody = asEnvelope<AuthSessionBody>(refreshRes);
    const newAccess = refreshBody.data.tokens.accessToken;
    expect(newAccess).toBeTruthy();

    // Replay of old refresh token must fail after rotation
    await request(httpServer)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: oldRefresh })
      .expect(401);

    // Logout revokes newAccess
    await request(httpServer)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${newAccess}`)
      .expect(200);

    await request(httpServer)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${newAccess}`)
      .expect(401);

    // Original buyerToken stays valid until logged out
    await request(httpServer)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${oldAccess}`)
      .expect(200);
  });
});
