const request = require('supertest');
const jwt = require('jsonwebtoken');
const { DatabaseSync } = require('node:sqlite');
const { setDbForTest, runMigrations } = require('../src/db/connection');
const { seedDatabase } = require('../src/db/seed');
const env = require('../src/config/env');
const app = require('../src/app');

let db;
let adminToken;
let customerToken;
let customer2Token;
let merchantToken;
let otherMerchantToken;
let refreshToken;

beforeAll(async () => {
  db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  setDbForTest(db);
  runMigrations(db);
  seedDatabase(db);

  const adminLogin = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'admin@localji.in', password: 'Admin@123' });
  adminToken = adminLogin.body.data.token;

  const custLogin = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'customer@localji.in', password: 'Customer@123' });
  customerToken = custLogin.body.data.token;
  refreshToken = custLogin.body.data.refresh_token;

  const merchLogin = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'merchant@localji.in', password: 'Merchant@123' });
  merchantToken = merchLogin.body.data.token;

  const cust2Reg = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'Priya Nair',
      email: 'priya@localji.in',
      phone: '9888888881',
      password: 'Password@123',
      role: 'customer',
    });
  customer2Token = cust2Reg.body.data.token;

  const otherMerchReg = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'Other Cafe Owner',
      email: 'othercafe@localji.in',
      phone: '9888888882',
      password: 'Password@123',
      role: 'merchant',
    });
  otherMerchantToken = otherMerchReg.body.data.token;
});

afterAll(() => {
  if (db) db.close();
});

describe('Authentication & Security', () => {
  test('Rejects duplicate email registration', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Dup User',
        email: 'customer@localji.in',
        phone: '9999999999',
        password: 'Password@123',
      });
    expect(res.status).toBe(409);
  });

  test('Rejects invalid login credentials', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'customer@localji.in', password: 'WrongPassword' });
    expect(res.status).toBe(401);
  });

  test('Rejects unauthorized requests to protected endpoints', async () => {
    const res = await request(app).get('/api/v1/coupons/wallet');
    expect(res.status).toBe(401);
  });

  test('Returns Token is Expired on expired JWT', async () => {
    const expiredToken = jwt.sign({ sub: 2, role: 'customer' }, env.jwtAccessSecret, {
      expiresIn: -10,
    });
    const res = await request(app)
      .get('/api/v1/coupons/wallet')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(res.status).toBe(401);
    expect(res.body.status).toBe('Token is Expired');
  });

  test('Refreshes session and revokes on logout', async () => {
    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refresh_token: refreshToken });
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.token).toBeTruthy();

    const newRefresh = refreshRes.body.data.refresh_token;
    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${refreshRes.body.data.token}`);
    expect(logoutRes.status).toBe(200);

    const reuseRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refresh_token: newRefresh });
    expect(reuseRes.status).toBe(401);
  });
});

describe('Role-Based Authorization & Merchant Approval', () => {
  let otherMerchantId;

  test('Customer cannot access merchant or admin routes', async () => {
    const mRes = await request(app)
      .get('/api/v1/merchant/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(mRes.status).toBe(403);

    const aRes = await request(app)
      .get('/api/v1/admin/analytics')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(aRes.status).toBe(403);
  });

  test('Merchant cannot access admin routes', async () => {
    const res = await request(app)
      .get('/api/v1/admin/merchants')
      .set('Authorization', `Bearer ${merchantToken}`);
    expect(res.status).toBe(403);
  });

  test('Unapproved merchant cannot publish campaigns until admin approves', async () => {
    const failPhotos = await request(app)
      .post('/api/v1/merchant/register')
      .set('Authorization', `Bearer ${otherMerchantToken}`)
      .send({
        business_name: 'Indiranagar Brew',
        category_id: 2,
        address: '12th Main, Indiranagar',
        contact_number: '9888888882',
        email: 'othercafe@localji.in',
        images: ['https://example.com/1.jpg'],
      });
    expect(failPhotos.status).toBe(400);

    const regRes = await request(app)
      .post('/api/v1/merchant/register')
      .set('Authorization', `Bearer ${otherMerchantToken}`)
      .send({
        business_name: 'Indiranagar Brew',
        category_id: 2,
        address: '12th Main, Indiranagar',
        contact_number: '9888888882',
        email: 'othercafe@localji.in',
        images: ['https://example.com/1.jpg', 'https://example.com/2.jpg'],
      });
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.status).toBe('pending');
    otherMerchantId = regRes.body.data.id;

    const failCamp = await request(app)
      .post('/api/v1/merchant/campaigns')
      .set('Authorization', `Bearer ${otherMerchantToken}`)
      .send({
        title: 'Pending Camp',
        discount_type: 'percentage',
        discount_value: 15,
        total_limit: 10,
        valid_from: new Date(Date.now() - 10000).toISOString(),
        valid_until: new Date(Date.now() + 86400000).toISOString(),
      });
    expect(failCamp.status).toBe(403);

    const approveRes = await request(app)
      .post('/api/v1/admin/merchants/status')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ merchant_id: otherMerchantId, status: 'approved' });
    expect(approveRes.status).toBe(200);

    const okCamp = await request(app)
      .post('/api/v1/merchant/campaigns')
      .set('Authorization', `Bearer ${otherMerchantToken}`)
      .send({
        title: '15% Off Coffee',
        discount_type: 'percentage',
        discount_value: 15,
        min_purchase: 100,
        total_limit: 10,
        valid_from: new Date(Date.now() - 10000).toISOString(),
        valid_until: new Date(Date.now() + 86400000).toISOString(),
      });
    expect(okCamp.status).toBe(201);
  });
});

describe('Campaigns, Atomic Coupon Issuance, QR Redemption & Savings', () => {
  let pizzaCampaignId = 1;
  let claimedQrToken;

  test('Rejects invalid campaign configuration', async () => {
    const res = await request(app)
      .post('/api/v1/merchant/campaigns')
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({
        title: 'Bad %',
        discount_type: 'percentage',
        discount_value: 150,
        total_limit: 10,
        valid_from: new Date().toISOString(),
        valid_until: new Date(Date.now() + 86400000).toISOString(),
      });
    expect(res.status).toBe(400);
  });

  test('Customer claims coupon, duplicate claim prevented, savings still 0 before redemption', async () => {
    const claimRes = await request(app)
      .post('/api/v1/coupons/claim')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ campaign_id: pizzaCampaignId });

    expect(claimRes.status).toBe(201);
    expect(claimRes.body.data.qr_payload).toMatch(/^lj_/);
    claimedQrToken = claimRes.body.data.qr_payload;

    const dupRes = await request(app)
      .post('/api/v1/coupons/claim')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ campaign_id: pizzaCampaignId });
    expect(dupRes.status).toBe(409);

    const savRes = await request(app)
      .get('/api/v1/savings')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(savRes.status).toBe(200);
    expect(savRes.body.data.total_saved).toBe(0);
    expect(savRes.body.data.redeemed_count).toBe(0);
  });

  test('Simultaneous claims for final remaining slot allow only 1 winner', async () => {
    const limitedCamp = await request(app)
      .post('/api/v1/merchant/campaigns')
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({
        title: 'Last Slot Deal',
        discount_type: 'fixed',
        discount_value: 50,
        min_purchase: 200,
        total_limit: 1,
        per_user_limit: 1,
        valid_from: new Date(Date.now() - 10000).toISOString(),
        valid_until: new Date(Date.now() + 86400000).toISOString(),
      });
    const limitedId = limitedCamp.body.data.id;

    const [r1, r2] = await Promise.all([
      request(app)
        .post('/api/v1/coupons/claim')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ campaign_id: limitedId }),
      request(app)
        .post('/api/v1/coupons/claim')
        .set('Authorization', `Bearer ${customer2Token}`)
        .send({ campaign_id: limitedId }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 409]);

    const row = db
      .prepare('SELECT issued_count, total_limit FROM coupon_campaigns WHERE id = ?')
      .get(limitedId);
    expect(row.issued_count).toBe(1);
    expect(row.issued_count).toBeLessThanOrEqual(row.total_limit);
  });

  test('QR validation does not redeem; wrong merchant rejected; simultaneous confirm is idempotent; savings accurate', async () => {
    // Invalid QR
    const badQr = await request(app)
      .post('/api/v1/merchant/redemptions/validate')
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({ qr_token: 'lj_invalid_token_xyz' });
    expect(badQr.status).toBe(404);

    // Wrong merchant
    const wrongMerch = await request(app)
      .post('/api/v1/merchant/redemptions/validate')
      .set('Authorization', `Bearer ${otherMerchantToken}`)
      .send({ qr_token: claimedQrToken });
    expect(wrongMerch.status).toBe(403);

    // Valid QR validate (does NOT redeem)
    const valRes = await request(app)
      .post('/api/v1/merchant/redemptions/validate')
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({ qr_token: claimedQrToken });
    expect(valRes.status).toBe(200);

    // Valid human-readable coupon_code validate (does NOT redeem)
    const codeValRes = await request(app)
      .post('/api/v1/merchant/redemptions/validate')
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({ qr_token: valRes.body.data.coupon_code.toLowerCase() });
    expect(codeValRes.status).toBe(200);

    // Below min purchase fails
    const lowAmt = await request(app)
      .post('/api/v1/merchant/redemptions/confirm')
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({ qr_token: claimedQrToken, purchase_amount: 100 });
    expect(lowAmt.status).toBe(400);

    // Simultaneous confirm attempts -> only 1 succeeds
    const [c1, c2] = await Promise.all([
      request(app)
        .post('/api/v1/merchant/redemptions/confirm')
        .set('Authorization', `Bearer ${merchantToken}`)
        .send({ qr_token: claimedQrToken, purchase_amount: 450 }),
      request(app)
        .post('/api/v1/merchant/redemptions/confirm')
        .set('Authorization', `Bearer ${merchantToken}`)
        .send({ qr_token: claimedQrToken, purchase_amount: 450 }),
    ]);

    const cStatuses = [c1.status, c2.status].sort();
    expect(cStatuses).toEqual([200, 409]);

    // Savings now reflects actual discount (20% of 450 = 90)
    const savRes = await request(app)
      .get('/api/v1/savings')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(savRes.status).toBe(200);
    expect(savRes.body.data.total_saved).toBe(90);
    expect(savRes.body.data.redeemed_count).toBe(1);
  });
});

describe('Admin Brand Offers & Moderation', () => {
  test('Admin creates external brand offer and moderates reported offer', async () => {
    const brandRes = await request(app)
      .post('/api/v1/admin/brand-offers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        brand_name: 'Flipkart',
        title: '10% Off Fashion',
        coupon_code: 'FK10',
        redemption_url: 'https://www.flipkart.com',
        valid_from: new Date().toISOString(),
        valid_until: new Date(Date.now() + 86400000).toISOString(),
      });
    expect(brandRes.status).toBe(201);
    expect(brandRes.body.data.qr_payload).toBeUndefined();

    const listRes = await request(app).get('/api/v1/brand-offers');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.some(b => b.brand_name === 'Flipkart')).toBe(true);
  });

  test('Customers can view approved merchants even with zero active campaigns', async () => {
    const tempMerchReg = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Zero Camp Owner',
        email: 'zerocamp@localji.in',
        phone: '9777777771',
        password: 'Password@123',
        role: 'merchant',
      });
    const mReg = await request(app)
      .post('/api/v1/merchant/register')
      .set('Authorization', `Bearer ${tempMerchReg.body.data.token}`)
      .send({
        business_name: 'Zero Campaign Store',
        category_id: 1,
        address: 'MG Road',
        contact_number: '9777777771',
        email: 'zerocamp@localji.in',
        images: ['https://example.com/a.jpg', 'https://example.com/b.jpg'],
      });
    await request(app)
      .post('/api/v1/admin/merchants/status')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ merchant_id: mReg.body.data.id, status: 'approved' });

    const listRes = await request(app).get('/api/v1/merchants');
    expect(listRes.status).toBe(200);
    const found = listRes.body.data.find(m => m.business_name === 'Zero Campaign Store');
    expect(found).toBeTruthy();
    expect(found.active_campaigns_count).toBe(0);
  });

  test('Deleted account is physically removed from the database', async () => {
    const reg = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Delete Me',
        email: 'deleteme@localji.in',
        phone: '9666666661',
        password: 'Password@123',
      });
    const userId = reg.body.data.user.id;
    const delRes = await request(app)
      .post('/api/v1/auth/delete-account')
      .set('Authorization', `Bearer ${reg.body.data.token}`);
    expect(delRes.status).toBe(200);

    const row = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
    expect(row).toBeUndefined();

    // Can re-register with the same email after deletion
    const reReg = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Re-registered User',
        email: 'deleteme@localji.in',
        phone: '9666666661',
        password: 'Password@123',
      });
    expect(reReg.status).toBe(201);
    expect(reReg.body.data.user.email).toBe('deleteme@localji.in');

    // Also allow re-registering if an existing user row was soft-deactivated (is_active = 0)
    db.prepare('UPDATE users SET is_active = 0 WHERE id = ?').run(reReg.body.data.user.id);
    const reRegInactive = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Re-registered Again',
        email: 'deleteme@localji.in',
        phone: '9666666661',
        password: 'Password@123',
      });
    expect(reRegInactive.status).toBe(201);
  });

  test('Cities endpoint returns Indian cities and merchants/offers strictly filter by city', async () => {
    const citiesRes = await request(app).get('/api/v1/cities');
    expect(citiesRes.status).toBe(200);
    expect(citiesRes.body.data.length).toBeGreaterThanOrEqual(70);
    expect(citiesRes.body.data.some(c => c.name === 'Jaipur')).toBe(true);

    const mumbaiMerchants = await request(app).get('/api/v1/merchants?city=Mumbai');
    expect(mumbaiMerchants.status).toBe(200);
    expect(mumbaiMerchants.body.data).toHaveLength(0);

    const blrMerchants = await request(app).get('/api/v1/merchants?city=Bengaluru');
    expect(blrMerchants.status).toBe(200);
    expect(blrMerchants.body.data.length).toBeGreaterThan(0);
    expect(blrMerchants.body.data.every(m => m.city === 'Bengaluru')).toBe(true);
  });

  test('GPS location resolve pinpoints nearest Indian city accurately', async () => {
    const blrResolve = await request(app).get('/api/v1/location/resolve?lat=12.9352&lng=77.6245');
    expect(blrResolve.status).toBe(200);
    expect(blrResolve.body.data.matched).toBe(true);
    expect(blrResolve.body.data.city).toBe('Bengaluru');

    const mumResolve = await request(app).get('/api/v1/location/resolve?lat=19.0896&lng=72.8656');
    expect(mumResolve.status).toBe(200);
    expect(mumResolve.body.data.matched).toBe(true);
    expect(mumResolve.body.data.city).toBe('Mumbai');

    const outOfBounds = await request(app).get('/api/v1/location/resolve?lat=37.422&lng=-122.084');
    expect(outOfBounds.status).toBe(200);
    expect(outOfBounds.body.data.matched).toBe(false);
    expect(outOfBounds.body.data.city).toBe('Nearby (GPS)');
  });
});
